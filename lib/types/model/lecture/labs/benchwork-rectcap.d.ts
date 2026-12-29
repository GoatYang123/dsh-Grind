import { type Params } from './lab-kit.js';
export declare function bridge(p: Params): {
    vp: number;
    hz: number;
    drop: number;
    rl: number;
    c: number;
    tau: number;
    max: number;
    min: number;
    ripple: number;
    off: number;
    on: number;
    uOff: number;
    period: number;
    at: (t: number) => {
        v: number;
        raw: number;
        i: number;
        ic: number;
        supply: number;
        pair: number;
        source: number;
        ms: number;
        angle: number;
    };
};
export declare function bridgeMoments(p: Params): import("./lab-kit.js").Moment[];
export declare const rectcap: import("./definitions.js").LessonLab;
//# sourceMappingURL=benchwork-rectcap.d.ts.map