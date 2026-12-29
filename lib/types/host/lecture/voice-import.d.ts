import type { AudioKind, TrainingStage } from '../../model/lecture/voice-studio.js';
export declare class StudioError extends Error {
    readonly code: string;
    constructor(code: string, message: string);
}
export declare const chars: (value: string) => number;
export declare const cut: (value: string, max: number) => string;
export declare const cleanLine: (value: string, max: number) => string;
export declare const iso: (date: Date) => string;
export interface PreparedImport {
    readonly name: string;
    readonly description: string;
    readonly filename: string;
    readonly bytes: Buffer;
    readonly kind: AudioKind;
    readonly transcript: string;
    readonly languageHint: 'auto' | 'zh' | 'en';
}
export declare function decodeImport(body: unknown): PreparedImport;
export declare const sourceExtension: (kind: AudioKind) => string;
export declare function mapWorkerErrorCode(code: string): string;
export declare const stageOf: (value: string) => TrainingStage;
//# sourceMappingURL=voice-import.d.ts.map