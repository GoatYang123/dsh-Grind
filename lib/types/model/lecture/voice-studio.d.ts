/**
 * Voice Studio 的共享约定：本机 Qwen3-TTS 音色、引擎状态和导入校验。
 * 宿主端和浏览器端都用这一份，界面不需要猜宿主返回了什么。
 */
export declare const STUDIO_PREFIX = "/diagnostic-tutor/voice-studio";
export declare const LOCAL_VOICE_PREFIX = "local:";
/**
 * 阿里云百炼「音色复刻」的官方入口（2026-12-29 核对）。
 * 登录、创建音色与充值都在阿里云完成；插件只打开这些地址，不接收账号密码、支付信息或 API Key。
 * 注意：百炼的云端音色复刻是独立服务，当前官方支持模型列表不包含开源 Qwen3-TTS，云端音色与本地音色不互通。
 */
export declare const ALIYUN_LINKS: {
    readonly login: "https://account.aliyun.com/login/login.htm";
    readonly cloning: "https://bailian.console.aliyun.com/cn-beijing/model/experience/voice/sound-cloning";
    readonly console: "https://bailian.console.aliyun.com/";
    readonly billing: "https://billing-cost.console.aliyun.com/home";
    readonly recharge: "https://billing-cost.console.aliyun.com/fortune/fund-management/recharge";
    readonly docs: "https://help.aliyun.com/zh/model-studio/voice-cloning-user-guide";
    readonly billingDocs: "https://help.aliyun.com/zh/model-studio/bill-query-and-cost-management";
    readonly ttsDocs: "https://help.aliyun.com/zh/model-studio/tts-model";
    readonly qwenGithub: "https://github.com/QwenLM/Qwen3-TTS";
};
/** 本机音色库和导入文件的边界。音频只在宿主进程和本机工作进程之间传递。 */
export declare const VOICE_LIMITS: {
    readonly maxAudioBytes: number;
    readonly maxBase64Chars: number;
    readonly maxAudioSeconds: 60;
    readonly minAudioSeconds: 1.2;
    readonly maxNameChars: 32;
    readonly maxDescriptionChars: 120;
    readonly maxTranscriptChars: 500;
    readonly maxTextChars: 1200;
    readonly maxVoices: 24;
};
export type LocalVoiceStatus = 'training' | 'ready' | 'failed';
export type LocalVoiceMode = 'icl' | 'xvector';
export type VoiceEngineState = 'checking' | 'ready' | 'missing' | 'error' | 'disabled';
export type TrainingStage = 'decode' | 'transcribe' | 'load' | 'embed' | 'preview' | 'finish';
/** 训练阶段按顺序排。界面用它画进度条，宿主用它约束进度只往前走。 */
export declare const TRAINING_STAGES: readonly TrainingStage[];
export interface VoiceEngineStatus {
    /** `ready` 能直接训练和合成；`missing` 没找到 Python / 模型；`error` 找到了但 CUDA、qwen_tts 或权重有问题。 */
    readonly state: VoiceEngineState;
    readonly python?: string | undefined;
    readonly torch?: string | undefined;
    readonly cuda?: string | undefined;
    readonly device?: string | undefined;
    readonly vramMb?: number | undefined;
    readonly vramFreeMb?: number | undefined;
    readonly qwenTts: boolean;
    readonly qwenTtsVersion?: string | undefined;
    readonly modelDir?: string | undefined;
    readonly modelPresent: boolean;
    readonly modelSizeGb?: number | undefined;
    readonly whisperPresent: boolean;
    readonly error?: string | undefined;
    readonly checkedAt?: string | undefined;
}
export interface LocalVoiceMetrics {
    readonly peak?: number | undefined;
    readonly rms?: number | undefined;
    readonly clippedRatio?: number | undefined;
}
export interface LocalVoiceError {
    readonly code: string;
    readonly message: string;
}
export interface TrainingJob {
    readonly voiceId: string;
    readonly stage: TrainingStage;
    readonly percent: number;
    readonly message: string;
    readonly startedAt: string;
}
export interface LocalVoiceView {
    readonly id: string;
    readonly name: string;
    readonly description: string;
    readonly status: LocalVoiceStatus;
    readonly createdAt: string;
    readonly updatedAt?: string | undefined;
    readonly durationSec?: number | undefined;
    readonly language?: string | undefined;
    readonly transcript?: string | undefined;
    readonly transcriptSource?: 'manual' | 'whisper' | 'none' | undefined;
    readonly mode?: LocalVoiceMode | undefined;
    readonly similarity?: number | undefined;
    readonly preview?: boolean | undefined;
    readonly source?: 'library' | 'legacy' | undefined;
    readonly metrics?: LocalVoiceMetrics | undefined;
    readonly training?: Pick<TrainingJob, 'stage' | 'percent' | 'message'> | undefined;
    readonly error?: LocalVoiceError | undefined;
}
export interface StudioState {
    readonly ok: true;
    readonly engine: VoiceEngineStatus;
    readonly voices: readonly LocalVoiceView[];
    readonly job: TrainingJob | null;
    readonly dataDir: string;
    readonly checkedAt: string;
}
export interface VoiceImportRequest {
    readonly name: string;
    readonly description?: string | undefined;
    readonly filename: string;
    readonly audioBase64: string;
    readonly transcript?: string | undefined;
    readonly languageHint?: 'auto' | 'zh' | 'en' | undefined;
}
export declare const VOICE_ID: RegExp;
export declare const LOCAL_VOICE_CHOICE: RegExp;
export declare function validVoiceId(id: string): boolean;
/** 从 `local:<id>` 取出音色编号；不是合法的本地音色就返回 undefined。 */
export declare function localVoiceId(choice: string): string | undefined;
export declare const localVoiceChoice: (id: string) => string;
/** 线上合成的音色只能是我们认识的这一组，或者本机音色库里存在的 `local:<id>`。 */
export declare function validVoiceChoice(voice: string, localIds: readonly string[]): boolean;
export type AudioKind = 'mp3' | 'wav' | 'flac' | 'm4a' | 'ogg';
/** 按文件头判断音频类型，不信浏览器给的后缀名。 */
export declare function sniffAudio(bytes: Uint8Array): AudioKind | null;
export declare const extensionOf: (kind: AudioKind) => string;
/** 界面上显示的音色语言：`zh` / `en` / 其他。 */
export declare function shortLanguage(language: string | undefined): 'zh' | 'en' | 'other';
/** 上传文件的名字去掉后缀，作为默认音色名；去掉控制字符，最多 32 个字。 */
export declare function defaultVoiceName(filename: string): string;
/** 引擎探测结果给界面看的一句话总结；中英提示由界面自己写，这里只给代号。 */
export declare function engineReason(engine: VoiceEngineStatus): string | undefined;
//# sourceMappingURL=voice-studio.d.ts.map