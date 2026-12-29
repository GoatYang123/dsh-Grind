/** 右手系，mm。x 向右，y 由前向后，z 向上。零件由沿三根轴的有界拉伸体并成。
 * 每层可有一个平行于拉伸方向的偏心通孔。改变截面或孔径时在轴向分层。
 * 制图、求交和拾取直接取这份实体的尺寸，孔壁不是盖在端面上的色块。 */
export type Axis = 0 | 1 | 2;
export type Point = [number, number, number];
export type Finish = 'enamel' | 'steel' | 'brass' | 'jade';
export type Opening = {
    u: number;
    v: number;
    r: number;
    id: number;
};
export interface Extrusion {
    a: Axis;
    /** 依次为拉伸轴、截面横轴和截面纵轴。 */
    i: Axis;
    j: Axis;
    from: number;
    to: number;
    u: number;
    v: number;
    halfU: number;
    halfV: number;
    round: boolean;
    bevel: number;
    hole: Opening | undefined;
    id: number;
    finish: Finish;
}
export type Cut = {
    y: number;
    x0: number;
    x1: number;
    z0: number;
    z1: number;
};
export type Solid = {
    pieces: Extrusion[];
    cut?: Cut;
};
export declare function block(a: Axis, lo: Point, hi: Point, id: number, finish: Finish, hole?: Opening, bevel?: number): Extrusion;
export declare function cylinder(a: Axis, from: number, to: number, u: number, v: number, r: number, id: number, finish: Finish, hole?: Opening): Extrusion;
/** 沿水平、竖直方向各做一次支撑函数，精确包住圆柱和倒角，保留相同的横纵比例。 */
export declare function bounds(pieces: Extrusion[], d: Point): [number, number];
//# sourceMappingURL=drafting-solid.d.ts.map