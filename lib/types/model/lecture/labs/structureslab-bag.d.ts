import { type Params } from './lab-kit.js';
import { type Action } from './structureslab-trace.js';
export declare const bagCode: (repeat: boolean) => {
    readonly start: readonly ["d[0..W] ← 0", "初始全为零", "Start at zero"];
    readonly item: readonly ["for (w,v) in items:", "换一种物品", "Next item"];
    readonly skip: readonly [" if w>W: skip", "超出容量", "Too heavy"];
    readonly scan: readonly [" for c = w ↑ W:" | " for c = W ↓ w:", "从小到大" | "从大到小", "Ascending" | "Descending"];
    readonly read: readonly ["  t ← d[c−w] + v", "试着装入", "Try taking"];
    readonly write: readonly ["  d[c] ← max(d[c],t)", "保留较大值", "Keep best"];
    readonly finish: readonly ["return d[W]", "最大价值", "Best value"];
};
export declare const items: (p: Params) => {
    key: string;
    w: number;
    v: number;
}[];
type Cell = {
    score: number;
    bag: string;
};
type Proposal = {
    source: number;
    old: number;
    base: number;
    score: number;
    fresh: boolean;
};
type BagFrame = Action<ReturnType<typeof bagCode>> & {
    item: number;
    c: number;
    row: Cell[];
    before: Cell[];
    done: number[];
    proposal: Proposal | null;
};
export declare function bagSteps(p: Params): BagFrame[];
export declare const bagFilm: {
    at: (p: Params, t: number) => {
        now: BagFrame;
        next: BagFrame;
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
export declare const bagdp: import("./definitions.js").LessonLab;
export {};
//# sourceMappingURL=structureslab-bag.d.ts.map