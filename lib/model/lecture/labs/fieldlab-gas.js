import { digits, niceTop } from '../physics/controls.js';
import { clamp, ctl, lab, pick, stop, tex } from './lab-kit.js';
export const gasR = 8.314;
const lerp = (a, b, u) => u === 1 ? b : a + (b - a) * u;
const delta = (b, a) => Math.abs(b - a) < 4 * Number.EPSILON * Math.max(Math.abs(b), Math.abs(a)) ? 0 : b - a;
export function sameTemp(p) {
    const product = p.initialv * p.initialp, lo = Math.max(5, product / 250), hi = Math.min(40, product / 50);
    let V = clamp(p.finalv, lo, hi);
    if (Math.abs(V - p.initialv) < 1e-10)
        V = hi - p.initialv >= p.initialv - lo ? hi : lo;
    return { V, P: clamp(product / V, 50, 250) };
}
export function gasScale(p) {
    const max = niceTop(Math.max(500, Math.abs(p.finalv - p.initialv) * Math.max(p.finalp, p.initialp)));
    return { min: -max, max, step: max / 200, start: 0 };
}
// 1 kPa·L = 1 J。两条折线各用一半进度走每段。幂律路径在 ln V 和 ln p 间直线插值。
// 等温极限用 expm1(x)/x → 1，避免端点温度极接近时把一笔有限的功算成零。
export function gasAt(p, t) {
    const f = clamp(t / 4), i = p.initialp, j = p.finalp, v = p.initialv, w = p.finalv, path = p.path;
    const base = i * v, target = delta(j * w, base), first = Math.min(1, 2 * f), second = Math.max(0, 2 * f - 1);
    const logV = Math.log1p((w - v) / v);
    let V, P, work, change;
    if (path === 3) {
        const z = f * Math.log1p(target / base), ratio = z ? Math.expm1(z) / z : 1;
        V = f === 1 ? w : v * Math.exp(logV * f);
        P = f === 1 ? j : i === j ? i : base * Math.exp(z) / V;
        work = base * f * logV * ratio;
        change = base * Math.expm1(z);
    }
    else {
        V = lerp(v, w, path === 0 ? first : path === 1 ? second : f);
        P = lerp(i, j, path === 0 ? second : path === 1 ? first : f);
        work = (V - v) * (path === 0 ? i : path === 1 ? j : (i + P) / 2);
        change = delta(P * V, base);
    }
    if (f === 1)
        change = target;
    const U = 1.5 * change, Q = U + work, T = (base + change) / gasR;
    return { f, i, j, v, w, path, V, P, work, U, Q, T, change, target, initialT: base / gasR, iso: target === 0 && v !== w };
}
function phase(p, t, zh) {
    const a = gasAt(p, t);
    if (a.v === a.w && a.i === a.j)
        return zh ? '状态不变' : 'Fixed state';
    if (!a.f)
        return zh ? '初态' : 'Start';
    if (a.f === 1)
        return zh ? '终态' : 'End';
    if (a.path < 2 && a.f === .5)
        return zh ? '两段交界' : 'Between stages';
    if (a.path < 2) {
        const byV = (a.path === 0) === (a.f < .5);
        if (byV ? a.v === a.w : a.i === a.j)
            return zh ? '本段无变化' : 'No change in this stage';
        return byV ? (zh ? '等压' : 'Fixed p') : (zh ? '等容' : 'Fixed V');
    }
    if (a.v === a.w)
        return zh ? '等容' : 'Fixed V';
    if (a.i === a.j)
        return zh ? '等压' : 'Fixed p';
    if (a.path === 2)
        return zh ? '直线路径' : 'Straight';
    return a.iso ? (zh ? '等温' : 'Isothermal') : (zh ? '幂律路径' : 'Power law');
}
function explain(p, t, zh) {
    const a = gasAt(p, t), W = digits(a.work, 5), U = digits(a.U, 5), Q = digits(a.Q, 5);
    if (a.f === 1 && a.v === a.w)
        return zh ? `体积不变，边界功为零。传入的净热量就等于内能变化 ${U} J。` :
            `The volume is unchanged throughout. With zero boundary work, the net heat equals the internal energy change of ${U} J.`;
    if (a.path === 3 && a.iso)
        return zh ? `全程 pV 不变，内能不变。气体对外做功 ${W} J，净吸热也为 ${Q} J。` :
            `The product pV remains constant. Internal energy does not change. The gas does ${W} J of work and absorbs a net ${Q} J.`;
    return zh ? `沿体积方向积出的有符号面积为 ${W} J。此刻内能变化 ${U} J，净吸热 ${Q} J。换一条路径回到同一终态，内能变化仍由两个端点决定。` :
        `The signed area gives ${W} J of work. The internal energy change is ${U} J and the net heat in is ${Q} J. For any path between the same states, the change in internal energy depends only on the endpoints.`;
}
export const heatpaths = lab({
    title: ['气体做功与路径', 'Work along a gas path'],
    cue: /气体(?:对外)?做功(?:与路径)?|(?:功和热|功与热|功和热量|热量和功).{0,7}路径|(?:热力学|气缸|理想气体).{0,10}不同路径|(?:气体|活塞|热力学).{0,9}(?:做功路径|路径依赖|等压等容)|(?:等压.{0,5}等容|等容.{0,5}等压).{0,10}(?:功|压缩|膨胀|先后|顺序)|(?:p\s*[-–]?\s*v|压强体积).{0,8}(?:路径|面积|做功)|work along a gas path|path dependence of (?:heat|work)|work (?:on|by) a gas|p[-– ]?v (?:path|work)/i,
    why: ['初态和终态都一样，气体做的功与吸的热也一样吗？', 'Do fixed endpoints also fix work and heat?'],
    controls: [pick('path', '路径', 'Path', [['先等压', 'Fixed p first'], ['先等容', 'Fixed V first'], ['直线', 'Straight'], ['幂律', 'Power law']]),
        ctl('finalv', '终态体积', 'Final volume', 5, 40, 30, 1, 'L'), ctl('finalp', '终态压强', 'Final pressure', 50, 250, 200, 5, 'kPa'),
        ctl('initialv', '初态体积', 'Initial volume', 5, 40, 20, 1, 'L'), ctl('initialp', '初态压强', 'Initial pressure', 50, 250, 100, 5, 'kPa')],
    duration: 4, speed: .61, compare: ['path', 0, 1],
    fields: [['work', '气体对外做功', 'Work by gas', 'J', 5], ['internal', '内能变化', 'Change in internal energy', 'J', 5],
        ['heat', '净吸热', 'Net heat in', 'J', 5], ['temperature', '温度', 'Temperature', 'K', 5],
        ['volume', '当前体积', 'Volume now', 'L', 5], ['pressure', '当前压强', 'Pressure now', 'kPa', 5],
        ['starttemp', '初始温度', 'Initial temperature', 'K', 5], ['finaltemp', '终态温度', 'Final temperature', 'K', 5]],
    inline: ['work', 'internal', 'heat', 'temperature', 'volume', 'pressure'],
    data: (p, t) => { const a = gasAt(p, t); return [a.work, a.U, a.Q, a.T, a.V, a.P, a.initialT, a.w * a.j / gasR]; },
    marks: () => [stop('start', '初态', 'Start', 0), stop('quarter', '进度 ¼', 'Quarter', 1), stop('mid', '进度 ½', 'Half', 2),
        stop('third', '进度 ¾', 'Three quarters', 3), stop('finish', '终态', 'End', 4)],
    frame: (p, t, zh) => phase(p, t, zh) + ' · ' + digits(100 * clamp(t / 4), 4) + '%',
    given: (p, zh) => {
        const route = zh ? ['先等压再等容', '先等容再等压', '沿直线', '按幂律（双对数坐标内的直线）'] : ['fixed pressure then fixed volume', 'fixed volume then fixed pressure', 'a straight line', 'a straight line in log-log coordinates'];
        return zh ? `1 mol 单原子理想气体从 (${p.initialv} L, ${p.initialp} kPa) 准静态地变到 (${p.finalv} L, ${p.finalp} kPa)，${route[p.path]}。气体向外做功为正。` :
            `One mole of ideal monatomic gas goes quasi-statically from (${p.initialv} L, ${p.initialp} kPa) to (${p.finalv} L, ${p.finalp} kPa) via ${route[p.path]}. Work done by the gas is positive.`;
    },
    hint: ['拖空心终点改变体积和压强。点路径换过程，再反向压缩，比较有符号的面积。', 'Drag the open endpoint to change volume and pressure. Switch paths and try compression to check the signed area.'],
    note: explain, feedback: explain,
    assume: ['1 mol 单原子理想气体，R = 8.314 J/(mol·K)。准静态，只做体积功，气体做功和净吸热为正。进度表示路径参数。幂律在 ln p、ln V 上插值。', 'One mole of ideal monatomic gas, R = 8.314 J/(mol·K). Quasi-static boundary work only. Heat in and work out are positive. Progress is a path parameter. Power law interpolates log p and log V.'],
    caption: ['实点从初态沿线前进，空心圈是终态。斜纹是已经积出的面积，膨胀为正，压缩为负。金虚线示交换顺序的路径。活塞高度按体积，冷热色相对初温。', 'The filled point moves along the path. The open ring marks the endpoint. Hatching gives work so far, positive for expansion and negative for compression. Gold dashes swap the stage order. Piston height tracks volume. Colors compare temperature with its initial value.'],
    math: [tex `W=\int p\,\mathrm dV,\quad 1\ \mathrm{kPa}\cdot\mathrm L=1\ \mathrm J`,
        tex `\Delta U=\tfrac32\Delta(pV),\quad Q=\Delta U+W`],
    forecast: { at: 'finish', direct: true, label: '气体对外做功', en: 'Work by gas', unit: 'J', scale: gasScale, read: (p, t) => gasAt(p, t).work, explain },
    source: 'OpenStax University Physics Vol. 2, sections 3.2 to 3.4, boundary work, the first law and thermodynamic processes.',
});
//# sourceMappingURL=fieldlab-gas.js.map