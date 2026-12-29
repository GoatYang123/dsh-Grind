import { type Params } from './lab-kit.js';
export type XYZ = [number, number, number];
export declare const tau: number;
export declare function element(p: Params, angle: number): XYZ;
export declare function loopLimit(p: Params): number;
export declare function loopScale(p: Params): {
    min: number;
    max: number;
    step: number;
    start: number;
};
export declare function loopAt(p: Params, t: number): {
    R: number;
    d: number;
    z: number;
    I: number;
    angle: number;
    fraction: number;
    paired: boolean;
    sweep: number;
    x: number;
    y: number;
    bz: number;
    side: number;
    size: number;
    end: XYZ;
};
export declare const biotloop: import("./definitions.js").LessonLab;
//# sourceMappingURL=fieldlab-biot.d.ts.map