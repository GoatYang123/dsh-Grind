import { type Params } from './lab-kit.js';
export declare const maxSites = 12;
export declare function perSite(temp: number): {
    q: number;
    p: number;
    c: number;
};
export declare const peakTemp: number;
export declare function canonical(p: Params): {
    n: number;
    temp: number;
    bin: number;
    c: number;
    z: number;
    variance: number;
    mean: number;
    ways: number;
    one: number | undefined;
    probs: number[];
    prob: number;
    chance: number;
};
export declare function fluctuations(p: Params, t: number): {
    k: number;
    tally: number[];
    up: boolean[];
    last: number | undefined;
    rate: number | undefined;
    sampleMean: number | undefined;
    sampleVar: number | undefined;
    n: number;
    temp: number;
    bin: number;
    c: number;
    z: number;
    variance: number;
    mean: number;
    ways: number;
    one: number | undefined;
    probs: number[];
    prob: number;
    chance: number;
};
export declare const lightheat: import("./definitions.js").LessonLab;
//# sourceMappingURL=lightlab-heat.d.ts.map