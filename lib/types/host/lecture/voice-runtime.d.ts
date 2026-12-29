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
/** 本地克隆总开关存在同一个 `voice-studio.json` 里；没有设置时默认开启（保持向后兼容）。 */
export declare function readLocalEnabled(dataDir: string): boolean;
export declare function writeLocalEnabled(dataDir: string, enabled: boolean): void;
export declare function resolveRuntime(options?: RuntimeOptions): RuntimePaths;
//# sourceMappingURL=voice-runtime.d.ts.map