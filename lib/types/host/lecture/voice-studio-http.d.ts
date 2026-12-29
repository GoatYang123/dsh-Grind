import type { WebServerLike } from '../http.js';
import { guarded } from '../trust-fence.js';
import type { VoiceStudio } from './voice-studio.js';
export declare function statusOf(code: string): number;
export declare function createStudioHandler(studio: VoiceStudio): ReturnType<typeof guarded>;
/** 挂到 DSH 的 Web 服务上。studio 由调用方创建和释放。 */
export declare function registerVoiceStudioHttp(server: WebServerLike, studio: VoiceStudio): () => void;
//# sourceMappingURL=voice-studio-http.d.ts.map