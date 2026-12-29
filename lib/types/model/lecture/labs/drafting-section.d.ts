import { type Params } from './lab-kit.js';
import { type Solid } from './drafting-solid.js';
/** A vertical through bore with a counterbore as deep as its round boss.
 * The observer looks from the front (+y). Only y >= d survives the cut. */
export declare const travel = 5;
export declare const halfChord: (r: number, d: number) => number;
export declare function sectionAt(p: Params, t: number): {
    solid: Solid;
    d: number;
    r: number;
    R: number;
    small: number;
    large: number;
    face: number;
    rear: number;
    area: number;
    length: number;
    depth: number;
    h: number;
    step: number;
    boss: number;
};
export declare const sectioncut: import("./definitions.js").LessonLab;
//# sourceMappingURL=drafting-section.d.ts.map