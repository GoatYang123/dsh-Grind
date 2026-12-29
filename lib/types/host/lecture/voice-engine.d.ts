import type { ChildProcessWithoutNullStreams, SpawnOptions } from 'node:child_process';
/** worker 的 `probe` 原样返回这一块。字段名和 Python 端保持一致。 */
export interface EngineInfo {
    readonly python?: string | null | undefined;
    readonly platform?: string | null | undefined;
    readonly torch?: string | null | undefined;
    readonly cuda?: string | null | undefined;
    readonly cudaAvailable?: boolean | null | undefined;
    readonly device?: string | null | undefined;
    readonly vramMb?: number | null | undefined;
    readonly vramFreeMb?: number | null | undefined;
    readonly qwenTts?: boolean | null | undefined;
    readonly qwenTtsVersion?: string | null | undefined;
    readonly modelDir?: string | null | undefined;
    readonly modelPresent?: boolean | null | undefined;
    readonly modelSizeGb?: number | null | undefined;
    readonly whisperPresent?: boolean | null | undefined;
    readonly error?: string | null | undefined;
}
export interface WorkerProgress {
    readonly stage: string;
    readonly percent: number;
    readonly message: string;
}
export declare class VoiceWorkerError extends Error {
    readonly code: string;
    constructor(code: string, message: string);
}
export interface VoiceWorkerOptions {
    readonly python: string;
    readonly script: string;
    readonly dataDir: string;
    readonly modelDir?: string | undefined;
    readonly whisperDir?: string | undefined;
    readonly logFile?: string | undefined;
    readonly idleMinutes?: number | undefined;
    readonly env?: NodeJS.ProcessEnv | undefined;
    /** 测试时替换成假的工作进程。 */
    readonly spawn?: ((command: string, args: readonly string[], options: SpawnOptions) => ChildProcessWithoutNullStreams) | undefined;
}
export declare class VoiceWorker {
    #private;
    private readonly options;
    constructor(options: VoiceWorkerOptions);
    get running(): boolean;
    get info(): EngineInfo | undefined;
    probe(fresh?: boolean): Promise<EngineInfo>;
    train(params: Record<string, unknown>, onProgress?: (progress: WorkerProgress) => void): Promise<Record<string, unknown>>;
    speak(params: Record<string, unknown>, onProgress?: (progress: WorkerProgress) => void): Promise<Record<string, unknown>>;
    dispose(): Promise<void>;
}
//# sourceMappingURL=voice-engine.d.ts.map