import { type Params } from './lab-kit.js';
import { type Action } from './structureslab-trace.js';
export declare const sumCode: {
    readonly build: readonly ["T ← build(A)", "建好区间树", "Build tree"];
    readonly write: readonly ["T[leaf(i)] ← v", "改一个叶子", "Write leaf"];
    readonly pull: readonly ["for p ↑: pull(p)", "回写父节点", "Update parent"];
    readonly begin: readonly ["s ← 0, query(root)", "开始查询", "Start query"];
    readonly skip: readonly [" if p∩Q=∅: return", "没有交集", "Disjoint"];
    readonly take: readonly [" if p ⊆ Q: s += T[p]", "整段取走", "Take whole"];
    readonly split: readonly [" else: query children", "拆成两段", "Split range"];
    readonly finish: readonly ["return s", "区间和", "Range sum"];
};
export declare const original: readonly [2, 1, 3, 2, 4, 1, 2, 3];
export declare function bounds(node: number): [number, number];
export declare const span: (l: number, r: number) => string;
export declare const interval: (p: Params) => [number, number];
export declare const indexOfLeaf: (i: number) => number;
type SumFrame = Action<typeof sumCode> & {
    tree: number[];
    pending: number[];
    used: number[];
    skipped: number[];
    node: number;
    sum: number;
};
export declare function sumSteps(p: Params): SumFrame[];
export declare const sumFilm: {
    at: (p: Params, t: number) => {
        now: SumFrame;
        next: SumFrame;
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
export declare const segsum: import("./definitions.js").LessonLab;
export {};
//# sourceMappingURL=structureslab-sums.d.ts.map