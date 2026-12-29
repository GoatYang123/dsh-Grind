import { gravity, niceTop, digits } from '../physics/controls.js';
import { clamp, ctl, lab, pick, stop, tex } from './lab-kit.js';
// x 指向右，s 从斜面顶端沿坡向右下。无水平外力时 (M+m)X + ms cosθ = 0。
export function wedgeAt(p, t) {
    const L = p.length, m = p.mass, M = p.wedge, g = p.gravity, fixed = !!p.lock;
    const angle = p.angle * Math.PI / 180, s = Math.sin(angle), c = Math.cos(angle);
    const run = L * c, rise = L * s, d = M + m * s * s;
    const slideA = fixed ? g * s : g * s * (M + m) / d;
    const normal = fixed ? m * g * c : m * g * c * M / d;
    const backA = fixed ? 0 : -normal * s / M;
    const end = Math.sqrt(2 * L / slideA), f = clamp(t / end), time = end * f;
    const relative = L * f * f, u = slideA * time;
    const share = fixed ? 0 : m / (M + m), dx = -share * c * relative;
    const x = (1 - share) * c * relative, fall = relative * s;
    const V = backA * time, vx = u * c * (1 - share), vy = -u * s;
    const px = m * vx, pw = M * V, total = fixed ? px : 0, cm = fixed ? x * m / (m + M) : 0;
    return { L, m, M, g, fixed, s, c, run, rise, normal, slideA, backA, end, time, relative, u, dx, x, fall, V, vx, vy,
        px, pw, total, cm, energy: (m * (vx * vx + vy * vy) + M * V * V) / 2, work: -normal * s * dx };
}
export function wedgeScale(p) {
    const max = niceTop(Number((p.length * Math.cos(p.angle * Math.PI / 180)).toPrecision(12)));
    return { min: -max, max, step: max / 200, start: 0 };
}
function explain(p, t, zh) {
    const a = wedgeAt(p, t), d = digits(a.relative * a.c, 5), x = digits(a.dx, 5), b = digits(a.x, 5);
    if (a.fixed)
        return zh ? `锁销抵消水平推力，楔块位移为 0。滑块相对地面向右走了 ${b} m，地面给了系统水平冲量。` :
            `The latch cancels the horizontal push. The wedge stays put and the block moves ${b} m to the right. The ground supplies a horizontal impulse.`;
    return zh ? `两者相对水平位移为 ${d} m。沿水平方向没有外力，楔块移动 ${x} m，滑块移动 ${b} m，两者的质量加权位移之和为零。` :
        `The horizontal separation changes by ${d} m. With no external horizontal force the wedge moves ${x} m and the block ${b} m. Their mass-weighted displacements sum to zero.`;
}
export const recoilwedge = lab({
    title: ['可动斜面与反冲', 'Recoiling wedge'],
    cue: /斜面(?:体)?.{0,6}(?:自由滑动|自由移动|发生反冲|可水平运动)|可动(?:的)?斜面|可动(?:的)?(?:楔块|斜劈)|(?:楔块|斜劈|斜面体).{0,10}(?:反冲|后退|滑块|光滑|移动|水平动量)|滑块.{0,10}(?:楔块|斜劈)|(?:moving|movable|mobile|free|sliding|recoiling) (?:incline|wedge)|wedge.{0,15}(?:recoil|movable|frictionless)|block.{0,10}wedge/i,
    why: ['滑块下坡，楔块会退多远？', 'How far does the wedge recoil as the block slides down?'],
    controls: [pick('lock', '底座', 'Base', [['自由', 'Free'], ['锁住', 'Latched']]),
        ctl('angle', '倾角 θ', 'Slope angle', 15, 75, 60, 1, '°'), ctl('length', '坡长 L', 'Slope length', 1, 6, 4, .1, 'm'),
        ctl('mass', '滑块质量 m', 'Block mass', .5, 5, 1, .1, 'kg'), ctl('wedge', '楔块质量 M', 'Wedge mass', .5, 8, 3, .1, 'kg'),
        { ...gravity, initial: 10 }],
    duration: p => wedgeAt(p, 0).end, speed: .21, compare: ['lock', 0, 1],
    fields: [['dx', '楔块位移', 'Wedge displacement', 'm', 5], ['x', '滑块水平位移', 'Block horizontal travel', 'm', 5],
        ['normal', '斜面支持力', 'Contact force', 'N', 5], ['back', '楔块水平加速度', 'Wedge acceleration', 'm/s²', 5],
        ['slide', '沿坡相对加速度', 'Acceleration along slope', 'm/s²', 5],
        ['cm', '质心水平位移', 'Horizontal COM shift', 'm', 5], ['total', '总水平动量', 'Total horizontal momentum', 'kg·m/s', 5],
        ['kinetic', '总动能', 'Total kinetic energy', 'J', 5], ['work', '斜面对滑块做功', 'Work on block by normal', 'J', 5]],
    inline: ['dx', 'x', 'normal', 'total'],
    data: (p, t) => { const a = wedgeAt(p, t); return [a.dx, a.x, a.normal, a.backA, a.slideA, a.cm, a.total, a.energy, -a.work]; },
    marks: (_, T) => [stop('start', '松手', 'Release', 0), stop('half', '时间过半', 'Half time', T / 2),
        stop('mid', '坡长一半', 'Mid-slope', T / Math.SQRT2), stop('foot', '到达坡脚', 'At the foot', T)],
    frame: (_, t) => digits(t, 5) + ' s',
    given: (p, zh) => zh ? `坡长 ${p.length} m，倾角 ${p.angle}°。${p.mass} kg 滑块从 ${p.wedge} kg 楔块顶端静止释放，坡面和地面光滑，底座${p.lock ? '锁住' : '自由'}。g = ${p.gravity} m/s²，向右为正。` :
        `A ${p.mass} kg block starts from rest on a ${p.wedge} kg wedge. Slope ${p.length} m at ${p.angle}°. Smooth contacts, base ${p.lock ? 'latched' : 'free'}, g = ${p.gravity} m/s². Right is positive.`,
    hint: ['拖滑块回放。点锁销切换底座，拖左边的金点改坡角，看两支水平动量箭头。', 'Drag the block through time. Toggle the latch or drag the gold angle knob. Compare the two horizontal momenta.'],
    note: explain, feedback: explain,
    assume: ['斜面与地面光滑，楔块只平移。滑块按质点处理。末帧取刚到坡脚、尚未碰地的一瞬。', 'Frictionless contacts. The wedge only translates. A point block slides until just before it reaches the floor.'],
    caption: ['地面系，右为正。虚线轮廓标初位，黑白点标系统质心的水平位置。滑块和轮子放大。', 'Ground frame, right positive. Dashes mark the initial outline. The split dot tracks the system center of mass along x. Block and wheels enlarged.'],
    math: [tex `x=X+s\cos\theta,\quad M\ddot X=-N\sin\theta\quad(\rm free)`,
        tex `N=\frac{Mm g\cos\theta}{M+m\sin^2\theta},\quad X=-\frac{ms\cos\theta}{M+m}\quad(\rm free)`,
        tex `X=0,\quad N=mg\cos\theta\quad(\rm latched)`],
    forecast: { at: 'foot', direct: true, label: '楔块位移', en: 'Wedge displacement', unit: 'm', scale: wedgeScale,
        read: (p, t) => wedgeAt(p, t).dx, explain },
    source: 'UC San Diego Physics 1A, lecture 8C, frictionless movable wedge (slide 26).',
});
//# sourceMappingURL=fieldlab-wedge.js.map