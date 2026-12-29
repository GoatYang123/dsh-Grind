/**
 * 插件自己的云端音色库（一键导入的音色）。
 *
 * - 数据放在 `<数据目录>/cloud-voices.json`；用户新填的 API Key 放在 `cloud-secrets.json`（不进配置、不进日志、不回传浏览器）。
 * - 如果导入时没填 API Key，则复用已有 `sweetheart/secrets/bailian.json` 里的 Key 和 API 地址，不复制凭据。
 * - 试听/导入会真实调用阿里云百炼 SpeechSynthesizer 验证音色可用；成功的句子缓存在 `cloud-cache/`，重听不再计费。
 * - 原来的「甜心少女」网关音色不在这里改，仍在网关自己的配置里。
 */
import { createHash, randomBytes } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import { CLOUD_IMPORT_LIMITS } from '../../model/lecture/cloud-voice.js';
const DEFAULT_API_BASE = 'https://dashscope.aliyuncs.com/api/v1';
const PREVIEW_TEXT = '你好，我是你的导师。我们一边画，一边把它弄明白。';
const DOWNLOAD_HEADERS = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36' };
export class CloudVoiceError extends Error {
    code;
    constructor(code, message) {
        super(message);
        this.code = code;
        this.name = 'CloudVoiceError';
    }
}
const ImportSchema = z.object({
    name: z.string().trim().min(1).max(200),
    cloudVoiceId: z.string().trim().min(6).max(CLOUD_IMPORT_LIMITS.maxVoiceIdChars),
    model: z.string().trim().max(64).optional(),
    apiKey: z.string().trim().max(CLOUD_IMPORT_LIMITS.maxKeyChars).optional(),
    apiBase: z.string().trim().max(CLOUD_IMPORT_LIMITS.maxBaseChars).optional(),
});
const VOICE_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._:-]{5,159}$/;
const MODEL_RE = /^[a-z0-9][a-z0-9._-]{1,63}$/;
const cut = (value, max) => [...value].slice(0, max).join('');
const cleanName = (value) => cut(value.replace(/\s+/g, ' ').trim(), CLOUD_IMPORT_LIMITS.maxNameChars);
function readJson(file, fallback) {
    try {
        return JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
    }
    catch {
        return fallback;
    }
}
function writeJson(file, value, secret = false) {
    const tmp = `${file}.tmp`;
    writeFileSync(tmp, JSON.stringify(value, null, 2) + '\n', 'utf8');
    renameSync(tmp, file);
    if (secret && process.platform !== 'win32') {
        try {
            chmodSync(file, 0o600);
        }
        catch { /* 文件系统不支持就算了，内容仍不对外暴露 */ }
    }
}
/** 阿里云百炼的 API 地址：只接受官方域名，路径没有 /api/v1 时自动补上。 */
export function normalizeBailianBase(raw) {
    let url;
    try {
        url = new URL(raw.trim());
    }
    catch {
        throw new CloudVoiceError('invalid-input', 'API 地址格式不对，请填写阿里云百炼控制台里的 API Base。');
    }
    const host = url.hostname.toLowerCase();
    if (url.protocol !== 'https:' || (host !== 'aliyuncs.com' && !host.endsWith('.aliyuncs.com'))) {
        throw new CloudVoiceError('invalid-input', 'API 地址必须是阿里云官方地址（https://*.aliyuncs.com）。');
    }
    const path = url.pathname.replace(/\/+$/, '');
    return `${url.origin}${path.endsWith('/api/v1') ? path : `${path}/api/v1`}`;
}
function fixWavLength(raw) {
    const at = raw.indexOf('data', 12, 'latin1');
    if (raw.length < 44 || raw.toString('latin1', 0, 4) !== 'RIFF' || raw.toString('latin1', 8, 12) !== 'WAVE' || at < 0 || at + 8 >= raw.length) {
        throw new CloudVoiceError('failed', '百炼返回的音频不是有效的 WAV 文件。');
    }
    raw.writeUInt32LE(raw.length - 8, 4);
    raw.writeUInt32LE(raw.length - at - 8, at + 4);
    return raw;
}
const errText = (error) => {
    if (error instanceof CloudVoiceError)
        return error.message;
    if (error instanceof Error)
        return error.message;
    return String(error);
};
export class CloudVoiceManager {
    #dataDir;
    #send;
    #now;
    #voicesFile;
    #secretsFile;
    #cacheDir;
    #voices = new Map();
    #secrets = {};
    constructor(dataDir, options = {}) {
        this.#dataDir = dataDir;
        this.#send = options.send ?? fetch;
        this.#now = options.now ?? (() => new Date());
        this.#voicesFile = join(dataDir, 'cloud-voices.json');
        this.#secretsFile = join(dataDir, 'cloud-secrets.json');
        this.#cacheDir = join(dataDir, 'cloud-cache');
        if (existsSync(this.#voicesFile)) {
            const list = readJson(this.#voicesFile, []);
            if (Array.isArray(list)) {
                for (const item of list) {
                    if (!item || typeof item !== 'object')
                        continue;
                    const value = item;
                    if (typeof value.id !== 'string' || !/^c-[a-f0-9]{8}$/.test(value.id))
                        continue;
                    if (typeof value.name !== 'string' || typeof value.cloudVoiceId !== 'string' || typeof value.model !== 'string' || typeof value.apiBase !== 'string')
                        continue;
                    this.#voices.set(value.id, {
                        id: value.id,
                        name: cleanName(value.name),
                        cloudVoiceId: value.cloudVoiceId,
                        model: value.model,
                        apiBase: value.apiBase,
                        keySource: value.keySource === 'stored' ? 'stored' : 'gateway',
                        createdAt: typeof value.createdAt === 'string' ? value.createdAt : this.#now().toISOString(),
                    });
                }
            }
        }
        const secrets = readJson(this.#secretsFile, {});
        if (secrets && typeof secrets === 'object' && !Array.isArray(secrets)) {
            for (const [id, key] of Object.entries(secrets))
                if (typeof key === 'string' && key)
                    this.#secrets[id] = key;
        }
    }
    /** 已有本地网关（sweetheart）里的百炼凭据，只用于「留空复用」，不对外返回 Key。 */
    #gatewaySecrets() {
        const file = join(this.#dataDir, 'sweetheart', 'secrets', 'bailian.json');
        const value = readJson(file, {});
        const key = typeof value.api_key === 'string' && value.api_key.trim() ? value.api_key.trim() : undefined;
        let apiBase;
        if (typeof value.api_base === 'string' && value.api_base.trim()) {
            try {
                apiBase = normalizeBailianBase(value.api_base);
            }
            catch {
                apiBase = undefined;
            }
        }
        return { key, apiBase };
    }
    credentials() {
        const gateway = this.#gatewaySecrets();
        return { available: Boolean(gateway.key), apiBase: gateway.apiBase };
    }
    views() {
        return [...this.#voices.values()].map((voice) => this.#view(voice));
    }
    #view(voice) {
        return {
            id: voice.id, name: voice.name, cloudVoiceId: voice.cloudVoiceId, model: voice.model,
            provider: 'bailian', mode: 'bailian', source: 'imported', ready: true, createdAt: voice.createdAt,
        };
    }
    has(id) {
        return this.#voices.has(id);
    }
    #saveVoices() {
        writeJson(this.#voicesFile, [...this.#voices.values()]);
    }
    #saveSecrets() {
        writeJson(this.#secretsFile, this.#secrets, true);
    }
    #cachePath(id, text) {
        const hash = createHash('sha256').update(text).digest('hex').slice(0, 24);
        return join(this.#cacheDir, `imported-${id}-${hash}.wav`);
    }
    #writeCache(id, text, audio) {
        try {
            mkdirSync(this.#cacheDir, { recursive: true });
            writeFileSync(this.#cachePath(id, text), audio);
        }
        catch { /* 缓存写不了不影响使用 */ }
    }
    async #synthesize(apiBase, apiKey, model, cloudVoiceId, text) {
        const endpoint = `${apiBase}/services/audio/tts/SpeechSynthesizer`;
        let reply;
        try {
            reply = await this.#send(endpoint, {
                method: 'POST',
                headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({ model, input: { text, voice: cloudVoiceId, format: 'wav', sample_rate: 24000 } }),
                signal: AbortSignal.timeout(90_000),
            });
        }
        catch (error) {
            const name = error instanceof Error ? error.name : '';
            if (name === 'TimeoutError' || name === 'AbortError')
                throw new CloudVoiceError('busy', '百炼合成超时了，请稍后再试。');
            throw new CloudVoiceError('offline', '连不上阿里云百炼，请检查网络或 API 地址。');
        }
        if (!reply.ok) {
            let message = '';
            try {
                const body = await reply.json();
                message = typeof body.message === 'string' ? body.message : typeof body.error?.message === 'string' ? body.error.message : typeof body.code === 'string' ? body.code : '';
            }
            catch { /* 没 JSON 就看状态码 */ }
            const hint = message ? `（${message.slice(0, 160)}）` : '';
            if (reply.status === 401 || reply.status === 403)
                throw new CloudVoiceError('no-account', `百炼 API Key 无效或没有权限，请检查 Key 和 API 地址${hint}`);
            if (/arrear|balance|quota|余额|欠费|额度/i.test(message))
                throw new CloudVoiceError('no-balance', `阿里云账户余额或额度不足，请先在阿里云充值${hint}`);
            if (reply.status === 429)
                throw new CloudVoiceError('busy', `百炼现在有点忙，请稍后再试${hint}`);
            if (reply.status >= 500)
                throw new CloudVoiceError('busy', `百炼服务暂时不可用，请稍后再试${hint}`);
            throw new CloudVoiceError('failed', `百炼拒绝了这次合成：HTTP ${reply.status}${hint}`);
        }
        const data = await reply.json().catch(() => null);
        const url = typeof data?.output?.audio?.url === 'string' ? data.output.audio.url : '';
        if (!url) {
            const hint = typeof data?.message === 'string' && data.message ? `（${data.message.slice(0, 160)}）` : '';
            throw new CloudVoiceError('failed', `百炼的返回里没有音频地址，请检查音色 ID 与合成模型是否匹配${hint}`);
        }
        let audioReply;
        try {
            audioReply = await this.#send(url, { headers: DOWNLOAD_HEADERS, signal: AbortSignal.timeout(60_000) });
        }
        catch {
            throw new CloudVoiceError('offline', '试听音频下载超时，请检查网络后再试。');
        }
        if (!audioReply.ok)
            throw new CloudVoiceError('failed', `试听音频下载失败（HTTP ${audioReply.status}）。`);
        const raw = Buffer.from(await audioReply.arrayBuffer());
        return fixWavLength(raw);
    }
    /** 一键导入：先用填好的参数真实合成一句试听，成功才保存；失败不留下半成品。 */
    async importVoice(body) {
        const parsed = ImportSchema.safeParse(body);
        if (!parsed.success)
            throw new CloudVoiceError('invalid-input', '请把音色名称、云端音色 ID 填写完整。');
        const input = parsed.data;
        const name = cleanName(input.name);
        if (!name)
            throw new CloudVoiceError('invalid-input', '请填写音色名称。');
        const cloudVoiceId = input.cloudVoiceId.trim();
        if (!VOICE_ID_RE.test(cloudVoiceId))
            throw new CloudVoiceError('invalid-input', '云端音色 ID 格式不对，请从百炼控制台复制完整的音色 ID。');
        const model = (input.model?.trim() || CLOUD_IMPORT_LIMITS.defaultModel);
        if (!MODEL_RE.test(model))
            throw new CloudVoiceError('invalid-input', '合成模型名称格式不对，例如 qwen-audio-3.1-tts-flash。');
        if ([...this.#voices.values()].some((voice) => voice.cloudVoiceId === cloudVoiceId))
            throw new CloudVoiceError('duplicate', '这个云端音色已经导入过了，可以直接在列表里使用。');
        if (this.#voices.size >= CLOUD_IMPORT_LIMITS.maxVoices)
            throw new CloudVoiceError('too-many', `最多保存 ${CLOUD_IMPORT_LIMITS.maxVoices} 个导入的云端音色。`);
        const gateway = this.#gatewaySecrets();
        const providedKey = input.apiKey?.trim() || undefined;
        const apiKey = providedKey ?? gateway.key;
        if (!apiKey)
            throw new CloudVoiceError('no-key', '请填写百炼 API Key，或先配置好本机网关里的百炼凭据。');
        const apiBase = input.apiBase?.trim() ? normalizeBailianBase(input.apiBase) : gateway.apiBase ?? DEFAULT_API_BASE;
        const audio = await this.#synthesize(apiBase, apiKey, model, cloudVoiceId, PREVIEW_TEXT);
        const id = `c-${randomBytes(4).toString('hex')}`;
        const voice = {
            id, name, cloudVoiceId, model, apiBase, keySource: providedKey ? 'stored' : 'gateway', createdAt: this.#now().toISOString(),
        };
        this.#voices.set(id, voice);
        if (providedKey)
            this.#secrets[id] = providedKey;
        this.#saveVoices();
        this.#saveSecrets();
        this.#writeCache(id, PREVIEW_TEXT, audio);
        return { voice: this.#view(voice), audioBase64: audio.toString('base64') };
    }
    /** 已导入音色的合成：优先本地缓存；凭据丢失时提示重新导入。 */
    async speak(id, text) {
        const voice = this.#voices.get(id);
        if (!voice)
            throw new CloudVoiceError('not-found', '找不到这个导入的云端音色。');
        const clean = text.replace(/\s+/g, ' ').trim();
        if (!clean)
            throw new CloudVoiceError('invalid-input', 'text is empty');
        if ([...clean].length > 1200)
            throw new CloudVoiceError('invalid-input', 'text is too long');
        const cache = this.#cachePath(id, clean);
        if (existsSync(cache)) {
            try {
                return readFileSync(cache);
            }
            catch { /* 重新合成 */ }
        }
        const apiKey = voice.keySource === 'stored' ? this.#secrets[id] : this.#gatewaySecrets().key;
        if (!apiKey)
            throw new CloudVoiceError('no-account', '这个云端音色的 API Key 不在了，请删除后重新导入。');
        try {
            const audio = await this.#synthesize(voice.apiBase, apiKey, voice.model, voice.cloudVoiceId, clean);
            this.#writeCache(id, clean, audio);
            return audio;
        }
        catch (error) {
            throw new CloudVoiceError(error instanceof CloudVoiceError ? error.code : 'failed', errText(error));
        }
    }
    removeVoice(id) {
        const voice = this.#voices.get(id);
        if (!voice)
            throw new CloudVoiceError('not-found', '找不到这个导入的云端音色。');
        this.#voices.delete(id);
        delete this.#secrets[id];
        this.#saveVoices();
        this.#saveSecrets();
        try {
            for (const entry of readdirSync(this.#cacheDir)) {
                if (entry.startsWith(`imported-${id}-`)) {
                    try {
                        unlinkSync(join(this.#cacheDir, entry));
                    }
                    catch { /* 忽略 */ }
                }
            }
        }
        catch { /* 缓存目录不存在 */ }
    }
}
//# sourceMappingURL=cloud-voice-manager.js.map