import type { LocalVoiceView } from '../../model/lecture/voice-studio.js';
/** 存在 `voice.json` 里的内部字段。对外只发 `LocalVoiceView`。 */
export interface StoredVoice {
    id: string;
    name: string;
    description: string;
    status: 'training' | 'ready' | 'failed';
    createdAt: string;
    updatedAt?: string | undefined;
    durationSec?: number | undefined;
    language?: string | undefined;
    languageHint?: 'auto' | 'zh' | 'en' | undefined;
    transcript?: string | undefined;
    transcriptSource?: 'manual' | 'whisper' | 'none' | undefined;
    mode?: 'icl' | 'xvector' | undefined;
    similarity?: number | undefined;
    preview?: boolean | undefined;
    source?: 'library' | 'legacy' | undefined;
    metrics?: {
        peak?: number | undefined;
        rms?: number | undefined;
        clippedRatio?: number | undefined;
    } | undefined;
    error?: {
        code: string;
        message: string;
    } | undefined;
    /** 音色文件夹里的参考 WAV（合成和 ICL 都用它）。 */
    audioFile?: string | undefined;
    /** 用户导入的原始文件，失败后重新提炼还用它。 */
    sourceFile?: string | undefined;
    originalName?: string | undefined;
}
/** 从 WAV 头算时长；旧实现已经有参考 WAV，不需要为了显示秒数去启动模型。 */
export declare function wavSeconds(path: string): number | undefined;
export declare function viewOf(voice: StoredVoice, training?: LocalVoiceView['training']): LocalVoiceView;
export declare class VoiceLibrary {
    #private;
    readonly dataDir: string;
    readonly voicesDir: string;
    private readonly now;
    readonly voices: Map<string, StoredVoice>;
    ready: boolean;
    constructor(dataDir: string, voicesDir: string, now: () => Date);
    get logsDir(): string;
    dir(id: string): string;
    init(): void;
    save(voice: StoredVoice): void;
    sorted(): StoredVoice[];
    localIds(): string[];
    uniqueName(name: string, skipId?: string): boolean;
    /** 删掉磁盘上的音色文件夹；内存里的条目由调用方在成功后再删。 */
    removeFiles(id: string): void;
    removeSamples(id: string): void;
}
//# sourceMappingURL=voice-store.d.ts.map