import { type Params } from './lab-kit.js';
export declare const spoolR = 0.2, spoolG = 10;
export declare const throughFoot: (p: Params) => number;
export declare const spoolScale: (p: Params) => {
    min: number;
    max: number;
    step: number;
    start: number;
};
export declare function spoolAt(p: Params, t: number): {
    m: number;
    R: number;
    r: number;
    I: number;
    F: number;
    c: number;
    s: number;
    N: number;
    friction: number;
    limit: number;
    need: number;
    critical: number;
    lever: number;
    moment: number;
    rolls: boolean;
    ax: number;
    alpha: number;
    dx: number;
    phi: number;
    v: number;
    omega: number;
    slip: number;
    work: number;
    energy: number;
    heat: number;
};
export declare const spoolpull: import("./definitions.js").LessonLab;
//# sourceMappingURL=fieldlab-spool.d.ts.map