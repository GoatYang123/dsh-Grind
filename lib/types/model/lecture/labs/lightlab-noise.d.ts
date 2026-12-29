import { type Params } from './lab-kit.js';
export declare function quadrature(p: Params): {
    x: number;
    y: number;
    vx: number;
    vy: number;
    variance: number;
    sigma: number;
    pointX: number;
    pointY: number;
    product: number;
    ratio: number;
    db: number;
    r: number;
};
export declare const gaussianDensity: (x: number, sigma: number) => number;
export declare function homodyne(p: Params, t: number): {
    k: number;
    record: number[];
    last: number | undefined;
    rms: number | undefined;
    x: number;
    y: number;
    vx: number;
    vy: number;
    variance: number;
    sigma: number;
    pointX: number;
    pointY: number;
    product: number;
    ratio: number;
    db: number;
    r: number;
};
export declare const lightnoise: import("./definitions.js").LessonLab;
//# sourceMappingURL=lightlab-noise.d.ts.map