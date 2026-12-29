/** 云端音色管理与一键导入的共享形状（宿主与浏览器端共用，不依赖 zod）。 */
export type CloudVoiceSource = 'gateway' | 'imported';
export interface CloudVoiceView {
    readonly id: string;
    readonly name: string;
    readonly cloudVoiceId: string;
    readonly model: string;
    readonly provider: string;
    readonly mode: string;
    readonly source: CloudVoiceSource;
    readonly ready: boolean;
    readonly createdAt?: string | undefined;
}
/** 只暴露 API 地址和「本机是否已有可复用 Key」，绝不返回 Key 本身。 */
export interface CloudCredentialsInfo {
    readonly available: boolean;
    readonly apiBase?: string | undefined;
}
export interface CloudImportRequest {
    readonly name: string;
    readonly cloudVoiceId: string;
    readonly model?: string | undefined;
    readonly apiKey?: string | undefined;
    readonly apiBase?: string | undefined;
}
export interface CloudImportSuccess {
    readonly ok: true;
    readonly voice: CloudVoiceView;
    readonly audioBase64: string;
}
export declare const CLOUD_IMPORT_LIMITS: {
    readonly maxNameChars: 32;
    readonly maxVoices: 20;
    readonly maxVoiceIdChars: 160;
    readonly maxKeyChars: 512;
    readonly maxBaseChars: 200;
    readonly defaultModel: "qwen-audio-3.1-tts-flash";
};
//# sourceMappingURL=cloud-voice.d.ts.map