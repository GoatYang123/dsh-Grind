import { type Params } from './lab-kit.js';
export declare function fold(p: Params, t: number): {
    r1: number;
    r2: number;
    r3: number;
    r4: number;
    short: boolean;
    volts: number;
    leg: number;
    parallel: number;
    resistance: number;
    total: number;
    vx: number;
    vm: number;
    i2: number;
    i3: number;
    i4: number;
    phase: number;
};
export declare const foldName: (t: number, zh: boolean) => string;
export declare const netfold: import("./definitions.js").LessonLab;
//# sourceMappingURL=benchwork-netfold.d.ts.map