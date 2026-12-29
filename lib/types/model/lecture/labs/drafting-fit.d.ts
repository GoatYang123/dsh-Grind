import { type Params } from './lab-kit.js';
import { type Extrusion, type Solid } from './drafting-solid.js';
export declare const closeTime = 4;
/** Signed slack in the entered decimal dimensions. No display rounding or
 * arbitrary tolerance decides which face makes contact. Lengths are 2–42 mm. */
export declare function slack(shoulder: number, ring: number, wheel: number): number;
export type Component = {
    id: number;
    pieces: Extrusion[];
    from: number;
    to: number;
};
/** Fixed stop face at x=0. A rigid axial push first meets either the shaft
 * shoulder or the roller rim. Any shortfall remains a real gap at the shoulder.
 * Explosion adds drawing distances along X only, without changing lengths. */
export declare function assemblyAt(p: Params, t: number): {
    solid: Solid;
    parts: Component[];
    pin: Component;
    spacer: Component;
    wheel: Component;
    plate: Component;
    open: number;
    root: number;
    shoulder: number;
    left: number;
    right: number;
    reserve: number;
    play: number;
    miss: number;
    short: number;
    spacing: number;
};
export declare function fitStatus(p: Params, t: number, zh: boolean): "沿轴分开" | "Exploded" | "轴肩未到位" | "Shoulder held off" | "轴肩到位" | "Shoulder seated" | "两处同时接触" | "Both faces touch";
export declare const explodedfit: import("./definitions.js").LessonLab;
//# sourceMappingURL=drafting-fit.d.ts.map