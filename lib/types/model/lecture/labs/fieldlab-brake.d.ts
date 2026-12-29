import { type Params } from './lab-kit.js';
export declare const brakeEnd = 2, startX = 1;
export declare function rodAt(p: Params, t: number): {
    m: number;
    R: number;
    L: number;
    v0: number;
    B: number;
    open: boolean;
    damping: number;
    v: number;
    travel: number;
    x: number;
    flux: number;
    emf: number;
    I: number;
    F: number;
    initial: number;
    kinetic: number;
    heat: number;
    power: number;
};
export declare function rodTime(p: Params, where: number): number;
export declare function brakeScale(p: Params): {
    min: number;
    max: number;
    step: number;
    start: number;
};
export declare const lenzbrake: import("./definitions.js").LessonLab;
//# sourceMappingURL=fieldlab-brake.d.ts.map