import { ctl, fmt, lab, tex } from './lab-kit.js';
import { draws, percent, replay, series, shots } from './lightlab-series.js';
import { choose } from './lightlab-thermal.js';
export const maxSites = 12;
// θ=kBT/Δ。基态能量 0，上能级 Δ，两个能级均不简并。零温用正温极限。
export function perSite(temp) {
    if (temp === 0)
        return { q: 0, p: 0, c: 0 };
    const x = 1 / temp, q = Math.exp(-x), p = q / (1 + q);
    const c = x < 700 ? x * x * p * (1 - p) : Number.isFinite(x) ? Math.exp(2 * Math.log(x) - x - 2 * Math.log1p(q)) : 0;
    return { q, p, c };
}
// 热容极值满足 x tanh(x/2)=2，无需把图的取样峰当作精确峰值。
function peakTemperature() {
    let lo = 2, hi = 3;
    for (let k = 0; k < 52; k++) {
        const x = (lo + hi) / 2;
        if (x * Math.tanh(x / 2) < 2)
            lo = x;
        else
            hi = x;
    }
    return 2 / (lo + hi);
}
export const peakTemp = peakTemperature();
export function canonical(p) {
    const n = p.sites, temp = p.temp, bin = p.bin, { q, p: prob, c } = perSite(temp);
    const z = (1 + q) ** n, variance = n * prob * (1 - prob), mean = n * prob, ways = choose(n, bin);
    const one = ways ? q ** bin / z : undefined;
    const probs = Array.from({ length: maxSites + 1 }, (_, k) => choose(n, k) * q ** k / z);
    return { n, temp, bin, c, z, variance, mean, ways, one, probs, prob, chance: probs[bin] };
}
export function fluctuations(p, t) {
    const a = canonical(p), random = draws(p.seed), k = shots(t);
    const tally = a.probs.map(() => 0), up = [];
    let sum = 0, squares = 0, last;
    for (let j = 0; j < k; j++) {
        let total = 0;
        for (let i = 0; i < a.n; i++) {
            up[i] = random() < a.prob;
            if (up[i])
                total++;
        }
        last = total;
        tally[total] = tally[total] + 1;
        sum += total;
        squares += total * total;
    }
    return { ...a, k, tally, up, last, rate: k ? tally[a.bin] / k : undefined,
        sampleMean: k ? sum / k : undefined, sampleVar: k ? (squares * k - sum * sum) / (k * k) : undefined };
}
function explain(p, _t, zh) {
    const a = canonical(p);
    if (!a.temp)
        return zh ? '从正温趋近零温时，所有单元都回到基态。热容趋向零。' :
            'In the positive-temperature limit at zero, all sites settle into the ground state. Heat capacity vanishes.';
    return zh ? `激发数方差为 ${fmt(a.variance, 5)}。先除以 ${a.n} 个单元，再除以 θ²，得到每个单元的热容，以 kB 为单位。` :
        `The excitation count has variance ${fmt(a.variance, 5)}. Divide by ${a.n} sites and by θ² to obtain heat capacity per site in units of kB.`;
}
function note(p, t, zh) {
    const a = fluctuations(p, t);
    if (!a.ways)
        return zh ? `只有 ${a.n} 个单元，K 不可能取 ${a.bin}。点选左边可达到的列。` :
            `With ${a.n} sites, K cannot equal ${a.bin}. Select a reachable column to the left.`;
    if (!a.k || !a.temp)
        return explain(p, t, zh);
    return zh ? `本次 K = ${a.last}。恰有 ${a.bin} 个激发的排法有 ${a.ways} 种，总概率 ${percent(a.chance)}，已测频率 ${percent(a.rate)}。` :
        `This shot gave K = ${a.last}. There are ${a.ways} patterns with K = ${a.bin}. Total probability ${percent(a.chance)}, observed frequency ${percent(a.rate)}.`;
}
export const lightheat = lab({
    title: ['能量涨落与热容', 'Energy fluctuations'],
    cue: /能量(?:的)?(?:涨落|起伏|方差)|(?:二|两)能级.{0,12}(?:热容|比热|能量涨落|热力学)|(?:热容|比热).{0,8}(?:涨落|二能级|两能级)|肖特基(?:异常|热容|比热|峰)|Schottky (?:anomaly|peak|heat capacity)|energy fluctuations?|heat capacity.{0,12}(?:two.level|fluctuations?)|two.level.{0,12}(?:heat capacity|specific heat)/i,
    why: ['升温让能量涨落变大，热容也会一直变大吗？', 'Do larger fluctuations mean higher heat capacity?'],
    controls: [{ ...ctl('temp', '约化温度 θ = kBT/Δ', 'Temperature θ = kBT/Δ', 0, 3, .5, .05), notch: peakTemp },
        ctl('sites', '可区分单元数 N', 'Distinct sites N', 1, maxSites, 12, 1, '', true),
        ctl('bin', '选中激发数 K', 'Selected excitation count K', 0, maxSites, 2, 1, '', true), replay()],
    ...series, compare: ['temp', .5, 2],
    fields: [['capacity', '每单元热容 C/(N kB)', 'Capacity C/(N kB)', '', 5], ['variance', '能量方差 / Δ²', 'Energy variance / Δ²', '', 6],
        ['energy', '平均能量 / Δ', 'Mean energy / Δ', '', 6], ['total', '总热容 C/kB', 'Total C/kB', '', 6],
        ['single', '一个单元的激发概率', 'One-site excitation', '%', 5], ['z', '体系配分函数', 'System partition function', '', 6],
        ['ways', '该 K 的排法数', 'Patterns for selected K', '', 0], ['one', '一种排法的概率', 'One configuration', '%', 6],
        ['chance', '所选 K 的概率', 'Selected K probability', '%', 6], ['last', '本次激发数', 'Last K', '', 0],
        ['rate', '所选 K 的频率', 'Observed frequency', '%', 4], ['shots', '独立样本数', 'Independent samples', '', 0],
        ['average', '实测平均能量 / Δ', 'Sample mean / Δ', '', 6], ['spread', '实测能量方差 / Δ²', 'Sample variance / Δ²', '', 6]],
    inline: ['capacity', 'variance', 'chance', 'last'],
    data: (p, t, zh) => {
        const a = fluctuations(p, t), empty = zh ? '未测' : 'No shots';
        return [a.c, a.variance, a.mean, a.n * a.c, 100 * a.prob, a.z, a.ways, a.one === undefined ? (zh ? '无该排法' : 'No such pattern') : 100 * a.one,
            100 * a.chance, a.last ?? empty, a.rate === undefined ? empty : 100 * a.rate, a.k, a.sampleMean ?? empty, a.sampleVar ?? empty];
    },
    given: (p, zh) => zh ? `${p.sites} 个独立、可区分的二能级单元，能级 0 和 Δ，θ = kBT/Δ = ${fmt(p.temp, 6)}。K 为激发总数，选中 K = ${p.bin}。种子 ${p.seed}。` :
        `${p.sites} independent, distinct sites with levels 0 and Δ. θ = kBT/Δ = ${fmt(p.temp, 6)}. K counts excitations. Select K = ${p.bin}. Seed ${p.seed}.`,
    hint: ['拖热容曲线上的金点，比较高温和低温。点激发数 K，再看这种总能量有多少排法。', 'Slide the gold point along the heat-capacity curve. Compare low and high temperature. Select K to count the patterns with that total energy.'],
    note, feedback: note,
    assume: ['固定能隙和体积，与热浴达到正则平衡。每个单元两个非简并能级。θ=0 表示正温极限。按独立平衡样本重抽所有单元，实测方差按样本个数作分母。', 'Fixed gap and volume, canonical equilibrium with a bath, two nondegenerate levels per site. θ=0 denotes the positive-temperature limit. Resample all sites independently. Sample variance divides by the number of samples.'],
    caption: ['每列代表一个单元。上下两档表示 Δ 和 0。K 图中蓝线为理论，金柱为样本频率。热容曲线由能量方差计算。', 'One site per column with levels Δ and 0. For K, blue shows theory and gold shows sample frequencies. Energy variance determines the heat-capacity curve.'],
    math: [tex `\theta=\frac{k_B T}{\Delta},\quad q=e^{-1/\theta},\quad p=\frac{q}{1+q},\quad Z=(1+q)^N`,
        tex `E=K\Delta,\qquad P(K=k)=\binom{N}{k}\frac{q^k}{Z}`,
        tex `\frac{C}{N k_B}=\frac{\mathrm{Var}(E)}{N k_B^2 T^2}=\frac{p(1-p)}{\theta^2}\quad(T>0)`],
    forecast: { at: 'eight', direct: true, label: '每单元热容 C/(N kB)', en: 'Capacity C/(N kB)', unit: '', digits: 5,
        scale: () => ({ min: 0, max: .5, start: .25, step: .005 }), read: p => perSite(p.temp).c, explain },
    source: 'UCSD Physics 140A, Fall 2024, sec. 4.9.5, eqs. 4.265–4.269 · Ole Miss Physics 727 (2025), L09, canonical energy fluctuations.',
});
//# sourceMappingURL=lightlab-heat.js.map