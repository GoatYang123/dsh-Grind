import { type Params, type Text } from './lab-kit.js';
export declare const pairNames: Text[];
export declare function correlation(mode: number, tau: number, signal: number, delay: number, width?: number): number;
export declare function gateLaw(p: Params): {
    tau: number;
    rho: number;
    delay: number;
    mode: number;
    width: number;
    point: (d: number) => number;
    ideal: (d: number) => number;
    average: number;
    left: number;
    right: number;
};
export declare function hbt(p: Params, t: number): {
    k: number;
    counts: number;
    expected: number;
    baseline: number;
    observed: number | undefined;
    tau: number;
    rho: number;
    delay: number;
    mode: number;
    width: number;
    point: (d: number) => number;
    ideal: (d: number) => number;
    average: number;
    left: number;
    right: number;
};
export declare const lightpairs: import("./definitions.js").LessonLab;
//# sourceMappingURL=lightlab-pairs.d.ts.map