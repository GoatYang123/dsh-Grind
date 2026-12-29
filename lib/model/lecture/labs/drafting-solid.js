function axes(a) {
    return a === 0 ? { a, i: 1, j: 2 } : a === 1 ? { a, i: 0, j: 2 } : { a, i: 0, j: 1 };
}
export function block(a, lo, hi, id, finish, hole, bevel = 0) {
    const ax = axes(a), { i, j } = ax;
    return { ...ax, from: lo[a], to: hi[a], u: (lo[i] + hi[i]) / 2, v: (lo[j] + hi[j]) / 2,
        halfU: (hi[i] - lo[i]) / 2, halfV: (hi[j] - lo[j]) / 2, round: false, bevel, id, finish, hole };
}
export function cylinder(a, from, to, u, v, r, id, finish, hole) {
    return { ...axes(a), from, to, u, v, halfU: r, halfV: r, round: true, bevel: 0, hole, id, finish };
}
/** 沿水平、竖直方向各做一次支撑函数，精确包住圆柱和倒角，保留相同的横纵比例。 */
export function bounds(pieces, d) {
    let low = Infinity, high = -Infinity;
    for (const p of pieces) {
        const du = Math.abs(d[p.i]), dv = Math.abs(d[p.j]), dw = Math.abs(d[p.a]);
        const mid = p.u * d[p.i] + p.v * d[p.j] + (p.from + p.to) * .5 * d[p.a];
        const half = dw * (p.to - p.from) / 2 + (p.round ? p.halfU * Math.hypot(du, dv) :
            p.halfU * du + p.halfV * dv - p.bevel * Math.min(du, dv));
        low = Math.min(low, mid - half);
        high = Math.max(high, mid + half);
    }
    return [low, high];
}
//# sourceMappingURL=drafting-solid.js.map