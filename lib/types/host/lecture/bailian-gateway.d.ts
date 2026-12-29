export declare const BAILIAN_GATEWAY_VOICE = "sweetheart";
export declare const BAILIAN_VOICE_CHOICE = "bailian:sweetheart";
export interface BailianGatewayHealth {
    readonly online: boolean;
    readonly provider?: string | undefined;
    readonly model?: string | undefined;
    readonly voiceId?: string | undefined;
    readonly displayName?: string | undefined;
    readonly cloudVoiceId?: string | undefined;
    readonly mode?: string | undefined;
}
export interface BailianCloudVoice {
    readonly id: string;
    readonly name: string;
    readonly ready: boolean;
    readonly provider?: string | undefined;
    readonly mode?: string | undefined;
    readonly cloudVoiceId?: string | undefined;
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
    /** 网关 `/voices` 暴露的云端音色列表；不支持时返回空数组，由宿主退回 health 里的单音色。 */
    voices(): Promise<BailianCloudVoice[]>;
    speak(text: string, voiceId?: string): Promise<Buffer>;
}
/** 启动已有的本机云端网关（只执行原 `sweetheart` 目录里的启动脚本或 server.py，不接受客户端路径）。 */
export declare function startLocalBailianGateway(env?: NodeJS.ProcessEnv): boolean;
//# sourceMappingURL=bailian-gateway.d.ts.map