/**
 * 已有本地网关（默认 127.0.0.1:59765）里的阿里云百炼云端复刻音色「甜心少女」。
 *
 * - 由用户之前部署的 `local-voices/sweetheart/server.py` 转发到百炼，按量计费，不占本机显卡。
 * - 插件只访问回环地址；API Key 和百炼音色编号都留在网关自己的 secrets 里，这里不读。
 */
export declare const BAILIAN_GATEWAY_VOICE = "sweetheart";
export declare const BAILIAN_VOICE_CHOICE = "bailian:sweetheart";
export interface BailianGatewayHealth {
    readonly online: boolean;
    readonly provider?: string | undefined;
    readonly model?: string | undefined;
    readonly voiceId?: string | undefined;
    readonly displayName?: string | undefined;
}
export declare class BailianGatewayError extends Error {
    readonly code: 'bailian';
    constructor(code?: 'bailian');
}
export interface BailianGatewayOptions {
    readonly baseUrl?: string | undefined;
    readonly send?: typeof fetch | undefined;
    readonly timeoutMs?: number | undefined;
    readonly healthTimeoutMs?: number | undefined;
}
export declare class BailianGateway {
    #private;
    readonly baseUrl: string;
    constructor(options?: BailianGatewayOptions);
    health(): Promise<BailianGatewayHealth>;
    speak(text: string): Promise<Buffer>;
}
//# sourceMappingURL=bailian-gateway.d.ts.map