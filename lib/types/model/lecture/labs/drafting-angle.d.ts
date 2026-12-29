import { type Params } from './lab-kit.js';
import { type Solid } from './drafting-solid.js';
/** 第一角法。由左向右看时，图纸的右向是实体的 −y，前缘在图的右手边。 */
export declare function bracket(p: Params): {
    solid: Solid;
    length: number;
    depth: number;
    thick: number;
    bevel: number;
    lug: {
        x: number;
        z: number;
        r: number;
        bore: number;
        front: number;
        back: number;
    };
    bore: {
        u: number;
        v: number;
        r: number;
        id: number;
    };
    height: number;
    side: number;
};
export declare const firstangle: import("./definitions.js").LessonLab;
//# sourceMappingURL=drafting-angle.d.ts.map