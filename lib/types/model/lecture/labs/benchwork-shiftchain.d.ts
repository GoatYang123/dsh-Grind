import { type Params } from './lab-kit.js';
export declare function shifts(p: Params, t: number): {
    seed: number;
    stream: number[];
    delay: number;
    events: {
        edge: number;
        ready: number;
        old: number;
        code: number;
        flip: number;
    }[];
    now: number;
    index: number;
    din: number;
    clock: number;
    edge: {
        edge: number;
        ready: number;
        old: number;
        code: number;
        flip: number;
    } | undefined;
    busy: boolean;
    code: number;
    d: number;
    word: string;
    held: string;
    flips: number[][];
    cycles: number;
    updated: number;
    phase: number;
};
export declare const shiftchain: import("./definitions.js").LessonLab;
//# sourceMappingURL=benchwork-shiftchain.d.ts.map