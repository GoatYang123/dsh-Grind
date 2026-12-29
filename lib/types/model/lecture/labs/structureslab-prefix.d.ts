import { type Params } from './lab-kit.js';
import { type Action } from './structureslab-trace.js';
export declare const prefixCode: {
    readonly start: readonly ["π[0] ← 0", "第一个字符", "First letter"];
    readonly seed: readonly ["for i: j ← π[i−1]", "沿用上一格", "Read prior π"];
    readonly test: readonly [" compare P[i], P[j]", "比两个字符", "Compare"];
    readonly grow: readonly ["  = : j ← j + 1", "成功延长", "Extend"];
    readonly zero: readonly ["  ≠, j=0: keep 0", "没有匹配", "No match"];
    readonly fall: readonly ["  ≠,j>0: j←π[j−1] ↺", "回跳再试", "Fall back"];
    readonly save: readonly [" π[i] ← j", "写入这一格", "Write cell"];
    readonly finish: readonly ["return π", "末格长度", "Last length"];
};
export declare const alphabet = "ABC";
export declare const patternOf: (p: Params) => string;
type PrefixFrame = Action<typeof prefixCode> & {
    i: number;
    j: number;
    read: number | null;
    table: number[];
    chain: number[];
    checks: number;
};
export declare function prefixSteps(p: Params): PrefixFrame[];
export declare const prefixFilm: {
    at: (p: Params, t: number) => {
        now: PrefixFrame;
        next: PrefixFrame;
        i: number;
        end: number;
        f: number;
    };
    clock: {
        duration: (p: Params) => number;
        marks: (p: Params) => import("./lab-kit.js").Moment[];
        frame: (p: Params, t: number, zh: boolean) => string;
        note: (p: Params, t: number, zh: boolean) => string;
        feedback: (p: Params, t: number, zh: boolean) => string;
    };
};
export declare const kmptable: import("./definitions.js").LessonLab;
export {};
//# sourceMappingURL=structureslab-prefix.d.ts.map