#!/usr/bin/env python3
"""Local Qwen3-TTS voice worker for DSH-Grind's Voice Studio.

This process owns one CUDA model instance and talks JSON Lines over stdin/stdout.
All human-readable logs go to stderr so stdout only carries protocol messages.

Protocol (one JSON object per line):
  -> {"id":"1","method":"probe"}
  <- {"kind":"ready","protocol":1,"engine":{...}}
  <- {"kind":"result","id":"1","engine":{...}}
  <- {"kind":"progress","id":"2","stage":"decode","percent":8,"message":"..."}
  <- {"kind":"error","id":"2","code":"decode_failed","message":"..."}

Nothing in this file uploads audio or text. Audio stays under --data-dir, and
the Qwen3-TTS model runs entirely on the local CUDA device.
"""
from __future__ import annotations

import argparse
import base64
import gc
import io
import json
import os
import platform
import queue
import sys
import threading
import time
import traceback
import wave
from pathlib import Path

PROTOCOL = 1
REF_SAMPLE_RATE = 24_000
WHISPER_SAMPLE_RATE = 16_000
MIN_VOICE_SECONDS = 1.2
MAX_VOICE_SECONDS = 60.0
MAX_SOURCE_SECONDS = 120.0
DEFAULT_SAMPLE_TEXT = {
    "zh": "你好，我是你的导师。我们一边画，一边把它弄明白。",
    "en": "Hi, I am your tutor. Let us draw it out and make sense of it.",
}
GENERATION_DEFAULTS = {
    "non_streaming_mode": True,
    "do_sample": True,
    "temperature": 0.9,
    "top_p": 1.0,
    "top_k": 50,
    "repetition_penalty": 1.05,
}

# The protocol stream must survive any library that prints to stdout.
_PROTO_OUT = sys.stdout
try:
    _PROTO_OUT.reconfigure(encoding="utf-8", newline="\n")
except Exception:  # noqa: BLE001
    pass
sys.stdout = sys.stderr
if hasattr(sys.stdin, "reconfigure"):
    try:
        sys.stdin.reconfigure(encoding="utf-8", errors="replace")
    except Exception:  # noqa: BLE001
        pass

_out_lock = threading.Lock()


def log(message: str) -> None:
    try:
        print(f"{time.strftime('%Y-%m-%d %H:%M:%S')} {message}", file=sys.stderr, flush=True)
    except Exception:  # noqa: BLE001
        pass


def send(payload: dict) -> None:
    line = json.dumps(payload, ensure_ascii=True, separators=(",", ":"))
    with _out_lock:
        _PROTO_OUT.write(line + "\n")
        _PROTO_OUT.flush()


class WorkerError(Exception):
    def __init__(self, code: str, message: str):
        super().__init__(message)
        self.code = code
        self.message = message


def emit_progress(task_id: str, stage: str, percent: int, message: str) -> None:
    if task_id:
        send({"kind": "progress", "id": task_id, "stage": stage, "percent": int(percent), "message": message})


# ---------------------------------------------------------------------------
# Audio helpers
# ---------------------------------------------------------------------------


def encode_wav(samples, sample_rate: int) -> bytes:
    import numpy as np

    pcm = np.asarray(samples, dtype=np.float32).reshape(-1)
    pcm = np.nan_to_num(pcm, nan=0.0, posinf=0.0, neginf=0.0)
    pcm = np.clip(pcm, -1.0, 1.0)
    int16 = (pcm * 32767.0).astype("<i2")
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(int(sample_rate))
        wf.writeframes(int16.tobytes())
    return buf.getvalue()


def polish_audio(wav, sample_rate: int):
    """Trim distant silence, add tiny fades, and even out volume for playback."""
    import numpy as np

    x = np.asarray(wav, dtype=np.float32).reshape(-1)
    if x.size == 0:
        return x
    x = np.nan_to_num(x, nan=0.0, posinf=0.0, neginf=0.0)
    peak = float(np.max(np.abs(x)))
    if peak < 1e-4:
        return x
    threshold = max(0.0025, peak * 0.012)
    loud = np.flatnonzero(np.abs(x) > threshold)
    if loud.size:
        margin = int(sample_rate * 0.04)
        start = max(0, int(loud[0]) - margin)
        end = min(x.size, int(loud[-1]) + margin + 1)
        x = x[start:end]
    peak = float(np.max(np.abs(x)))
    if peak > 0:
        x = x * (0.89 / peak)
    fade = min(int(sample_rate * 0.008), x.size // 2)
    if fade > 1:
        x[:fade] *= np.linspace(0.0, 1.0, fade, dtype=np.float32)
        x[-fade:] *= np.linspace(1.0, 0.0, fade, dtype=np.float32)
    return np.clip(x, -1.0, 1.0).astype(np.float32)


def resample(wav, orig_sr: int, target_sr: int):
    import numpy as np

    if int(orig_sr) == int(target_sr):
        return np.asarray(wav, dtype=np.float32)
    try:
        import librosa

        return librosa.resample(np.asarray(wav, dtype=np.float32), orig_sr=int(orig_sr), target_sr=int(target_sr)).astype(np.float32)
    except Exception:  # noqa: BLE001
        from scipy.signal import resample_poly
        from math import gcd

        g = gcd(int(orig_sr), int(target_sr))
        return resample_poly(np.asarray(wav, dtype=np.float32), int(target_sr) // g, int(orig_sr) // g).astype(np.float32)


def decode_mono(path: Path, target_sr: int = REF_SAMPLE_RATE):
    """Decode MP3/WAV/M4A/FLAC/OGG to mono float32.

    soundfile goes first so a 24 kHz WAV reference keeps its native rate; PyAV
    (shipped with faster-whisper) and librosa are fallbacks for formats
    libsndfile cannot open, such as M4A.
    """
    import numpy as np

    raw = None
    raw_sr = target_sr
    errors = []
    try:
        import soundfile as sf

        raw, raw_sr = sf.read(str(path), dtype="float32", always_2d=False)
    except Exception as exc:  # noqa: BLE001
        errors.append(f"soundfile: {exc}")
    if raw is None:
        try:
            from faster_whisper.audio import decode_audio

            raw = decode_audio(str(path), sampling_rate=WHISPER_SAMPLE_RATE)
            raw_sr = WHISPER_SAMPLE_RATE
        except Exception as exc:  # noqa: BLE001
            errors.append(f"pyav: {exc}")
    if raw is None:
        try:
            import librosa

            raw, raw_sr = librosa.load(str(path), sr=target_sr, mono=True)
            raw_sr = target_sr
        except Exception as exc:  # noqa: BLE001
            errors.append(f"librosa: {exc}")
    if raw is None:
        raise WorkerError("decode_failed", "Could not decode the audio. Use MP3, WAV, M4A, FLAC or OGG. (" + "; ".join(errors)[:300] + ")")
    wav = np.asarray(raw, dtype=np.float32)
    if wav.ndim > 1:
        wav = wav.mean(axis=1)
    wav = np.nan_to_num(wav.reshape(-1), nan=0.0, posinf=0.0, neginf=0.0)
    if wav.size == 0:
        raise WorkerError("no_speech", "The audio file is empty.")
    return resample(wav, int(raw_sr), target_sr).astype(np.float32)


def prepare_reference(wav, sample_rate: int = REF_SAMPLE_RATE):
    """Trim edge silence, guard loudness and return float32 mono at 24 kHz."""
    import numpy as np

    x = np.asarray(wav, dtype=np.float32).reshape(-1)
    if x.size == 0:
        raise WorkerError("no_speech", "The audio file is empty.")
    duration = x.size / float(sample_rate)
    if duration > MAX_SOURCE_SECONDS:
        raise WorkerError("audio_too_long", f"The audio is {duration:.1f}s long; keep the reference under {int(MAX_SOURCE_SECONDS)}s (3-15s works best).")
    peak = float(np.max(np.abs(x)))
    if peak < 0.002:
        raise WorkerError("no_speech", "The audio is almost silent. Pick a clear recording of a single speaker.")
    threshold = max(0.004, peak * 0.02)
    loud = np.flatnonzero(np.abs(x) > threshold)
    if loud.size == 0:
        raise WorkerError("no_speech", "No clear speech was found in the audio.")
    margin = int(sample_rate * 0.12)
    start = max(0, int(loud[0]) - margin)
    end = min(x.size, int(loud[-1]) + margin + 1)
    x = x[start:end].copy()
    seconds = x.size / float(sample_rate)
    if seconds < MIN_VOICE_SECONDS:
        raise WorkerError("audio_too_short", f"The usable audio is only {seconds:.1f}s; record at least {int(MIN_VOICE_SECONDS) + 1} seconds (3-15s works best).")
    if seconds > MAX_VOICE_SECONDS:
        raise WorkerError("audio_too_long", f"The usable audio is {seconds:.1f}s; keep the reference under {int(MAX_VOICE_SECONDS)}s (3-15s works best).")
    peak = float(np.max(np.abs(x)))
    gain = min(0.9 / max(peak, 1e-6), 4.0)
    if gain > 1.0 or peak > 0.95:
        x = x * gain
    x = np.clip(x, -1.0, 1.0).astype(np.float32)
    metrics = {
        "durationSec": round(seconds, 2),
        "peak": round(float(np.max(np.abs(x))), 3),
        "rms": round(float(np.sqrt(np.mean(x * x))), 4),
        "clippedRatio": round(float(np.mean(np.abs(x) >= 0.999)), 5),
    }
    return x, metrics


def detect_qwen_language(text: str, fallback: str = "Chinese") -> str:
    if any("\u4e00" <= ch <= "\u9fff" or "\u3400" <= ch <= "\u4dbf" for ch in text):
        return "Chinese"
    if any("\u3040" <= ch <= "\u30ff" for ch in text):
        return "Japanese"
    if any("\uac00" <= ch <= "\ud7af" for ch in text):
        return "Korean"
    if any(("a" <= ch.lower() <= "z") for ch in text):
        return "English"
    return fallback or "Chinese"


def qwen_language_for(lang: str) -> str:
    code = (lang or "").lower()
    if code.startswith("zh"):
        return "Chinese"
    if code.startswith("en"):
        return "English"
    if code.startswith("ja"):
        return "Japanese"
    if code.startswith("ko"):
        return "Korean"
    return "Auto"


def short_language(lang: str) -> str:
    code = (lang or "").lower()
    if code.startswith("zh"):
        return "zh"
    if code.startswith("en"):
        return "en"
    if code.startswith("ja"):
        return "ja"
    if code.startswith("ko"):
        return "ko"
    return "auto"


# ---------------------------------------------------------------------------
# Engine
# ---------------------------------------------------------------------------


class VoiceEngine:
    def __init__(self, data_dir: Path, model_dir: Path | None, whisper_dir: Path | None, idle_minutes: float):
        self.data_dir = data_dir
        self.model_dir = model_dir
        self.whisper_dir = whisper_dir
        self.idle_seconds = max(60.0, float(idle_minutes) * 60.0)
        self.model = None
        self.prompts: dict[tuple, list] = {}
        self.prompt_lock = threading.Lock()
        self.whisper = None
        self.last_used = 0.0
        self._engine_cache: dict | None = None
        self._last_heartbeat = 0.0

    # -- probing -----------------------------------------------------------

    def probe(self, fresh: bool = False) -> dict:
        if self._engine_cache is not None and not fresh:
            return dict(self._engine_cache)
        import importlib.metadata

        info: dict = {
            "python": platform.python_version(),
            "platform": platform.platform(),
            "torch": None,
            "cuda": None,
            "cudaAvailable": False,
            "device": None,
            "vramMb": None,
            "vramFreeMb": None,
            "qwenTts": False,
            "qwenTtsVersion": None,
            "modelDir": str(self.model_dir) if self.model_dir else None,
            "modelPresent": False,
            "modelSizeGb": None,
            "whisperPresent": False,
            "error": None,
        }
        try:
            import torch

            info["torch"] = getattr(torch, "__version__", None)
            info["cuda"] = getattr(getattr(torch, "version", None), "cuda", None)
            try:
                info["cudaAvailable"] = bool(torch.cuda.is_available())
            except Exception as exc:  # noqa: BLE001
                info["error"] = f"CUDA check failed: {exc}"
            if info["cudaAvailable"]:
                try:
                    info["device"] = torch.cuda.get_device_name(0)
                    props = torch.cuda.get_device_properties(0)
                    info["vramMb"] = int(props.total_memory // 1048576)
                    free, _total = torch.cuda.mem_get_info(0)
                    info["vramFreeMb"] = int(free // 1048576)
                except Exception as exc:  # noqa: BLE001
                    info["error"] = f"CUDA device query failed: {exc}"
        except Exception as exc:  # noqa: BLE001
            info["error"] = f"PyTorch is not available: {exc}"
        try:
            import qwen_tts  # noqa: F401

            info["qwenTts"] = True
            try:
                info["qwenTtsVersion"] = importlib.metadata.version("qwen-tts")
            except Exception:  # noqa: BLE001
                info["qwenTtsVersion"] = "local"
        except Exception as exc:  # noqa: BLE001
            info["qwenTts"] = False
            info["error"] = info["error"] or f"qwen_tts is not installed: {exc}"
        if self.model_dir and self.model_dir.is_dir():
            weights = self.model_dir / "model.safetensors"
            tokenizer = self.model_dir / "speech_tokenizer" / "model.safetensors"
            info["modelPresent"] = weights.is_file() and tokenizer.is_file()
            total = 0
            for path in self.model_dir.rglob("*"):
                if path.is_file():
                    try:
                        total += path.stat().st_size
                    except OSError:
                        pass
            info["modelSizeGb"] = round(total / 1_000_000_000, 2) if total else None
            if not info["modelPresent"] and not info["error"]:
                info["error"] = "Qwen3-TTS weights are incomplete (model.safetensors or speech_tokenizer missing)."
        elif not info["error"]:
            info["error"] = "Qwen3-TTS model folder was not found."
        info["whisperPresent"] = bool(self.whisper_dir and self.whisper_dir.is_dir() and (self.whisper_dir / "model.bin").is_file())
        self._engine_cache = dict(info)
        return info

    # -- model lifecycle ---------------------------------------------------

    def _ensure_model(self):
        if self.model is not None:
            return self.model
        import torch

        if not torch.cuda.is_available():
            raise WorkerError("cuda_unavailable", "CUDA is not available to PyTorch in this environment.")
        if not self.model_dir or not self.model_dir.is_dir():
            raise WorkerError("model_missing", "Qwen3-TTS model folder was not found.")
        info = self.probe()
        if not info.get("qwenTts"):
            raise WorkerError("qwen_missing", info.get("error") or "qwen_tts is not installed in this Python environment.")
        if not info.get("modelPresent"):
            raise WorkerError("model_missing", "Qwen3-TTS weights are incomplete in the model folder.")
        from qwen_tts import Qwen3TTSModel

        started = time.time()
        log(f"loading Qwen3-TTS from {self.model_dir} on {torch.cuda.get_device_name(0)} (torch {torch.__version__}, cuda {torch.version.cuda})")
        torch.backends.cuda.matmul.allow_tf32 = True
        torch.backends.cudnn.allow_tf32 = True
        try:
            model = Qwen3TTSModel.from_pretrained(
                str(self.model_dir),
                device_map="cuda:0",
                dtype=torch.bfloat16,
                attn_implementation="sdpa",
                local_files_only=True,
                use_safetensors=True,
            )
        except TypeError:
            model = Qwen3TTSModel.from_pretrained(
                str(self.model_dir),
                device_map="cuda:0",
                dtype=torch.bfloat16,
                attn_implementation="sdpa",
            )
        self.model = model
        self.prompts.clear()
        self.last_used = time.time()
        log(f"model ready in {time.time() - started:.1f}s; vram={torch.cuda.memory_allocated() / 1048576:.0f}MB")
        return model

    def unload(self) -> None:
        if self.model is None:
            return
        self.model = None
        with self.prompt_lock:
            self.prompts.clear()
        gc.collect()
        try:
            import torch

            if torch.cuda.is_available():
                torch.cuda.empty_cache()
        except Exception:  # noqa: BLE001
            pass
        log("model unloaded from GPU")

    def maybe_unload_idle(self) -> None:
        if self.model is not None and self.last_used and time.time() - self.last_used > self.idle_seconds:
            self.unload()

    # -- voice prompts -----------------------------------------------------

    def _load_reference(self, audio_path: Path):
        import soundfile as sf

        wav, sr = sf.read(str(audio_path), dtype="float32", always_2d=False)
        if getattr(wav, "ndim", 1) > 1:
            wav = wav.mean(axis=1)
        if int(sr) != REF_SAMPLE_RATE:
            wav = resample(wav, int(sr), REF_SAMPLE_RATE)
        return wav.astype("float32")

    def _prompt_for(self, audio_path: Path, transcript: str):
        model = self._ensure_model()
        clean = (transcript or "").strip()
        stat = audio_path.stat()
        key = (str(audio_path.resolve()), stat.st_mtime_ns, clean)
        with self.prompt_lock:
            cached = self.prompts.get(key)
        if cached is not None:
            return model, cached, ("icl" if clean else "xvector")
        wav = self._load_reference(audio_path)
        prompt = model.create_voice_clone_prompt(
            ref_audio=(wav, REF_SAMPLE_RATE),
            ref_text=clean if clean else None,
            x_vector_only_mode=not bool(clean),
        )
        with self.prompt_lock:
            self.prompts[key] = prompt
            while len(self.prompts) > 4:
                self.prompts.pop(next(iter(self.prompts)))
        return model, prompt, ("icl" if clean else "xvector")

    def _whisper_model(self):
        if self.whisper is not None:
            return self.whisper
        if not self.whisper_dir or not (self.whisper_dir / "model.bin").is_file():
            return None
        from faster_whisper import WhisperModel

        started = time.time()
        self.whisper = WhisperModel(str(self.whisper_dir), device="cpu", compute_type="int8", local_files_only=True)
        log(f"faster-whisper ready in {time.time() - started:.1f}s")
        return self.whisper

    def _transcribe(self, wav24, language_hint: str) -> dict:
        model = self._whisper_model()
        if model is None:
            return {"text": "", "language": "auto", "probability": None, "warning": "whisper-missing"}
        wav16 = resample(wav24, REF_SAMPLE_RATE, WHISPER_SAMPLE_RATE)
        hint = short_language(language_hint)
        lang = hint if hint in ("zh", "en") else None
        segments, info = model.transcribe(
            wav16.astype("float32"),
            language=lang,
            beam_size=5,
            best_of=5,
            temperature=0.0,
            condition_on_previous_text=False,
            vad_filter=False,
            word_timestamps=False,
        )
        text = "".join(seg.text.strip() for seg in segments).strip()
        detected = short_language(getattr(info, "language", "") or "") or (hint if hint in ("zh", "en") else "auto")
        prob = getattr(info, "language_probability", None)
        return {
            "text": text,
            "language": detected,
            "probability": round(float(prob), 3) if prob is not None else None,
        }

    def _speaker_embedding(self, model, wav, sr: int):
        import numpy as np
        import torch

        target = int(model.model.speaker_encoder_sample_rate)
        resampled = resample(wav, int(sr), target) if int(sr) != target else np.asarray(wav, dtype="float32")
        with torch.inference_mode():
            emb = model.model.extract_speaker_embedding(audio=resampled.astype("float32"), sr=target)
        return emb.detach().float().cpu().numpy().reshape(-1)

    def _generate(self, model, prompt, text: str, language: str, max_new_tokens: int):
        import torch

        with torch.inference_mode():
            wavs, sr = model.generate_voice_clone(
                text=text,
                language=language,
                voice_clone_prompt=prompt,
                non_streaming_mode=True,
                do_sample=True,
                temperature=GENERATION_DEFAULTS["temperature"],
                top_p=GENERATION_DEFAULTS["top_p"],
                top_k=GENERATION_DEFAULTS["top_k"],
                repetition_penalty=GENERATION_DEFAULTS["repetition_penalty"],
                max_new_tokens=max_new_tokens,
            )
        if not wavs:
            raise RuntimeError("model returned no audio")
        return wavs[0], int(sr)

    # -- methods -----------------------------------------------------------

    def train(self, task_id: str, params: dict) -> dict:
        audio_path = Path(str(params.get("audioPath") or ""))
        voice_id = str(params.get("voiceId") or "").strip()
        if not voice_id:
            raise WorkerError("invalid_input", "voiceId is required.")
        if not audio_path.is_file():
            raise WorkerError("missing_audio", "The reference audio file is missing.")
        transcript = str(params.get("transcript") or "").strip()[:600]
        language_hint = str(params.get("languageHint") or "auto").strip().lower()
        voice_dir = self.data_dir / "voices" / voice_id
        voice_dir.mkdir(parents=True, exist_ok=True)
        started = time.time()

        emit_progress(task_id, "decode", 8, "读取并清洗示范音频")
        wav24 = decode_mono(audio_path, REF_SAMPLE_RATE)
        wav24, metrics = prepare_reference(wav24, REF_SAMPLE_RATE)
        ref_wav_path = voice_dir / "reference.wav"
        tmp = ref_wav_path.with_suffix(".tmp")
        tmp.write_bytes(encode_wav(wav24, REF_SAMPLE_RATE))
        tmp.replace(ref_wav_path)
        emit_progress(task_id, "decode", 18, f"音频已就绪 · {metrics['durationSec']:.1f} 秒")

        emit_progress(task_id, "transcribe", 24, "识别参考音频文本")
        transcript_source = "manual"
        whisper_warning = None
        if not transcript:
            try:
                found = self._transcribe(wav24, language_hint or "auto")
                transcript = str(found.get("text") or "").strip()[:600]
                transcript_source = "whisper" if transcript else "none"
                whisper_warning = found.get("warning")
                if found.get("language") and language_hint in ("", "auto"):
                    language_hint = str(found.get("language") or "auto")
            except Exception as exc:  # noqa: BLE001
                log("transcription failed:\n" + traceback.format_exc())
                whisper_warning = f"transcription-failed: {exc}"
                transcript_source = "none"
        mode = "icl" if transcript else "xvector"
        emit_progress(task_id, "transcribe", 34, "参考文本已识别，准备提炼音色" if mode == "icl" else "未识别到文本，将只用音色特征克隆")

        emit_progress(task_id, "load", 38, "加载 Qwen3-TTS 模型（首次约 15–40 秒）")
        model = self._ensure_model()
        emit_progress(task_id, "load", 58, "Qwen3-TTS 已载入 CUDA")

        emit_progress(task_id, "embed", 64, "提取音色嵌入与克隆提示")
        prompt = model.create_voice_clone_prompt(
            ref_audio=(wav24, REF_SAMPLE_RATE),
            ref_text=transcript if transcript else None,
            x_vector_only_mode=not bool(transcript),
        )
        key = (str(ref_wav_path.resolve()), ref_wav_path.stat().st_mtime_ns, transcript.strip())
        with self.prompt_lock:
            self.prompts[key] = prompt
        ref_embedding = self._speaker_embedding(model, wav24, REF_SAMPLE_RATE)
        try:
            import numpy as np

            np.save(voice_dir / "speaker_embedding.npy", ref_embedding.astype("float32"))
        except Exception:  # noqa: BLE001
            log("could not save speaker embedding\n" + traceback.format_exc())
        emit_progress(task_id, "embed", 72, f"音色特征已保存 · {mode.upper()}")

        ref_lang = short_language(language_hint)
        if ref_lang == "auto":
            ref_lang = "zh" if detect_qwen_language(transcript or "") == "Chinese" else "en"
        preview_text = DEFAULT_SAMPLE_TEXT.get(ref_lang, DEFAULT_SAMPLE_TEXT["en"])
        preview_lang = qwen_language_for(ref_lang)
        emit_progress(task_id, "preview", 78, "用克隆声音合成试听句")
        preview_wav, preview_sr = self._generate(model, prompt, preview_text, preview_lang, 512)
        preview_wav = polish_audio(preview_wav, preview_sr)
        preview_path = voice_dir / "preview.wav"
        preview_path.write_bytes(encode_wav(preview_wav, preview_sr))
        preview_seconds = round(preview_wav.size / float(preview_sr), 2)
        similarity = None
        try:
            import numpy as np

            preview_emb = self._speaker_embedding(model, preview_wav, preview_sr)
            denom = float(np.linalg.norm(ref_embedding) * np.linalg.norm(preview_emb))
            if denom > 1e-9:
                similarity = round(float(np.dot(ref_embedding, preview_emb) / denom), 4)
        except Exception:  # noqa: BLE001
            log("similarity check skipped:\n" + traceback.format_exc())

        # Remove old cached samples from earlier training runs.
        for old in voice_dir.glob("sample-*.wav"):
            try:
                old.unlink()
            except OSError:
                pass
        self.last_used = time.time()
        report = {
            "durationSec": metrics["durationSec"],
            "metrics": metrics,
            "transcript": transcript,
            "transcriptSource": transcript_source,
            "whisperWarning": whisper_warning,
            "language": ref_lang if ref_lang in ("zh", "en", "ja", "ko") else "auto",
            "mode": mode,
            "previewSeconds": preview_seconds,
            "similarity": similarity,
            "elapsed": round(time.time() - started, 2),
            "engine": self.probe(),
        }
        (voice_dir / "training.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        emit_progress(task_id, "finish", 96, "试听样音已生成")
        return report

    def speak(self, task_id: str, params: dict) -> dict:
        audio_path = Path(str(params.get("audioPath") or ""))
        voice_id = str(params.get("voiceId") or "").strip()
        text = str(params.get("text") or "").strip()
        transcript = str(params.get("transcript") or "").strip()
        if not voice_id:
            raise WorkerError("invalid_input", "voiceId is required.")
        if not text:
            raise WorkerError("invalid_input", "text is empty.")
        if len(text) > 1200:
            raise WorkerError("invalid_input", "text is too long.")
        if not audio_path.is_file():
            raise WorkerError("missing_audio", "The reference audio for this voice is missing.")
        started = time.time()
        emit_progress(task_id, "load", 10, "准备本地声音引擎")
        model, prompt, mode = self._prompt_for(audio_path, transcript)
        language = detect_qwen_language(text, qwen_language_for(str(params.get("language") or "Chinese")))
        max_tokens = int(params.get("maxNewTokens") or 2048)
        if len(text) > 180:
            max_tokens = max(max_tokens, 3072)
        emit_progress(task_id, "speak", 40, "正在用本机 Qwen3-TTS 合成")
        wav, sr = self._generate(model, prompt, text, language, max_tokens)
        wav = polish_audio(wav, sr)
        data = encode_wav(wav, sr)
        elapsed = round(time.time() - started, 2)
        seconds = round(wav.size / float(sr), 2)
        self.last_used = time.time()
        emit_progress(task_id, "finish", 100, "合成完成")
        return {
            "audioBase64": base64.b64encode(data).decode("ascii"),
            "audioSeconds": seconds,
            "elapsed": elapsed,
            "language": language,
            "mode": mode,
            "cachedPrompt": True,
            "engine": self.probe(),
        }

    def unload_request(self) -> dict:
        self.unload()
        return {"ok": True}


# ---------------------------------------------------------------------------
# Entrypoint
# ---------------------------------------------------------------------------


def discover_model(data_dir: Path) -> Path | None:
    names = ["Qwen3-TTS-12Hz-1.7B-Base", "Qwen3-TTS-12Hz-0.6B-Base"]
    bases = [data_dir / "models", data_dir / "sweetheart" / "models"]
    for name in names:
        for base in bases:
            candidate = base / name
            if (candidate / "model.safetensors").is_file():
                return candidate
    for base in bases:
        if base.is_dir():
            for candidate in sorted(base.glob("Qwen3-TTS-*Base")):
                if (candidate / "model.safetensors").is_file():
                    return candidate
    return None


def discover_whisper(data_dir: Path) -> Path | None:
    for base in (data_dir / "models", data_dir / "sweetheart" / "models", data_dir / "models" / "whisper"):
        for name in ("faster-whisper-small", "faster-whisper-base", "faster-whisper-large-v3-turbo"):
            candidate = base / name
            if (candidate / "model.bin").is_file():
                return candidate
    return None


def main() -> int:
    parser = argparse.ArgumentParser(description="Local Qwen3-TTS worker for DSH-Grind Voice Studio")
    parser.add_argument("--data-dir", default=os.environ.get("DSH_VOICE_STUDIO_DIR") or str(Path.home() / ".dsh" / "local-voices"))
    parser.add_argument("--model-dir", default=os.environ.get("DSH_VOICE_MODEL_DIR") or "")
    parser.add_argument("--whisper-dir", default=os.environ.get("DSH_VOICE_WHISPER_DIR") or "")
    parser.add_argument("--idle-minutes", type=float, default=float(os.environ.get("DSH_VOICE_IDLE_MINUTES") or 30))
    args = parser.parse_args()

    os.environ.setdefault("HF_HUB_OFFLINE", "1")
    os.environ.setdefault("TRANSFORMERS_OFFLINE", "1")
    os.environ.setdefault("TOKENIZERS_PARALLELISM", "false")
    os.environ.setdefault("PYTHONIOENCODING", "utf-8")
    data_dir = Path(args.data_dir).expanduser().resolve()
    data_dir.mkdir(parents=True, exist_ok=True)
    model_dir = Path(args.model_dir).expanduser().resolve() if args.model_dir else discover_model(data_dir)
    whisper_dir = Path(args.whisper_dir).expanduser().resolve() if args.whisper_dir else discover_whisper(data_dir)
    log(f"worker starting data_dir={data_dir} model_dir={model_dir} whisper_dir={whisper_dir} pid={os.getpid()}")

    engine = VoiceEngine(data_dir, model_dir, whisper_dir, args.idle_minutes)
    try:
        initial_engine = engine.probe()
    except Exception as exc:  # noqa: BLE001
        log("probe crashed:\n" + traceback.format_exc())
        initial_engine = {"error": f"probe failed: {exc}"}
    send({"kind": "ready", "protocol": PROTOCOL, "engine": initial_engine})

    inbox: "queue.Queue[dict | None]" = queue.Queue()

    def reader() -> None:
        try:
            for raw in sys.stdin:
                raw = raw.strip()
                if not raw:
                    continue
                try:
                    value = json.loads(raw)
                except Exception as exc:  # noqa: BLE001
                    log(f"ignored unreadable request: {exc}")
                    continue
                if isinstance(value, dict):
                    inbox.put(value)
        except Exception:  # noqa: BLE001
            log("stdin reader stopped:\n" + traceback.format_exc())
        finally:
            inbox.put(None)

    threading.Thread(target=reader, name="stdin-reader", daemon=True).start()

    while True:
        try:
            request = inbox.get(timeout=10.0)
        except queue.Empty:
            engine.maybe_unload_idle()
            continue
        if request is None:
            break
        task_id = str(request.get("id") or "")
        method = str(request.get("method") or "")
        params = request.get("params") if isinstance(request.get("params"), dict) else {}
        try:
            if method == "shutdown":
                send({"kind": "result", "id": task_id, "shuttingDown": True})
                break
            if method == "probe":
                send({"kind": "result", "id": task_id, "engine": engine.probe(fresh=bool(params.get("fresh")))})
            elif method == "train":
                send({"kind": "result", "id": task_id, "report": engine.train(task_id, params)})
            elif method == "speak":
                send({"kind": "result", "id": task_id, "result": engine.speak(task_id, params)})
            elif method == "unload":
                send({"kind": "result", "id": task_id, **engine.unload_request()})
            else:
                raise WorkerError("unknown_method", f"Unknown method: {method}")
        except WorkerError as exc:
            log(f"request {task_id} ({method}) failed: {exc.code}: {exc.message}")
            send({"kind": "error", "id": task_id, "code": exc.code, "message": exc.message})
        except Exception as exc:  # noqa: BLE001
            log(f"request {task_id} ({method}) crashed:\n" + traceback.format_exc())
            code = "train_failed" if method == "train" else "speak_failed" if method == "speak" else "worker_failed"
            send({"kind": "error", "id": task_id, "code": code, "message": f"{type(exc).__name__}: {exc}"[:500]})
        finally:
            engine.maybe_unload_idle()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
