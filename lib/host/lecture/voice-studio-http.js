import { z } from 'zod';
import { STUDIO_PREFIX, VOICE_LIMITS } from '../../model/lecture/voice-studio.js';
import { guarded } from '../trust-fence.js';
import { StudioError } from './voice-import.js';
const SampleSchema = z.object({ text: z.string().trim().max(VOICE_LIMITS.maxTextChars).optional() });
const ToggleSchema = z.object({ enabled: z.boolean() });
async function readJson(req, maxBytes) {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
        size += chunk.length;
        if (size > maxBytes)
            throw new StudioError('audio-too-large', 'request body is too large');
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    const text = Buffer.concat(chunks).toString('utf8');
    try {
        return text ? JSON.parse(text) : {};
    }
    catch {
        throw new StudioError('invalid-input', 'request body is not JSON');
    }
}
export function statusOf(code) {
    if (code === 'audio-too-large')
        return 413;
    if (code === 'invalid-input' || code === 'unsupported-audio' || code === 'too-many-voices')
        return 400;
    if (code === 'not-found')
        return 404;
    if (code === 'busy' || code === 'not-ready' || code === 'duplicate-name')
        return 409;
    if (code === 'local-disabled')
        return 409;
    if (code === 'engine-unavailable')
        return 503;
    if (code === 'sample-failed' || code === 'local-failed' || code === 'local-missing')
        return 502;
    if (code === 'local-busy')
        return 503;
    return 500;
}
function sendJson(res, status, payload) {
    const body = JSON.stringify(payload);
    res.statusCode = status;
    res.setHeader('content-type', 'application/json; charset=utf-8');
    res.setHeader('cache-control', 'no-store');
    res.setHeader('content-length', String(Buffer.byteLength(body)));
    res.end(body);
}
function sendWav(req, res, audio, voiceId, cached = false) {
    res.statusCode = 200;
    res.setHeader('content-type', 'audio/wav');
    res.setHeader('content-length', String(audio.length));
    res.setHeader('cache-control', 'no-store');
    res.setHeader('x-voice-id', voiceId);
    res.setHeader('x-audio-cached', cached ? '1' : '0');
    if (req.method === 'HEAD') {
        res.end();
        return;
    }
    res.end(audio);
}
export function createStudioHandler(studio) {
    return guarded(async (req, res) => {
        const url = new URL(req.url ?? '/', 'http://127.0.0.1');
        const path = url.pathname.startsWith(STUDIO_PREFIX) ? url.pathname.slice(STUDIO_PREFIX.length) : url.pathname;
        const method = (req.method ?? 'GET').toUpperCase();
        try {
            if ((path === '/state' || path === '/state/') && (method === 'GET' || method === 'HEAD')) {
                const refresh = url.searchParams.get('refresh') === '1' || url.searchParams.get('refresh') === 'true';
                return sendJson(res, 200, await studio.state(refresh));
            }
            if (path === '/refresh' && method === 'POST')
                return sendJson(res, 200, await studio.refresh());
            if (path === '/local' && method === 'POST') {
                const parsed = ToggleSchema.safeParse(await readJson(req, 4096));
                if (!parsed.success)
                    throw new StudioError('invalid-input', 'enabled must be true or false');
                return sendJson(res, 200, await studio.setLocalEnabled(parsed.data.enabled));
            }
            if (path === '/import' && method === 'POST') {
                const body = await readJson(req, VOICE_LIMITS.maxBase64Chars + 64 * 1024);
                const voice = await studio.importVoice(body);
                return sendJson(res, 202, { ok: true, voice });
            }
            const parts = path.split('/').filter(Boolean);
            if (parts[0] === 'voices' && parts[1] && parts.length === 2 && method === 'DELETE') {
                studio.removeVoice(parts[1]);
                return sendJson(res, 200, { ok: true });
            }
            if (parts[0] === 'voices' && parts[1] && parts.length === 3 && parts[2] === 'retrain' && method === 'POST') {
                const voice = await studio.retrainVoice(parts[1]);
                return sendJson(res, 202, { ok: true, voice });
            }
            if (parts[0] === 'voices' && parts[1] && parts.length === 3 && parts[2] === 'sample' && method === 'POST') {
                const parsed = SampleSchema.safeParse(await readJson(req, 64 * 1024));
                if (!parsed.success)
                    throw new StudioError('invalid-input', 'invalid sample request');
                const { audio, cached } = await studio.sample(parts[1], parsed.data.text);
                return sendWav(req, res, audio, parts[1], cached);
            }
            if (parts[0] === 'voices' && parts[1] && parts.length === 3 && parts[2] === 'preview' && (method === 'GET' || method === 'HEAD')) {
                const audio = studio.previewFile(parts[1]);
                if (!audio)
                    return sendJson(res, 404, { ok: false, error: { code: 'not-found', message: 'no preview yet' } });
                return sendWav(req, res, audio, parts[1], true);
            }
            return sendJson(res, 404, { ok: false, error: { code: 'not-found', message: 'no such route' } });
        }
        catch (error) {
            if (error instanceof StudioError) {
                return sendJson(res, statusOf(error.code), { ok: false, error: { code: error.code, message: error.message } });
            }
            if (error instanceof z.ZodError) {
                return sendJson(res, 400, { ok: false, error: { code: 'invalid-input', message: error.issues.map((issue) => issue.message).join('; ') } });
            }
            // 意外的错误只回代号，详细信息留在本机日志里，不把路径或调用栈发给浏览器。
            return sendJson(res, 500, { ok: false, error: { code: 'internal', message: 'The voice studio could not finish that request.' } });
        }
    });
}
/** 挂到 DSH 的 Web 服务上。studio 由调用方创建和释放。 */
export function registerVoiceStudioHttp(server, studio) {
    return server.register({ kind: 'prefix', path: STUDIO_PREFIX, auth: 'required', handler: createStudioHandler(studio) });
}
//# sourceMappingURL=voice-studio-http.js.map