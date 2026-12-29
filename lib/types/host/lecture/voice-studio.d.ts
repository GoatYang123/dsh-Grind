import type { LocalVoiceView, StudioState } from '../../model/lecture/voice-studio.js';
import type { EngineInfo, WorkerProgress } from './voice-engine.js';
import type { RuntimeOptions, RuntimePaths } from './voice-runtime.js';
import { VoiceLibrary } from './voice-store.js';
/** 宿主测试里替换真实 Python 进程的接口。 */
export interface VoiceWorkerLike {
    probe(fresh?: boolean): Promise<EngineInfo>;
    train(params: Record<string, unknown>, onProgress?: (progress: WorkerProgress) => void): Promise<Record<string, unknown>>;
    speak(params: Record<string, unknown>, onProgress?: (progress: WorkerProgress) => void): Promise<Record<string, unknown>>;
    dispose(): Promise<void>;
}
export interface StudioDeps {
    readonly runtime?: RuntimeOptions | undefined;
    readonly worker?: VoiceWorkerLike | undefined;
    readonly workerFactory?: ((options: {
        python: string;
        script: string;
        dataDir: string;
        modelDir?: string | undefined;
        whisperDir?: string | undefined;
        logFile?: string | undefined;
    }) => VoiceWorkerLike) | undefined;
    readonly now?: (() => Date) | undefined;
}
export declare class VoiceStudio {
    #private;
    readonly library: VoiceLibrary;
    constructor(deps?: StudioDeps);
    get runtime(): RuntimePaths;
    get localEnabled(): boolean;
    state(refresh?: boolean): Promise<StudioState>;
    refresh(): Promise<StudioState>;
    /** 本地克隆总开关：关闭时立刻释放工作进程和显存，并把选择写进 voice-studio.json，重开 DSH 也不会自动启动。 */
    setLocalEnabled(enabled: boolean): Promise<StudioState>;
    importVoice(body: unknown): Promise<LocalVoiceView>;
    retrainVoice(id: string): Promise<LocalVoiceView>;
    removeVoice(id: string): void;
    /** 给声音工坊试听：优先用现成的 preview.wav；没有或换了句子就调用工作进程合成，并按句缓存。 */
    sample(id: string, text?: string): Promise<{
        audio: Buffer;
        cached: boolean;
    }>;
    /** 白板朗读走这里。错误代号是 `local-missing` / `local-busy` / `local-failed`，界面据此换回系统语音。 */
    speak(id: string, text: string): Promise<Buffer>;
    previewFile(id: string): Buffer | undefined;
    /** `/diagnostic-tutor/voice/speak` 校验 local:<id> 时用。 */
    localIds(): string[];
    dispose(): Promise<void>;
}
//# sourceMappingURL=voice-studio.d.ts.map