import type { Text } from './lab-kit.js';
import type { Page } from './step-film.js';
export type Program = Record<string, readonly [code: string, zh: string, en: string]>;
export type Action<P extends Program> = Page & {
    op: Extract<keyof P, string>;
    detail: Text;
};
export declare const literal: (s: string) => Text;
export type Stop = Page['mark'];
//# sourceMappingURL=structureslab-trace.d.ts.map