import { ctl, fmt, lab, pick, stop, tex } from './lab-kit.js';
import { draws, exposure, replay, series, shots } from './lightlab-series.js';
export const pairNames = [['单发射体', 'Single emitter'], ['相干光', 'Coherent'], ['热光', 'Thermal']];
// 在 [0,u] 上平均 1−exp(−x)。窄窗按级数求值，尤其保住 τ=0 的非零余量。
function rise(u) {
    if (u < .001)
        return u * (.5 - u * (1 / 6 - u * (1 / 24 - u * (1 / 120 - u / 720))));
    return 1 + Math.expm1(-u) / u;
}
function averagedRise(delay, width, tau) {
    const d = Math.abs(delay), h = .5 * width;
    if (!width)
        return -Math.expm1(-d / tau);
    if (d >= h) {
        const left = (d - h) / tau;
        return -Math.expm1(-left) + Math.exp(-left) * rise(width / tau);
    }
    // 时间门跨过尖点。以左右两段各自的长度作权重。
    return ((h - d) / width) * rise((h - d) / tau) + ((h + d) / width) * rise((h + d) / tau);
}
export function correlation(mode, tau, signal, delay, width = 0) {
    if (mode === 1 || signal === 0)
        return 1;
    const fraction = (signal / 100) ** 2;
    const a = averagedRise(delay, width, tau);
    return mode === 0 ? 1 - fraction + fraction * a : 1 + fraction * (1 - a);
}
export function gateLaw(p) {
    const tau = p.tau, rho = p.signal, delay = p.delay, mode = p.mode, width = p.gate;
    const point = (d) => correlation(mode, tau, rho, d), ideal = (d) => correlation(mode, tau, 100, d);
    const average = correlation(mode, tau, rho, delay, width);
    return { tau, rho, delay, mode, width, point, ideal, average, left: delay - width / 2, right: delay + width / 2 };
}
// 每个采集块包含许多稀疏触发。固定总单路计数率，偶然符合基线每块、每 ns 为 1/8。
// 仅对选中窗近似抽独立 Poisson 计数。未把相邻窗假作同一串实测时间戳。
export function hbt(p, t) {
    const law = gateLaw(p), k = shots(t), random = draws(p.seed);
    const base = law.width / 8, mu = base * law.average;
    let counts = 0;
    for (let i = 0; i < k; i++) {
        const u = random();
        let mass = Math.exp(-mu), cdf = mass, n = 0;
        // 控件保证 0 ≤ μ ≤ 1。开区间采样器的分位点均小于 1。
        while (cdf <= u) {
            n++;
            mass *= mu / n;
            cdf += mass;
        }
        counts += n;
    }
    return { ...law, k, counts, expected: k * mu, baseline: k * base, observed: k && base ? counts / (k * base) : undefined };
}
function explain(p, _t, zh) {
    const a = gateLaw(p), value = fmt(a.point(a.delay), 5);
    if (!a.width)
        return zh ? '零宽度只取极限点值，窗内没有可统计的计数。' : 'At zero width only the point limit remains. No pairs can be counted.';
    if (a.mode === 1 || !a.rho)
        return zh ? '两路之间没有额外的强度关联，窗平均等于偶然符合基线。' : 'There is no excess correlation. The gate average equals the accidental baseline.';
    return zh ? `中心点值 ${value}。把蓝线在金窗内的面积除以窗宽，得到整窗的期望比。` :
        `The center reads ${value}. Integrate the blue curve across the gold gate and divide by its width.`;
}
function note(p, t, zh) {
    const a = hbt(p, t);
    if (a.observed === undefined)
        return explain(p, t, zh);
    const base = fmt(a.baseline, 4), obs = fmt(a.observed, 4), avg = fmt(a.average, 5);
    return zh ? `${a.k} 块采集到 ${a.counts} 对。除以偶然符合基线 ${base} 得 ${obs}，理论窗平均为 ${avg}。` :
        `${a.k} blocks yielded ${a.counts} pairs. Divide by the accidental baseline ${base} to get ${obs}. The gate predicts ${avg}.`;
}
export const lightpairs = lab({
    title: ['光子聚束与反聚束', 'Photon correlations'],
    cue: /光子.{0,6}(?:聚束|反聚束|反集束|反群聚|关联|符合)|(?:二阶|二级)(?:强度|光子|光场)?(?:相干(?:度|函数|性)|关联函数)|(?:热光|单光子|反聚束).{0,8}(?:关联|符合|聚束|零延时|g[²2(])|^反聚束$|(?:光子|光源|二阶|聚束|热光|相干光).{0,12}g(?:²|₂|2|\^?\(?2\)?)|g(?:²|₂|\^?\(2\))\s*[(（](?:τ|t|0)[)）]|\bHBT\b|hanbury[ -]brown[ –-](?:and[ -])?twiss|photon (?:anti[- ]?)?(?:bunching|correlations?|coincidences?)|(?:thermal light|photons?|optical).{0,12}(?:g\^?\(?2|bunching)|second.order (?:intensity )?(?:coherence|optical correlation)|intensity correlations? of light/i,
    why: ['零延时反聚束，为什么还能数到符合？', 'Why can an antibunched source still give coincidences?'],
    controls: [pick('mode', '光源', 'Source', pairNames), ctl('delay', '窗中心 τ', 'Gate center τ', -4, 4, 0, .1, 'ns'),
        ctl('gate', '时间窗宽度 Δ', 'Gate width Δ', 0, 4, 2, .05, 'ns'), ctl('tau', '关联衰减时间', 'Correlation decay time', .25, 4, 1, .05, 'ns'),
        ctl('signal', '各路信号占比 ρ', 'Signal fraction ρ', 0, 100, 100, 1, '%'), replay()],
    duration: series.duration, compare: ['mode', 0, 2],
    marks: (_, end) => [stop('start', '准备', 'Ready', 0), stop('first', '首块', 'Block 1', exposure(1)),
        stop('eight', '8 块', '8 blocks', exposure(8)), stop('many', '128 块', '128 blocks', exposure(128)), stop('end', '512 块', '512 blocks', end)],
    frame: (_, t, zh) => zh ? `采集 ${shots(t)} 块` : `Blocks · ${shots(t)}`,
    fields: [['average', '窗平均 g²', 'Gate mean g²', '', 4], ['point', '中心点值', 'Value at center', '', 6],
        ['zero', '混合后 g²(0)', 'Mixed g²(0)', '', 6], ['ideal', '纯光源 g²(0)', 'Source g²(0)', '', 6],
        ['counts', '模拟符合对数', 'Simulated pairs', '', 0], ['baseline', '偶然符合基线', 'Accidental baseline', '', 5],
        ['expected', '预期符合对数', 'Expected pairs', '', 6], ['observed', '模拟计数比', 'Observed ratio', '', 5],
        ['blocks', '采集块数', 'Blocks', '', 0]],
    inline: ['average', 'point', 'counts'],
    data: (p, t, zh) => {
        const a = hbt(p, t);
        const empty = !a.width ? (zh ? '零宽窗' : 'Zero width') : (zh ? '未采集' : 'Not sampled');
        return [a.average, a.point(a.delay), a.point(0), a.ideal(0), a.counts, a.baseline, a.expected, a.observed ?? empty, a.k];
    },
    given: (p, zh) => zh ? `HBT 双探测器，${pairNames[p.mode][0]}，衰减时间 ${p.tau} ns。信号占 ${p.signal}%，窗中心 ${p.delay} ns，宽 ${p.gate} ns。种子 ${p.seed}。` :
        `HBT, ${pairNames[p.mode][1]}. Decay time ${p.tau} ns. Each arm has ${p.signal}% signal. Gate centered at ${p.delay} ns, width ${p.gate} ns. Seed ${p.seed}.`,
    hint: ['拖下方三角改变延时，拖上方的金色把手改变窗宽。把窄窗移过零延时，比较三种光源。', 'Drag the lower triangle to set delay and the upper gold handle to change width. Move a narrow gate across zero for all three sources.'],
    note, feedback: note,
    assume: ['稳态 HBT。单个非相干泵浦二能级发射体或单偏振洛伦兹谱热光。τc 为强度关联相对基线的衰减时间。各路混入相同比例的独立泊松背景。矩形时间窗，无额外抖动。固定单路总计数率，每块每 ns 的偶然符合期望 1/8。稀疏符合近似独立泊松计数。', 'Stationary HBT. One incoherently pumped two-level emitter or polarized chaotic light with a Lorentzian spectrum. τc describes intensity correlation decay. Equal independent Poisson backgrounds, rectangular bins, no timing jitter. Fixed total singles rates give 1/8 accidental pair per ns per block. Sparse pair counts are approximated as independent Poisson draws.'],
    caption: ['虚线是纯光源，蓝线含背景，金线是矩形窗平均。归一化符合可大于 1。计数只模拟所选时间窗。', 'Dashes show the pure source. Blue includes background. Gold averages over a rectangular bin. This ratio may exceed one. Counts simulate only the selected bin.'],
    math: [tex `g^{(2)}(\tau)=1+a\rho^2 e^{-|\tau|/\tau_c},\quad a=-1,0,+1`,
        tex `\bar g^{(2)}=\frac{1}{\Delta}\int_{\tau-\Delta/2}^{\tau+\Delta/2}g^{(2)}(u)\,du`,
        tex `\bar g^{(2)}(0)=1+a\rho^2\frac{1-e^{-z}}{z},\quad z=\frac{\Delta}{2\tau_c}>0`],
    forecast: { at: 'many', direct: true, label: '窗平均二阶关联', en: 'Gate-averaged g²', unit: '', digits: 4,
        scale: () => ({ min: 0, max: 2, start: 1, step: .02 }), read: p => gateLaw(p).average, explain },
    source: 'M. Chekhova, MPI, Lecture 5.3, p. 6 (Siegert relation) · O. Mollet et al., arXiv:1205.2072v2, p. 5, single-emitter limit.',
});
//# sourceMappingURL=lightlab-pairs.js.map