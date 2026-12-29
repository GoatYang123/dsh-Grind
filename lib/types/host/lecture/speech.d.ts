import type { Context } from '@deepseek-ai/cordis';
import type { WebServerLike } from '../http.js';
import { guarded } from '../trust-fence.js';
import type { BailianCloudVoice, BailianGatewayHealth } from './bailian-gateway.js';
import { CloudVoiceManager } from './cloud-voice-manager.js';
import type { VoiceStudio } from './voice-studio.js';
export declare const VOICE_PREFIX = "/diagnostic-tutor/voice";
/** `offline`：根本没连上。`failed`：连上了，对方出了错，或者回来的不是声音。 */
export type SpeechProblem = 'no-account' | 'no-balance' | 'busy' | 'offline' | 'failed' | 'bailian';
export declare class SpeechError extends Error {
    readonly code: SpeechProblem;
    constructor(code: SpeechProblem);
}
export interface Keys {
    ready(): Promise<boolean>;
    key(): Promise<string | undefined>;
}
/** 只认填好的 API Key。配音用这个：它不收账号登录的令牌，带过去只会回 401。 */
export declare function apiKey(ctx: Context): Keys;
/** 没填 API Key 的，用在 DSH 里登录的账号。语音识别用这个。 */
export declare function hostKeys(ctx: Context): Keys;
/** 一边合成一边返回的 WAV，文件头里的长度是占位的。按实际收到的写回去，播放器才知道有多长。 */
export declare function fixLength(wav: Buffer): Buffer;
export declare class Speech {
    #private;
    readonly keys: Keys;
    private readonly send;
    private readonly dir;
    private readonly againMs;
    constructor(keys: Keys, send?: typeof fetch, dir?: string, againMs?: number);
    speak(text: string, voice: string): Promise<Buffer>;
}
/** 本机音色用 `studio.speak` 合成；不传就只支持 DeepSeek 的两种云端口音。 */
export type LocalSpeak = (id: string, text: string) => Promise<Buffer>;
/** 旧版就有的本机百炼网关（默认 127.0.0.1:59765），供测试替换。 */
export interface BailianLike {
    health(): Promise<BailianGatewayHealth>;
    voices?(): Promise<BailianCloudVoice[]>;
    speak(text: string, voiceId?: string): Promise<Buffer>;
}
export declare function createVoiceHandler(speech: Speech, local?: LocalSpeak | undefined, gateway?: BailianLike | undefined, starter?: (() => boolean | Promise<boolean>) | undefined, cloud?: CloudVoiceManager | undefined): ReturnType<typeof guarded>;
export declare const registerVoiceHttp: (ctx: Context, server: WebServerLike, studio?: VoiceStudio) => (() => void);
//# sourceMappingURL=speech.d.ts.map