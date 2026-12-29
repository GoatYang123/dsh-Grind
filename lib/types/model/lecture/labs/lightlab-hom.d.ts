import { type Params } from './lab-kit.js';
export declare const envelope: (t: number, sigma: number) => number;
export declare function splitter(p: Params): {
    overlap: number;
    split: number;
    together: number;
    R: number;
    T: number;
    delay: number;
    sigma: number;
    angle: number;
    baseline: number;
    visibility: number;
    at: (tau: number) => {
        overlap: number;
        split: number;
        together: number;
    };
};
export declare function hom(p: Params, t: number): {
    k: number;
    counts: number[];
    last: number | undefined;
    rate: number | undefined;
    overlap: number;
    split: number;
    together: number;
    R: number;
    T: number;
    delay: number;
    sigma: number;
    angle: number;
    baseline: number;
    visibility: number;
    at: (tau: number) => {
        overlap: number;
        split: number;
        together: number;
    };
};
export declare const portPair: (n: number) => string;
export declare const lighthom: import("./definitions.js").LessonLab;
//# sourceMappingURL=lightlab-hom.d.ts.map