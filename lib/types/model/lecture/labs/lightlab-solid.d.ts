import { type Params } from './lab-kit.js';
export declare const maxSolid = 8, maxQuanta = 12;
export declare const multiplicity: (n: number, q: number) => number;
export declare function allocations(p: Params): {
    a: number;
    b: number;
    Q: number;
    bin: number;
    total: number;
    weights: number[];
    modes: number[];
    weight: number;
    mean: number;
    chance: number;
    wa: number;
    wb: number;
};
type Law = ReturnType<typeof allocations>;
export declare function occupation(n: number, q: number, rank: number): number[];
export declare function splitRank(law: Law, rank: number): {
    qa: number;
    rank: number;
};
export declare function microstate(law: Law, qa: number, rank: number): {
    A: number[];
    B: number[];
};
export declare function solid(p: Params, t: number): {
    k: number;
    tally: number[];
    hit: number;
    displayed: {
        A: number[];
        B: number[];
    } | undefined;
    last: number | undefined;
    average: number | undefined;
    rate: number | undefined;
    a: number;
    b: number;
    Q: number;
    bin: number;
    total: number;
    weights: number[];
    modes: number[];
    weight: number;
    mean: number;
    chance: number;
    wa: number;
    wb: number;
};
export declare function modeText(law: Law, zh: boolean): string;
export declare const lightsolid: import("./definitions.js").LessonLab;
export {};
//# sourceMappingURL=lightlab-solid.d.ts.map