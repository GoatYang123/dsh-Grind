import { type Params } from './lab-kit.js';
export declare const strikeClock = 0.06, rodLength = 1.2;
export declare function percussion(p: Params): {
    m: number;
    M: number;
    L: number;
    cm: number;
    I: number;
    sweet: number;
};
export declare function strikeAt(p: Params, t: number): {
    after: boolean;
    J: number;
    hit: number;
    rate: number;
    theta: number;
    reaction: number;
    speed: number;
    px: number;
    energy: number;
    bearing: number;
    x: number;
    y: number;
    m: number;
    M: number;
    L: number;
    cm: number;
    I: number;
    sweet: number;
};
export declare function pivotScale(p: Params): {
    min: number;
    max: number;
    step: number;
    start: number;
};
export declare const strikepivot: import("./definitions.js").LessonLab;
//# sourceMappingURL=fieldlab-percussion.d.ts.map