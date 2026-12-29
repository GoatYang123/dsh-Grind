import type { CloudCredentialsInfo, CloudVoiceView } from '../../model/lecture/cloud-voice.js';
export declare class CloudVoiceError extends Error {
    readonly code: string;
    constructor(code: string, message: string);
}
/** 阿里云百炼的 API 地址：只接受官方域名，路径没有 /api/v1 时自动补上。 */
export declare function normalizeBailianBase(raw: string): string;
export interface CloudVoiceManagerOptions {
    readonly send?: typeof fetch | undefined;
    readonly now?: (() => Date) | undefined;
}
export declare class CloudVoiceManager {
    #private;
    constructor(dataDir: string, options?: CloudVoiceManagerOptions);
    credentials(): CloudCredentialsInfo;
    views(): CloudVoiceView[];
    has(id: string): boolean;
    /** 一键导入：先用填好的参数真实合成一句试听，成功才保存；失败不留下半成品。 */
    importVoice(body: unknown): Promise<{
        voice: CloudVoiceView;
        audioBase64: string;
    }>;
    /** 已导入音色的合成：优先本地缓存；凭据丢失时提示重新导入。 */
    speak(id: string, text: string): Promise<Buffer>;
    removeVoice(id: string): void;
}
//# sourceMappingURL=cloud-voice-manager.d.ts.map