import { type Params } from './lab-kit.js';
export declare const minterms: number[];
export declare const gray: number[];
export declare const bits: (i: number) => string;
export declare const truth: (p: Params, i: number) => number;
declare const cubes: {
    care: number;
    value: number;
    term: string;
    free: string;
    mask: number;
    cells: number[];
    literals: number;
    wrap: boolean;
}[];
export type Implicant = typeof cubes[number];
export declare function minimalSop(mask: number): {
    groups: {
        care: number;
        value: number;
        term: string;
        free: string;
        mask: number;
        cells: number[];
        literals: number;
        wrap: boolean;
    }[];
    literals: number;
    terms: number;
    expr: string;
};
export declare function mapState(p: Params, t: number): {
    ones: number[];
    stage: number;
    index: number;
    group: {
        care: number;
        value: number;
        term: string;
        free: string;
        mask: number;
        cells: number[];
        literals: number;
        wrap: boolean;
    } | undefined;
    groups: {
        care: number;
        value: number;
        term: string;
        free: string;
        mask: number;
        cells: number[];
        literals: number;
        wrap: boolean;
    }[];
    literals: number;
    terms: number;
    expr: string;
};
export declare const kmap: import("./definitions.js").LessonLab;
export {};
//# sourceMappingURL=benchwork-kmap.d.ts.map