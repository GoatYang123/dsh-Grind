import { type Params } from './lab-kit.js';
export { draws } from './statistics.js';
export declare const replay: () => import("../physics/types.js").Control;
export declare const batch = 512;
export declare function exposure(k: number): number;
export declare function shots(t: number): number;
export declare const series: {
    duration: number;
    speed: number;
    marks: () => import("./lab-kit.js").Moment[];
    frame: (_p: Params, t: number, zh: boolean) => string;
};
export declare function percent(prob: number, decimals?: number): string;
//# sourceMappingURL=lightlab-series.d.ts.map