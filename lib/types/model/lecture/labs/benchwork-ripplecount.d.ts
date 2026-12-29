import { type Params } from './lab-kit.js';
export declare const sampleAt = 2.5;
export declare function counter(p: Params, t: number): {
    sync: number;
    seed: number;
    initial: string;
    delay: number;
    changes: number[];
    now: number;
    final: number;
    settled: number;
    code: number;
    word: string;
    done: number;
    from: (j: number) => number;
    moving: (j: number) => boolean;
    stable: boolean;
    transient: boolean;
};
export declare function counterMoments(p: Params): import("./lab-kit.js").Moment[];
export declare const ripplecount: import("./definitions.js").LessonLab;
//# sourceMappingURL=benchwork-ripplecount.d.ts.map