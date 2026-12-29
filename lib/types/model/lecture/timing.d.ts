import type { Action } from './types.js';
/** 每秒约 4.8 个汉字或 15 个字母，句读再停一下。 */
export declare function speechMs(text: string, rate?: number): number;
/** 按句子切开。每句单独朗读：字幕跟着换，暂停后从这一句开头接着讲。 */
export declare function sentencesOf(text: string): string[];
/** 一个动作演多久。写字尽量和这句话一起写完，字多也不会拖。 */
export declare function actionMs(action: Action | undefined, spokenMs: number): number;
/** DeepSeek 语音合成的音色：海星是女声，暗潮是男声。 */
export declare const CLOUD_VOICES: readonly ["stella", "tide"];
export type CloudVoice = (typeof CLOUD_VOICES)[number];
/** 由本机网关转发到阿里云百炼的云端复刻音色，按量付费；选择写成 `bailian:<id>`。 */
export declare const BAILIAN_VOICES: readonly ["sweetheart"];
export type BailianVoice = (typeof BAILIAN_VOICES)[number];
/** `bailian:<id>`：本机云端网关暴露的音色。 */
export declare const BAILIAN_VOICE_CHOICE_RE: RegExp;
export declare function bailianVoiceId(choice: string): string | undefined;
export declare const bailianChoice: (id: string) => string;
//# sourceMappingURL=timing.d.ts.map