/** 音色库落盘：`voices/<id>/voice.json`、参考音频和试听；只读识别旧的 `sweetheart` 实现并复制一份进库。 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { basename, join, resolve, sep } from 'node:path';
import { shortLanguage, validVoiceId, VOICE_LIMITS } from '../../model/lecture/voice-studio.js';
import { cleanLine, cut, iso } from './voice-import.js';
/** 从 WAV 头算时长；旧实现已经有参考 WAV，不需要为了显示秒数去启动模型。 */
export function wavSeconds(path) {
    try {
        const buf = readFileSync(path);
        if (buf.length < 44 || buf.toString('latin1', 0, 4) !== 'RIFF' || buf.toString('latin1', 8, 12) !== 'WAVE')
            return undefined;
        let at = 12;
        let byteRate = 0;
        let dataSize = 0;
        while (at + 8 <= buf.length) {
            const id = buf.toString('latin1', at, at + 4);
            const size = buf.readUInt32LE(at + 4);
            if (id === 'fmt ' && at + 16 <= buf.length)
                byteRate = buf.readUInt32LE(at + 16);
            if (id === 'data') {
                dataSize = Math.min(size || buf.length - at - 8, buf.length - at - 8);
                break;
            }
            at += 8 + size + (size & 1);
        }
        return byteRate > 0 && dataSize > 0 ? Math.round((dataSize / byteRate) * 100) / 100 : undefined;
    }
    catch {
        return undefined;
    }
}
export function viewOf(voice, training) {
    return {
        id: voice.id,
        name: voice.name,
        description: voice.description,
        status: voice.status,
        createdAt: voice.createdAt,
        updatedAt: voice.updatedAt,
        durationSec: voice.durationSec,
        language: voice.language,
        transcript: voice.transcript,
        transcriptSource: voice.transcriptSource,
        mode: voice.mode,
        similarity: voice.similarity,
        preview: voice.preview,
        source: voice.source,
        metrics: voice.metrics,
        training,
        error: voice.error,
    };
}
export class VoiceLibrary {
    dataDir;
    voicesDir;
    now;
    voices = new Map();
    ready = false;
    constructor(dataDir, voicesDir, now) {
        this.dataDir = dataDir;
        this.voicesDir = voicesDir;
        this.now = now;
    }
    get logsDir() {
        return join(this.dataDir, 'logs');
    }
    dir(id) {
        return join(this.voicesDir, id);
    }
    init() {
        mkdirSync(this.dataDir, { recursive: true });
        mkdirSync(this.voicesDir, { recursive: true });
        mkdirSync(this.logsDir, { recursive: true });
        this.#load();
        this.#importLegacy();
        this.ready = true;
    }
    #load() {
        this.voices.clear();
        let entries = [];
        try {
            entries = readdirSync(this.voicesDir);
        }
        catch {
            return;
        }
        for (const entry of entries) {
            if (!validVoiceId(entry))
                continue;
            const file = join(this.dir(entry), 'voice.json');
            if (!existsSync(file))
                continue;
            try {
                const raw = JSON.parse(readFileSync(file, 'utf8'));
                if (typeof raw.name !== 'string' || !raw.name.trim())
                    continue;
                const voice = {
                    ...raw,
                    id: entry,
                    name: cleanLine(raw.name, VOICE_LIMITS.maxNameChars),
                    description: typeof raw.description === 'string' ? cut(raw.description, VOICE_LIMITS.maxDescriptionChars) : '',
                    status: raw.status === 'ready' || raw.status === 'failed' || raw.status === 'training' ? raw.status : 'failed',
                    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : iso(this.now()),
                    source: raw.source === 'legacy' ? 'legacy' : 'library',
                };
                if (voice.status === 'training') {
                    voice.status = 'failed';
                    voice.error = { code: 'interrupted', message: '上次提炼被中断，可以重新提炼。' };
                }
                this.voices.set(entry, voice);
            }
            catch {
                // 坏掉的单个 voice.json 不影响其余音色。
            }
        }
    }
    /** 把已有的 `sweetheart` 本地实现复制进音色库，只读原目录，不重复导入。 */
    #importLegacy() {
        if (this.voices.has('sweetheart'))
            return;
        const legacy = join(this.dataDir, 'sweetheart');
        const legacyConfigPath = join(legacy, 'config.json');
        if (!existsSync(legacyConfigPath))
            return;
        let cfg = {};
        try {
            const parsed = JSON.parse(readFileSync(legacyConfigPath, 'utf8'));
            if (parsed && typeof parsed === 'object')
                cfg = parsed;
        }
        catch {
            return;
        }
        const configuredRef = typeof cfg.reference_audio === 'string' ? cfg.reference_audio : 'assets/tianxin_reference.wav';
        const ref = resolve(legacy, configuredRef);
        if (!ref.startsWith(resolve(legacy) + sep) || !existsSync(ref) || !statSync(ref).isFile())
            return;
        const transcriptPath = join(legacy, 'assets', 'reference_transcript.json');
        let transcript = typeof cfg.reference_text === 'string' ? cfg.reference_text.trim() : '';
        if (!transcript && existsSync(transcriptPath)) {
            try {
                const value = JSON.parse(readFileSync(transcriptPath, 'utf8'));
                if (typeof value.transcript === 'string')
                    transcript = value.transcript.trim();
            }
            catch { /* 没转写文本也能用纯音色特征克隆 */ }
        }
        const id = 'sweetheart';
        const dir = this.dir(id);
        try {
            mkdirSync(dir, { recursive: true });
            const target = join(dir, 'reference.wav');
            copyFileSync(ref, target);
            const language = shortLanguage(typeof cfg.language === 'string' ? cfg.language : transcript ? 'zh' : 'auto') === 'en' ? 'en' : 'zh';
            const voice = {
                id,
                name: cleanLine(typeof cfg.display_name === 'string' && cfg.display_name.trim() ? cfg.display_name : '甜心少女', VOICE_LIMITS.maxNameChars),
                description: '从已有本地实现导入',
                status: 'ready',
                createdAt: iso(this.now()),
                durationSec: wavSeconds(target),
                language: transcript ? language : 'auto',
                languageHint: language,
                ...(transcript ? { transcript, transcriptSource: 'manual' } : {}),
                mode: transcript ? 'icl' : 'xvector',
                preview: existsSync(join(legacy, 'preview.wav')),
                source: 'legacy',
                audioFile: 'reference.wav',
                sourceFile: 'reference.wav',
                originalName: basename(ref),
            };
            if (voice.preview) {
                try {
                    copyFileSync(join(legacy, 'preview.wav'), join(dir, 'preview.wav'));
                }
                catch {
                    voice.preview = false;
                }
            }
            this.save(voice);
            this.voices.set(id, voice);
        }
        catch {
            // 导入失败不挡着声音工坊打开。
        }
    }
    save(voice) {
        const dir = this.dir(voice.id);
        mkdirSync(dir, { recursive: true });
        const tmp = join(dir, 'voice.json.tmp');
        writeFileSync(tmp, JSON.stringify(voice, null, 2) + '\n', 'utf8');
        renameSync(tmp, join(dir, 'voice.json'));
    }
    sorted() {
        return [...this.voices.values()].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    }
    localIds() {
        return [...this.voices.values()].filter((voice) => voice.status === 'ready').map((voice) => voice.id);
    }
    uniqueName(name, skipId) {
        const target = name.toLocaleLowerCase();
        return ![...this.voices.values()].some((voice) => voice.id !== skipId && voice.name.toLocaleLowerCase() === target && voice.status !== 'failed');
    }
    /** 删掉磁盘上的音色文件夹；内存里的条目由调用方在成功后再删。 */
    removeFiles(id) {
        const dir = resolve(this.voicesDir, id);
        if (!dir.startsWith(resolve(this.voicesDir) + sep))
            return;
        rmSync(dir, { recursive: true, force: true });
    }
    removeSamples(id) {
        try {
            for (const name of readdirSync(this.dir(id))) {
                if (/^sample-.*\.wav$/i.test(name)) {
                    try {
                        unlinkSync(join(this.dir(id), name));
                    }
                    catch { /* 忽略 */ }
                }
            }
        }
        catch { /* 忽略 */ }
    }
}
//# sourceMappingURL=voice-store.js.map