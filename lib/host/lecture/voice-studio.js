/**
 * 声音工坊的宿主端：引擎探测、导入后的提炼任务、试听样音，以及给白板朗读用的本地合成。
 *
 * - 音色文件都在 `VoiceLibrary`（`voices/<id>/`）；这里只管任务、工作进程和错误代号。
 * - 已有 `sweetheart` 本地实现由音色库只读识别并复制参考音频，不改原目录。
 * - 所有真实推理都在 `VoiceWorker`（本机 Python + CUDA）里做。
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { VOICE_LIMITS, validVoiceId } from '../../model/lecture/voice-studio.js';
import { VoiceWorker, VoiceWorkerError } from './voice-engine.js';
import { disabledEngineStatus, mapEngineStatus, missingEngineStatus } from './voice-engine-status.js';
import { readLocalEnabled, resolveRuntime, writeLocalEnabled } from './voice-runtime.js';
import { chars, cut, decodeImport, iso, mapWorkerErrorCode, sourceExtension, stageOf, StudioError } from './voice-import.js';
import { VoiceLibrary, viewOf } from './voice-store.js';
const SAMPLE_TEXT = { zh: '你好，我是你的导师。我们一边画，一边把它弄明白。', en: 'Hi, I am your tutor. Let us draw it out and make sense of it.' };
export class VoiceStudio {
    #runtimeOptions;
    #runtime;
    #worker;
    #fixedWorker;
    #deps;
    library;
    #job = null;
    #engine;
    #engineAt = 0;
    #inflight = 0; // 正在向工作进程要音频的请求数；有请求在跑时，状态轮询不往队列里塞 probe
    #enabled = true;
    constructor(deps = {}) {
        this.#deps = deps;
        this.#runtimeOptions = deps.runtime ?? {};
        this.#runtime = resolveRuntime(this.#runtimeOptions);
        this.#fixedWorker = deps.worker !== undefined || deps.workerFactory !== undefined;
        this.library = new VoiceLibrary(this.#runtime.dataDir, this.#runtime.voicesDir, () => this.#now);
        this.#enabled = readLocalEnabled(this.#runtime.dataDir);
        try {
            this.library.init();
            this.#worker = this.#enabled ? this.#makeWorker(this.#runtime) : undefined;
        }
        catch {
            this.library.ready = false;
        }
    }
    get runtime() { return this.#runtime; }
    get localEnabled() { return this.#enabled; }
    get #now() { return this.#deps.now?.() ?? new Date(); }
    #makeWorker(paths) {
        if (this.#deps.worker)
            return this.#deps.worker;
        if (this.#deps.workerFactory) {
            return this.#deps.workerFactory({
                python: paths.python ?? '', script: paths.workerScript, dataDir: paths.dataDir,
                modelDir: paths.modelDir, whisperDir: paths.whisperDir, logFile: paths.workerLog,
            });
        }
        if (!paths.python)
            return undefined;
        return new VoiceWorker({
            python: paths.python, script: paths.workerScript, dataDir: paths.dataDir,
            modelDir: paths.modelDir, whisperDir: paths.whisperDir, logFile: paths.workerLog, env: this.#runtimeOptions.env,
        });
    }
    #view(voice) {
        const job = this.#job?.voiceId === voice.id ? this.#job : null;
        return viewOf(voice, job ? { stage: job.stage, percent: job.percent, message: job.message } : undefined);
    }
    #list() { return this.library.sorted().map((voice) => this.#view(voice)); }
    #mapEngine(info, extraError) {
        return mapEngineStatus(info, { paths: this.#runtime, fixedWorker: this.#fixedWorker, now: this.#now, extraError });
    }
    #missingEngine(reason) {
        return missingEngineStatus(this.#runtime, reason, this.#now);
    }
    #disabledEngine() {
        return disabledEngineStatus(this.#runtime, this.#now);
    }
    #rememberEngine(info) {
        if (info && typeof info === 'object') {
            this.#engine = this.#mapEngine(info);
            this.#engineAt = Date.now();
        }
    }
    async #probe(fresh = false) {
        if (!this.#enabled)
            return this.#disabledEngine();
        if (fresh && !this.#fixedWorker) {
            const next = resolveRuntime(this.#runtimeOptions);
            const changed = next.python !== this.#runtime.python || next.modelDir !== this.#runtime.modelDir || next.whisperDir !== this.#runtime.whisperDir || next.workerScript !== this.#runtime.workerScript;
            if (changed) {
                const old = this.#worker;
                this.#runtime = next;
                this.#worker = this.#makeWorker(next);
                if (old && old !== this.#worker)
                    void old.dispose().catch(() => undefined);
                this.#engine = undefined;
                this.#engineAt = 0;
            }
        }
        if (!this.#fixedWorker) {
            if (!this.#runtime.python)
                return this.#missingEngine('python-not-found');
            if (!this.#runtime.modelDir)
                return this.#missingEngine('model-not-found');
        }
        const worker = this.#worker;
        if (!worker)
            return this.#missingEngine('python-not-found');
        try {
            return this.#mapEngine(await worker.probe(fresh));
        }
        catch (error) {
            const code = error instanceof VoiceWorkerError ? error.code : 'worker-failed';
            const message = error instanceof Error ? error.message : String(error);
            const info = { qwenTts: false, modelPresent: Boolean(this.#runtime.modelDir), modelDir: this.#runtime.modelDir, whisperPresent: Boolean(this.#runtime.whisperDir) };
            return this.#mapEngine(info, `${code}: ${message}`.slice(0, 400));
        }
    }
    async state(refresh = false) {
        if (!this.#enabled)
            return { ok: true, engine: this.#disabledEngine(), voices: this.#list(), job: this.#job, dataDir: this.#runtime.dataDir, checkedAt: iso(this.#now) };
        if (!refresh && this.#engine && (this.#job !== null || this.#inflight > 0 || Date.now() - this.#engineAt < 20_000)) {
            return { ok: true, engine: this.#engine, voices: this.#list(), job: this.#job, dataDir: this.#runtime.dataDir, checkedAt: iso(this.#now) };
        }
        this.#engine = await this.#probe(refresh);
        this.#engineAt = Date.now();
        return { ok: true, engine: this.#engine, voices: this.#list(), job: this.#job, dataDir: this.#runtime.dataDir, checkedAt: iso(this.#now) };
    }
    async refresh() { return this.state(true); }
    /** 本地克隆总开关：关闭时立刻释放工作进程和显存，并把选择写进 voice-studio.json，重开 DSH 也不会自动启动。 */
    async setLocalEnabled(enabled) {
        this.#ensureReady();
        if (this.#job)
            throw new StudioError('busy', '本地训练还在进行，等它完成再关闭。');
        if (enabled !== this.#enabled) {
            try {
                writeLocalEnabled(this.#runtime.dataDir, enabled);
            }
            catch (error) {
                throw new StudioError('storage-failed', error instanceof Error ? error.message : 'Could not save the local voice setting.');
            }
            this.#enabled = enabled;
            this.#engine = undefined;
            this.#engineAt = 0;
            const old = this.#worker;
            this.#worker = undefined;
            if (old && !this.#fixedWorker)
                await old.dispose().catch(() => undefined);
        }
        if (enabled) {
            this.#worker ??= this.#makeWorker(this.#runtime);
            return this.state(true);
        }
        return this.state(false);
    }
    #ensureReady() { if (!this.library.ready)
        throw new StudioError('storage-failed', 'The local voice library folder is not writable.'); }
    #requireVoice(id) {
        const voice = validVoiceId(id) ? this.library.voices.get(id) : undefined;
        if (!voice)
            throw new StudioError('not-found', 'no such voice');
        return voice;
    }
    async importVoice(body) {
        this.#ensureReady();
        if (!this.#enabled)
            throw new StudioError('local-disabled', '本地克隆已关闭。');
        if (this.#job)
            throw new StudioError('busy', '另一个音色正在提炼，请等它完成。');
        const ready = await this.state(false);
        if (ready.engine.state !== 'ready')
            throw new StudioError('engine-unavailable', ready.engine.error ?? 'engine-unavailable');
        const input = decodeImport(body);
        if (this.library.voices.size >= VOICE_LIMITS.maxVoices)
            throw new StudioError('too-many-voices', `最多保存 ${VOICE_LIMITS.maxVoices} 个本地音色。`);
        if (!this.library.uniqueName(input.name))
            throw new StudioError('duplicate-name', `已经有一个叫「${input.name}」的音色。`);
        const id = `v-${createHash('sha256').update(`${input.name}\n${input.filename}\n${Date.now()}`).digest('hex').slice(0, 10)}`;
        if (this.library.voices.has(id))
            throw new StudioError('storage-failed', 'Could not allocate a voice id.');
        const dir = this.library.dir(id);
        try {
            mkdirSync(dir, { recursive: true });
            const sourceFile = `source.${sourceExtension(input.kind)}`;
            writeFileSync(join(dir, sourceFile), input.bytes);
            const now = iso(this.#now);
            const voice = {
                id, name: input.name, description: input.description, status: 'training', createdAt: now, updatedAt: now,
                languageHint: input.languageHint,
                ...(input.transcript ? { transcript: input.transcript, transcriptSource: 'manual' } : {}),
                source: 'library', sourceFile, originalName: input.filename,
            };
            this.library.voices.set(id, voice);
            this.library.save(voice);
            this.#job = { voiceId: id, stage: 'decode', percent: 3, message: '已收到示范音频，准备本地提炼', startedAt: now };
            void this.#runTraining(voice);
            return this.#view(voice);
        }
        catch (error) {
            this.library.voices.delete(id);
            if (error instanceof StudioError)
                throw error;
            throw new StudioError('storage-failed', error instanceof Error ? error.message : 'Could not save the audio file.');
        }
    }
    async retrainVoice(id) {
        this.#ensureReady();
        if (!this.#enabled)
            throw new StudioError('local-disabled', '本地克隆已关闭。');
        const voice = this.#requireVoice(id);
        if (this.#job)
            throw new StudioError('busy', '另一个音色正在提炼，请等它完成。');
        if (voice.status === 'training')
            throw new StudioError('busy', '这个音色正在提炼。');
        const dir = this.library.dir(id);
        const source = voice.sourceFile && existsSync(join(dir, voice.sourceFile)) ? voice.sourceFile : voice.audioFile;
        if (!source || !existsSync(join(dir, source)))
            throw new StudioError('not-found', '找不到这个音色的原始音频。');
        const ready = await this.state(false);
        if (ready.engine.state !== 'ready')
            throw new StudioError('engine-unavailable', ready.engine.error ?? 'engine-unavailable');
        voice.sourceFile = source;
        voice.status = 'training';
        voice.error = undefined;
        voice.preview = false;
        voice.updatedAt = iso(this.#now);
        voice.languageHint ??= 'auto';
        this.library.removeSamples(id);
        this.#job = { voiceId: id, stage: 'decode', percent: 3, message: '准备重新提炼', startedAt: voice.updatedAt };
        this.library.save(voice);
        void this.#runTraining(voice);
        return this.#view(voice);
    }
    async #runTraining(voice) {
        const worker = this.#worker;
        const id = voice.id;
        const dir = this.library.dir(id);
        const source = voice.sourceFile ?? voice.audioFile;
        try {
            if (!worker)
                throw new StudioError('engine-unavailable', 'python-not-found');
            if (!source)
                throw new StudioError('missing-audio', 'The reference audio is missing.');
            const report = await worker.train({ voiceId: id, audioPath: join(dir, source), transcript: voice.transcript ?? '', languageHint: voice.languageHint ?? 'auto' }, (progress) => {
                const job = this.#job;
                if (!job || job.voiceId !== id)
                    return;
                const stage = stageOf(progress.stage);
                const percent = Math.max(job.percent, Math.min(96, Math.round(progress.percent)));
                this.#job = { ...job, stage, percent, message: progress.message || job.message };
                const current = this.library.voices.get(id);
                if (current)
                    current.updatedAt = iso(this.#now);
            });
            const current = this.library.voices.get(id);
            if (!current)
                return;
            const transcript = typeof report.transcript === 'string' ? cut(report.transcript.trim(), VOICE_LIMITS.maxTranscriptChars) : current.transcript ?? '';
            const metrics = report.metrics && typeof report.metrics === 'object' ? report.metrics : undefined;
            const sourceKind = report.transcriptSource === 'manual' || report.transcriptSource === 'whisper' || report.transcriptSource === 'none' ? report.transcriptSource : transcript ? 'manual' : 'none';
            const updated = {
                ...current,
                status: 'ready', updatedAt: iso(this.#now),
                durationSec: typeof report.durationSec === 'number' ? report.durationSec : current.durationSec,
                language: typeof report.language === 'string' ? report.language : current.languageHint ?? 'auto',
                transcript, transcriptSource: sourceKind,
                mode: report.mode === 'icl' || report.mode === 'xvector' ? report.mode : transcript ? 'icl' : 'xvector',
                similarity: typeof report.similarity === 'number' ? report.similarity : undefined,
                preview: existsSync(join(dir, 'preview.wav')),
                metrics, error: undefined,
                audioFile: existsSync(join(dir, 'reference.wav')) ? 'reference.wav' : current.audioFile,
            };
            this.library.voices.set(id, updated);
            this.library.save(updated);
            this.#rememberEngine(report.engine);
        }
        catch (error) {
            const current = this.library.voices.get(id);
            if (!current)
                return;
            const rawCode = error instanceof VoiceWorkerError ? error.code : error instanceof StudioError ? error.code : 'training-failed';
            current.status = 'failed';
            current.updatedAt = iso(this.#now);
            current.error = { code: mapWorkerErrorCode(rawCode), message: error instanceof Error ? error.message.slice(0, 500) : String(error) };
            current.preview = false;
            this.library.voices.set(id, current);
            try {
                this.library.save(current);
            }
            catch { /* 保留内存里的结果 */ }
        }
        finally {
            if (this.#job?.voiceId === id)
                this.#job = null;
        }
    }
    removeVoice(id) {
        this.#requireVoice(id);
        if (this.#job?.voiceId === id)
            throw new StudioError('busy', '这个音色正在提炼，等它完成再删除。');
        try {
            this.library.removeFiles(id);
        }
        catch (error) {
            throw new StudioError('storage-failed', error instanceof Error ? error.message : 'Could not delete the voice.');
        }
        this.library.voices.delete(id);
    }
    #voicePaths(voice) {
        const dir = this.library.dir(voice.id);
        const audio = join(dir, voice.audioFile ?? 'reference.wav');
        if (!voice.audioFile || !existsSync(audio))
            throw new StudioError('local-missing', '这个音色的参考音频不在了，请重新提炼。');
        return { dir, audio };
    }
    #sampleTextFor(voice) {
        return voice.language === 'en' || voice.language === 'ja' || voice.language === 'ko' ? SAMPLE_TEXT.en : SAMPLE_TEXT.zh;
    }
    /** 给声音工坊试听：优先用现成的 preview.wav；没有或换了句子就调用工作进程合成，并按句缓存。 */
    async sample(id, text) {
        if (!this.#enabled)
            throw new StudioError('local-disabled', '本地克隆已关闭。');
        const voice = this.#requireVoice(id);
        if (voice.status !== 'ready')
            throw new StudioError('not-ready', '这个音色还没准备好。');
        if (text === undefined && voice.preview) {
            const file = join(this.library.dir(id), 'preview.wav');
            if (existsSync(file))
                return { audio: readFileSync(file), cached: true };
        }
        const wanted = (text?.trim() || this.#sampleTextFor(voice)).slice(0, VOICE_LIMITS.maxTextChars);
        if (!wanted)
            throw new StudioError('invalid-input', 'text is empty');
        const { dir, audio } = this.#voicePaths(voice);
        const cacheFile = join(dir, `sample-${createHash('sha256').update(wanted).digest('hex').slice(0, 16)}.wav`);
        if (existsSync(cacheFile)) {
            try {
                return { audio: readFileSync(cacheFile), cached: true };
            }
            catch { /* 重新合成 */ }
        }
        if (!this.#worker)
            throw new StudioError('engine-unavailable', 'python-not-found');
        this.#inflight += 1;
        try {
            const result = await this.#worker.speak({ voiceId: id, audioPath: audio, transcript: voice.transcript ?? '', text: wanted, language: voice.language === 'en' ? 'English' : 'Chinese' });
            const audioBase64 = typeof result.audioBase64 === 'string' ? result.audioBase64 : '';
            if (!audioBase64)
                throw new StudioError('sample-failed', 'The voice worker returned no audio.');
            const data = Buffer.from(audioBase64, 'base64');
            try {
                writeFileSync(cacheFile, data);
            }
            catch { /* 缓存写不了也能播放 */ }
            this.#rememberEngine(result.engine);
            return { audio: data, cached: false };
        }
        catch (error) {
            if (error instanceof StudioError)
                throw error;
            throw new StudioError('sample-failed', error instanceof Error ? error.message.slice(0, 300) : 'Could not synthesize a sample.');
        }
        finally {
            this.#inflight -= 1;
        }
    }
    /** 白板朗读走这里。错误代号是 `local-missing` / `local-busy` / `local-failed`，界面据此换回系统语音。 */
    async speak(id, text) {
        if (!this.#enabled)
            throw new StudioError('local-missing', '本地克隆已关闭。');
        const voice = validVoiceId(id) ? this.library.voices.get(id) : undefined;
        if (!voice || voice.status !== 'ready')
            throw new StudioError('local-missing', '这个本地音色现在不可用。');
        const clean = text.replace(/\s+/g, ' ').trim();
        if (!clean)
            throw new StudioError('local-failed', 'text is empty');
        if (chars(clean) > VOICE_LIMITS.maxTextChars)
            throw new StudioError('local-failed', 'text is too long');
        let audio;
        this.#inflight += 1;
        try {
            const { audio: audioPath } = this.#voicePaths(voice);
            if (!this.#worker)
                throw new StudioError('local-failed', 'python-not-found');
            const result = await this.#worker.speak({ voiceId: id, audioPath, transcript: voice.transcript ?? '', text: clean });
            audio = typeof result.audioBase64 === 'string' ? result.audioBase64 : '';
            if (!audio)
                throw new StudioError('local-failed', 'The voice worker returned no audio.');
        }
        catch (error) {
            if (error instanceof StudioError && error.code === 'local-missing')
                throw error;
            if (error instanceof VoiceWorkerError) {
                if (error.code === 'timeout')
                    throw new StudioError('local-busy', error.message);
                if (error.code === 'missing_audio')
                    throw new StudioError('local-missing', error.message);
            }
            throw new StudioError('local-failed', error instanceof Error ? error.message.slice(0, 300) : 'local synthesis failed');
        }
        finally {
            this.#inflight -= 1;
        }
        return Buffer.from(audio, 'base64');
    }
    previewFile(id) {
        const voice = validVoiceId(id) ? this.library.voices.get(id) : undefined;
        if (!voice?.preview)
            return undefined;
        const file = join(this.library.dir(id), 'preview.wav');
        try {
            return existsSync(file) ? readFileSync(file) : undefined;
        }
        catch {
            return undefined;
        }
    }
    /** `/diagnostic-tutor/voice/speak` 校验 local:<id> 时用。 */
    localIds() { return this.#enabled ? this.library.localIds() : []; }
    async dispose() {
        const worker = this.#worker;
        this.#worker = undefined;
        if (worker && !this.#fixedWorker)
            await worker.dispose().catch(() => undefined);
    }
}
//# sourceMappingURL=voice-studio.js.map