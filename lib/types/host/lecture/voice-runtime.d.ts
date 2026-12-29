export interface RuntimeOptions {
    readonly dataDir?: string | undefined;
    readonly python?: string | undefined;
    readonly modelDir?: string | undefined;
    readonly whisperDir?: string | undefined;
    readonly workerScript?: string | undefined;
    readonly env?: NodeJS.ProcessEnv | undefined;
}
export interface RuntimePaths {
    readonly dataDir: string;
    readonly voicesDir: string;
    readonly logsDir: string;
    readonly workerScript: string;
    readonly workerLog: string;
    readonly python?: string | undefined;
    readonly modelDir?: string | undefined;
    readonly whisperDir?: string | undefined;
}
export declare function resolveRuntime(options?: RuntimeOptions): RuntimePaths;
//# sourceMappingURL=voice-runtime.d.ts.map