/**
 * 立体图形：长方体、棱柱、棱锥。正面照原样，往后的棱朝右上方斜过去、画短一半，和课本上的画法一样。
 * 看不见的棱画虚线，哪几条看不见是算出来的。顶点默认都标字母：底面从 A 起转一圈，上面那一圈是 A₁ B₁ C₁，棱锥的尖是 P。
 *
 * 导师只写一样东西，这里把它拆成顶点和棱。拆出来的各有编号（`cube-A1`、`cube-AB`），后面能单独点亮、连线。
 */
import type { ScenePart } from './scene.js';
export declare const SOLIDS: readonly ["cuboid", "prism", "pyramid"];
export type Solid = (typeof SOLIDS)[number];
export declare const SOLID_R = 24;
type Body = Pick<ScenePart, 'solid' | 'sides' | 'size' | 'names'>;
export declare const cornerCount: (body: Body) => number;
/** 每个顶点叫什么。题里另有叫法就用题里的，先底面，再上面。 */
export declare function cornerNames(body: Body): readonly string[];
/** 拆成一条条棱和一个个顶点。那一样东西自己还留着，挪它、点亮它、拿掉它，就是对整个立体做。 */
export declare function opened(part: ScenePart): ScenePart[];
/** 导师写全了没有。没问题就是空的。 */
export declare function solidNeeds(part: ScenePart): string | null;
export {};
//# sourceMappingURL=solid.d.ts.map