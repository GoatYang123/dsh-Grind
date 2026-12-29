import { type Params } from './lab-kit.js';
export declare const gasR = 8.314;
export declare function sameTemp(p: Params): {
    V: number;
    P: number;
};
export declare function gasScale(p: Params): {
    min: number;
    max: number;
    step: number;
    start: number;
};
export declare function gasAt(p: Params, t: number): {
    f: number;
    i: number;
    j: number;
    v: number;
    w: number;
    path: number;
    V: number;
    P: number;
    work: number;
    U: number;
    Q: number;
    T: number;
    change: number;
    target: number;
    initialT: number;
    iso: boolean;
};
export declare const heatpaths: import("./definitions.js").LessonLab;
//# sourceMappingURL=fieldlab-gas.d.ts.map