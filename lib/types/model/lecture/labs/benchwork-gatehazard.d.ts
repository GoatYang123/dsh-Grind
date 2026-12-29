import { type Params } from './lab-kit.js';
export declare function hazard(p: Params, t: number): {
    dp: number;
    dn: number;
    load: number;
    rise: number;
    guard: number;
    tp: number;
    tn: number;
    fall: number;
    up: number;
    lo: number;
    hi: number;
    width: number;
    a: number;
    ab: number;
    nc: number;
    any: number;
    out: number;
    now: number;
};
export declare function hazardMoments(p: Params): import("./lab-kit.js").Moment[];
export declare const gatehazard: import("./definitions.js").LessonLab;
//# sourceMappingURL=benchwork-gatehazard.d.ts.map