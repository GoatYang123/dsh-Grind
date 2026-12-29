import { type Params } from './lab-kit.js';
export declare const pulseFrame = 3;
export declare const drivenTime: (p: Params, t: number) => number;
export declare function stateAt(p: Params, u: number): {
    u: number;
    frequency: number;
    ceiling: number;
    e: number;
    gr: number;
    gi: number;
    excited: number;
    ground: number;
};
export declare function rabi(p: Params, t: number): {
    k: number;
    last: string | undefined;
    hits: number;
    record: string[];
    rate: number | undefined;
    u: number;
    frequency: number;
    ceiling: number;
    e: number;
    gr: number;
    gi: number;
    excited: number;
    ground: number;
};
export declare const lightrabi: import("./definitions.js").LessonLab;
//# sourceMappingURL=lightlab-rabi.d.ts.map