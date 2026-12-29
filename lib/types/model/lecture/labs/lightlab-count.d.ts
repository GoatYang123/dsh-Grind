import { type Params, type Text } from './lab-kit.js';
export declare const countNames: Text[];
export declare const tail = 10;
export declare const binName: (bin: number) => string;
export declare const fractionalFock: (p: Params) => boolean;
export declare function numberLaw(state: number, mean: number): {
    mean: number;
    variance: number;
    fano: number | undefined;
    g2: number | undefined;
    probs: number[];
    masses: number[];
    draw: (u: number) => number;
};
export declare function photonCount(p: Params, t: number): {
    k: number;
    bin: number;
    tally: number[];
    record: number[];
    last: number | undefined;
    chance: number;
    hits: number;
    rate: number | undefined;
    average: number | undefined;
    mean: number;
    variance: number;
    fano: number | undefined;
    g2: number | undefined;
    probs: number[];
    masses: number[];
    draw: (u: number) => number;
};
export declare const lightcount: import("./definitions.js").LessonLab;
//# sourceMappingURL=lightlab-count.d.ts.map