/**
 * 已有本地网关（默认 127.0.0.1:59765）里的阿里云百炼云端复刻音色「甜心少女」。
 *
 * - 由用户之前部署的 `local-voices/sweetheart/server.py` 转发到百炼，按量计费，不占本机显卡。
 * - 插件只访问回环地址；API Key 和百炼音色编号都留在网关自己的 secrets 里，这里不读。
 */
export const BAILIAN_GATEWAY_VOICE = 'sweetheart';
export const BAILIAN_VOICE_CHOICE = 'bailian:sweetheart';
const DEFAULT_URL = 'http://127.0.0.1:59765';
export class BailianGatewayError extends Error {
    code;
    constructor(code = 'bailian') {
        super(code);
        this.code = code;
        this.name = 'BailianGatewayError';
    }
}
export class BailianGateway {
    baseUrl;
    #send;
    #timeoutMs;
    #healthTimeoutMs;
    constructor(options = {}) {
        this.baseUrl = (options.baseUrl ?? process.env.SWEETHEART_VOICE_URL ?? DEFAULT_URL).replace(/\/+$/, '');
        this.#send = options.send ?? fetch;
        this.#timeoutMs = options.timeoutMs ?? 120_000;
        this.#healthTimeoutMs = options.healthTimeoutMs ?? 1500;
    }
    async health() {
        try {
            const reply = await this.#send(`${this.baseUrl}/health`, { signal: AbortSignal.timeout(this.#healthTimeoutMs) });
            if (!reply.ok)
                return { online: false };
            const body = await reply.json();
            return {
                online: body.ok === true,
                provider: typeof body.provider === 'string' ? body.provider : undefined,
                model: typeof body.model === 'string' ? body.model : undefined,
                voiceId: typeof body.voice_id === 'string' ? body.voice_id : undefined,
                displayName: typeof body.display_name === 'string' ? body.display_name : undefined,
            };
        }
        catch {
            return { online: false };
        }
    }
    async speak(text) {
        try {
            const reply = await this.#send(`${this.baseUrl}/speak`, {
                method: 'POST',
                redirect: 'error',
                signal: AbortSignal.timeout(this.#timeoutMs),
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ text }),
            });
            if (!reply.ok)
                throw new BailianGatewayError();
            const wav = Buffer.from(await reply.arrayBuffer());
            if (wav.length < 44 || wav.toString('latin1', 0, 4) !== 'RIFF' || wav.toString('latin1', 8, 12) !== 'WAVE')
                throw new BailianGatewayError();
            return wav;
        }
        catch (error) {
            if (error instanceof BailianGatewayError)
                throw error;
            throw new BailianGatewayError();
        }
    }
}
//# sourceMappingURL=bailian-gateway.js.map