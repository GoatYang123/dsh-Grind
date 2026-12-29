import { type Params } from './lab-kit.js';
export declare function enclosedShare(a: number, R: number, d: number): number;
export declare function circularB(amps: number, a: number, x: number, y: number): {
    bx: number;
    by: number;
};
export declare function ampereAt(p: Params, t: number): {
    d: number;
    R: number;
    a: number;
    I: number;
    f: number;
    angle: number;
    c: number;
    s: number;
    x: number;
    y: number;
    r: number;
    bx: number;
    by: number;
    tangent: number;
    local: number;
    share: number;
    full: number;
    sum: number;
    B: number;
};
export declare function ampereScale(p: Params): {
    min: number;
    max: number;
    step: number;
    start: number;
};
export declare function amperePeak(p: Params): number;
export declare const amperepath: import("./definitions.js").LessonLab;
//# sourceMappingURL=fieldlab-ampere.d.ts.map