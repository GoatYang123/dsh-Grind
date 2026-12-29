import { ctl, lab, pick, tex } from './lab-kit.js';
import { draws, percent, replay, series, shots } from './lightlab-series.js';
// 单个模式，按脉冲重新制备。只有显示把尾部并在一列，抽样和矩从不折叠。
export const countNames = [['相干态', 'Coherent'], ['数态', 'Fock'], ['单模热光', 'Thermal'], ['压缩真空', 'Squeezed vacuum']];
export const tail = 10;
export const binName = (bin) => bin === tail ? 'n ≥ ' + tail : 'n = ' + bin;
export const fractionalFock = (p) => p.state === 1 && !Number.isInteger(p.mean);
const fockIssue = (zh) => zh ? '数态的光子数必须是整数。请选择整数，或保留均值改用其他光场。' :
    'A Fock state needs an integer photon number. Choose an integer or keep this mean and switch the field.';
export function numberLaw(state, mean) {
    const q = mean / (mean + 1);
    const variance = [mean, 0, mean * (mean + 1), 2 * mean * (mean + 1)][state];
    const fano = mean ? variance / mean : undefined;
    const g2 = mean ? [1, 1 - 1 / mean, 2, 3 + 1 / mean][state] : undefined;
    const masses = [];
    if (!mean || state === 1) {
        for (let n = 0; n <= mean; n++)
            masses.push(Number(n === mean));
    }
    else {
        // 从 P(0) 向上递推，压缩真空每次跨 2 个光子数。
        // 连尾列也保留相对精度。弱相干脉冲的 P(n≥10) 可能远小于 1 附近的浮点间距。
        let mass = state === 0 ? Math.exp(-mean) : state === 2 ? 1 / (1 + mean) : 1 / Math.sqrt(1 + mean);
        for (let n = 0; n <= tail || mass > Math.min(1e-18, masses[tail] * 1e-17); n += state === 3 ? 2 : 1) {
            masses.push(mass);
            if (state === 3)
                masses.push(0);
            mass *= state === 0 ? mean / (n + 1) : state === 2 ? q : q * (n + 1) / (n + 2);
        }
    }
    const probs = Array.from({ length: tail }, (_, n) => masses[n] ?? 0);
    probs.push(masses.slice(tail).reduce((s, v) => s + v, 0));
    // 只对取样用累积量，不将极小的尾概率与 1 相减作为单个光子数的质量。
    const cdf = [];
    for (const w of masses)
        cdf.push((cdf.at(-1) ?? 0) + w);
    function draw(u) {
        let lo = 0, hi = cdf.length - 1;
        while (lo < hi) {
            const i = (lo + hi) >> 1;
            if (u < cdf[i])
                hi = i;
            else
                lo = i + 1;
        }
        return lo;
    }
    return { mean, variance, fano, g2, probs, masses, draw };
}
export function photonCount(p, t) {
    const law = numberLaw(p.state, p.mean), random = draws(p.seed), k = shots(t), bin = p.bin;
    const tally = law.probs.map(() => 0), record = [];
    let sum = 0;
    for (let i = 0; i < k; i++) {
        const n = law.draw(random());
        const b = Math.min(n, tail);
        tally[b] = tally[b] + 1;
        sum += n;
        record.push(n);
    }
    return { ...law, k, bin, tally, record, last: record.at(-1), chance: law.probs[bin], hits: tally[bin],
        rate: k ? tally[bin] / k : undefined, average: k ? sum / k : undefined };
}
function explain(p, _t, zh) {
    if (!p.mean)
        return zh ? '均值为零，只有真空。' : 'Zero mean leaves only vacuum.';
    const state = p.state, mean = p.mean, n = p.bin;
    if (state === 1)
        return zh ? `数态每次恰好测到 ${mean} 个光子。` : `This Fock state always yields ${mean} photons.`;
    if (n === tail)
        return zh ? '从 1 中减去 0 到 9 各列的概率，就得到右端的总概率。' :
            'Subtract the probabilities for zero through nine from one to get the tail.';
    if (!state)
        return zh ? `相干态服从泊松分布，把 μ = ${mean} 和 n = ${n} 代入即可。一次测量只会落在一列。` :
            `Use the Poisson law with μ = ${mean} and n = ${n}. One shot can fill only one column.`;
    if (state === 2)
        return zh ? `单模热光从 P(0) = 1/${mean + 1} 开始，每往右一列就乘 ${mean}/${mean + 1}。` :
            `Thermal probabilities start at 1/${mean + 1} and shrink by a factor of ${mean}/${mean + 1} per step.`;
    return zh ? '理想压缩真空的光子成对出现，奇数列必为空。' : 'Ideal squeezed vacuum creates pairs, so odd columns stay empty.';
}
function observed(p, t, zh) {
    if (fractionalFock(p))
        return fockIssue(zh);
    const a = photonCount(p, t);
    if (!a.k)
        return `P(${binName(a.bin)}) = ${percent(a.chance)}. ` + explain(p, t, zh);
    const rate = percent(a.rate), prob = percent(a.chance);
    return zh ? `第 ${a.k} 次测到 ${a.last} 个光子。${binName(a.bin)} 共 ${a.hits} 次，频率 ${rate}，理论概率 ${prob}。` :
        `Shot ${a.k} gave ${a.last} photons. ${binName(a.bin)} occurred ${a.hits} times (${rate}). Theory predicts ${prob}.`;
}
export const lightcount = lab({
    title: ['光子数统计', 'Photon counting'],
    cue: /光子(?:数(?:统计|态|分布|涨落)|计数)|(?:相干态|数态|福克态|压缩真空|单模热光).{0,12}(?:光子|计数|泊松|分布|方差|概率|统计)|^相干态$|^压缩真空$|^福克态$|^(?:fock state|coherent state|squeezed vacuum)$|弱相干(?:态|脉冲|光)|weak coherent pulses?|photon[- ](?:number|count(?:ing|s)?|statistics)|(?:fock state|squeezed vacuum|thermal light|coherent state).{0,16}(?:counts?|statistics|poisson|variance|probabilit)/i,
    why: ['平均每次两个光子，每次都能数到两个吗？', 'Does a mean of two photons guarantee two per pulse?'],
    controls: [pick('state', '光场', 'Field state', countNames), ctl('mean', '平均光子数 μ', 'Mean photon number μ', 0, 6, 2, .1),
        ctl('bin', '选中光子数 n（10 表示 ≥10）', 'Selected n (10 means ≥10)', 0, tail, 2, 1, '', true), replay()],
    ...series, compare: p => ({ ...p, state: p.state === 0 ? (Number.isInteger(p.mean) ? 1 : 2) : 0 }),
    constraints: (p, zh) => fractionalFock(p) ? [fockIssue(zh)] : [],
    fields: [['chance', '所选理论概率', 'Selected probability', '%', 2], ['rate', '所选实测频率', 'Observed frequency', '%', 4],
        ['last', '本次光子数', 'Last photon count', '', 0], ['shots', '已测次数', 'Shots', '', 0], ['hits', '命中次数', 'Bin count', '', 0],
        ['average', '样本均值', 'Sample mean', '', 5], ['mean', '理论均值', 'Theory mean'], ['variance', '理论方差', 'Theory variance'],
        ['fano', '法诺因子', 'Fano factor'], ['gzero', '二阶关联 g²(0)', 'Correlation g²(0)', '', 5]],
    inline: ['chance', 'rate'],
    data: (p, t, zh) => {
        const a = photonCount(p, t), absent = zh ? '未测' : 'No shots', none = zh ? '未定义' : 'Undefined';
        return [a.chance * 100, a.rate === undefined ? absent : a.rate * 100, a.last ?? absent, a.k, a.hits,
            a.average ?? absent, a.mean, a.variance, a.fano ?? none, a.g2 === Infinity ? '>1.79e308' : a.g2 ?? none];
    },
    given: (p, zh) => zh ? `每次独立制备单模${countNames[p.state][0]}，均值 μ = ${p.mean}。理想探测器分辨光子个数。选 ${binName(p.bin)}，种子 ${p.seed}。` :
        `Prepare one mode afresh each pulse. ${countNames[p.state][1]}, μ = ${p.mean}. Ideal number resolution. Select ${binName(p.bin)}. Seed ${p.seed}.`,
    note: observed, feedback: observed,
    hint: ['点横轴上的光子数，按「再测一次」。换光场时保留均值，再看哪几列完全空了。', 'Select a photon number and take one more shot. Switch the field at fixed mean. Which columns stay empty?'],
    assume: ['单模独立制备，探测效率 100%，无暗计数。只有数态要求 μ 为整数。压缩真空无位移。尾列只合并显示。均值为零时法诺因子和归一化关联无定义。种子固定时重放同一串抽样。', 'One fresh mode per shot. Unit efficiency, no dark counts or displacement of squeezed vacuum. Only Fock states require an integer mean. The tail is grouped only for display. Fano factor and normalized correlation are undefined in vacuum. A seed replays the same draws.'],
    caption: ['蓝横线是理论概率，金柱是迄今的频率。探测器纸带从左到右记下最近几次，0 表示测到真空。', 'Blue rules mark theory. Gold bars show observed frequencies. The strip runs from older to newer shots. A zero is a vacuum result.'],
    math: [tex `P_{\rm coh}(n)=e^{-\mu}\frac{\mu^n}{n!},\quad P_{\rm Fock}(n)=\delta_{n,\mu}`,
        tex `q=\frac{\mu}{1+\mu},\quad P_{\rm th}(n)=(1-q)q^n`,
        tex `P_{\rm sq}(2j)=\frac{\binom{2j}{j}(q/4)^j}{\sqrt{1+\mu}},\quad P_{\rm sq}(2j+1)=0`,
        tex `F=\frac{\operatorname{Var}(n)}{\mu},\quad g^{(2)}(0)=1+\frac{F-1}{\mu}\quad(\mu>0)`],
    forecast: { at: 'first', direct: true, digits: 2, label: '选中列的理论概率', en: 'Theory for the selected bin', unit: '%',
        scale: () => ({ min: 0, max: 100, start: 50, step: 1 }), read: p => 100 * numberLaw(p.state, p.mean).probs[p.bin], explain },
    source: 'Harvard Physics 285b, ch. 9, eqs. 9.4–9.7 · MIT 6.453 (2016), lecture 6 · W&M Physics 690, Squeezed vacuum – photon statistics, slide 6.',
});
//# sourceMappingURL=lightlab-count.js.map