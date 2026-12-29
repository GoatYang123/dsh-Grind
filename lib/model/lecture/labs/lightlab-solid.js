import { ctl, lab, stop, tex } from './lab-kit.js';
import { draws, percent, replay, series, shots } from './lightlab-series.js';
import { choose } from './lightlab-thermal.js';
export const maxSolid = 8, maxQuanta = 12;
// 每列是一个可区分的振子。量子不可区分，允许单个振子带走全部能量。
export const multiplicity = (n, q) => q < 0 ? 0 : choose(q + n - 1, q);
export function allocations(p) {
    const a = p.na, b = p.nb, Q = p.quanta, bin = p.bin, total = multiplicity(a + b, Q);
    const weights = Array.from({ length: Q + 1 }, (_, q) => multiplicity(a, q) * multiplicity(b, Q - q));
    const max = Math.max(...weights), modes = weights.flatMap((v, i) => v === max ? [i] : []);
    const weight = weights[bin] ?? 0;
    return { a, b, Q, bin, total, weights, modes, weight, mean: Q * a / (a + b), chance: weight / total,
        wa: weight ? multiplicity(a, bin) : 0, wb: weight ? multiplicity(b, Q - bin) : 0 };
}
// 在星与隔板的排法中按振子的占据数逐位解码。末位拿走全部剩余量。
export function occupation(n, q, rank) {
    const values = [];
    for (let left = n - 1; left > 0; left--) {
        let value = 0;
        while (value < q) {
            const block = multiplicity(left, q - value);
            if (rank < block)
                break;
            rank -= block;
            value++;
        }
        values.push(value);
        q -= value;
    }
    return [...values, q];
}
export function splitRank(law, rank) {
    let qa = 0;
    while (qa < law.Q && rank >= law.weights[qa]) {
        rank -= law.weights[qa];
        qa++;
    }
    return { qa, rank };
}
export function microstate(law, qa, rank) {
    const qb = law.Q - qa, ways = multiplicity(law.b, qb);
    return { A: occupation(law.a, qa, Math.floor(rank / ways)), B: occupation(law.b, qb, rank % ways) };
}
// 32 位均匀数按等宽桶拒绝尾段，不把不能整除的格点偏给某种排法。
function rankFrom(random, total) {
    const range = 2 ** 32, width = Math.floor(range / total);
    let k;
    do {
        k = Math.floor(random() * range / width);
    } while (k >= total);
    return k;
}
export function solid(p, t) {
    const law = allocations(p), k = shots(t), random = draws(p.seed);
    const tally = law.weights.map(() => 0);
    let drawn, sum = 0;
    for (let j = 0; j < k; j++) {
        drawn = splitRank(law, rankFrom(random, law.total));
        const i = drawn.qa;
        tally[i] = tally[i] + 1;
        sum += i;
    }
    // 选定示例按轮次摆放，更改 qA 一格只移一枚。示例不算入统计。
    const preview = (n, q) => Array.from({ length: n }, (_, i) => Math.floor((q + n - 1 - i) / n));
    const displayed = drawn ? microstate(law, drawn.qa, drawn.rank) : law.weight ?
        { A: preview(law.a, law.bin), B: preview(law.b, law.Q - law.bin) } : undefined;
    const hit = tally[law.bin] ?? 0;
    return { ...law, k, tally, hit, displayed, last: drawn?.qa, average: k ? sum / k : undefined, rate: k ? hit / k : undefined };
}
export function modeText(law, zh) {
    return law.Q && law.modes.length === law.weights.length ? (zh ? '全部并列' : 'All tied') : law.modes.join(', ');
}
function explain(p, _t, zh) {
    const a = allocations(p);
    if (!a.weight)
        return zh ? `总共只有 ${a.Q} 份能量，A 不可能拿到 ${a.bin} 份。` :
            `With only ${a.Q} quanta in total, A cannot hold ${a.bin}.`;
    return zh ? `A 有 ${a.wa} 种排法，B 有 ${a.wb} 种。相乘得 ${a.weight}，再除以总排法数 ${a.total}。` :
        `A allows ${a.wa} patterns and B allows ${a.wb}. Multiply to get ${a.weight}, then divide by ${a.total} total patterns.`;
}
function note(p, t, zh) {
    const a = solid(p, t);
    if (!a.k || !a.weight)
        return explain(p, t, zh);
    return zh ? `这次 A 得 ${a.last} 份，B 得 ${a.Q - a.last} 份。所选 qA = ${a.bin} 出现了 ${a.hit}/${a.k}，理论概率 ${percent(a.chance)}。` :
        `This draw gives A ${a.last} and B ${a.Q - a.last}. Selected qA = ${a.bin} occurred ${a.hit}/${a.k} times. Theory predicts ${percent(a.chance)}.`;
}
export const lightsolid = lab({
    title: ['两块固体分能量', 'Coupled Einstein solids'],
    cue: /爱因斯坦(?:固体|晶体|固体模型)|(?:两块|两个)固体.{0,10}(?:能量|多重度|微观态)|(?:微正则|孤立体系).{0,10}(?:振子|多重度|能量分配)|(?:简谐)?振子.{0,10}(?:量子分配|能量分配|微观态数)|Einstein solids?|coupled solids?.{0,12}(?:energy|multiplicit)|microcanonical.{0,12}(?:oscillators?|multiplicit)/i,
    why: ['平均分到两份，最常见的也是两份吗？', 'Must the mean energy share be the most likely?'],
    controls: [ctl('bin', '选定分给 A 的量子数', 'Selected quanta for A', 0, maxQuanta, 2, 1, '', true),
        ctl('na', 'A 的振子数', 'Oscillators in A', 1, maxSolid, 2, 1, '', true),
        ctl('nb', 'B 的振子数', 'Oscillators in B', 1, maxSolid, 4, 1, '', true),
        ctl('quanta', '总量子数 Q', 'Total quanta Q', 0, maxQuanta, 6, 1, '', true), replay()],
    ...series, compare: ['nb', 4, 2],
    marks: (_, end) => [stop('start', '选定示例', 'Selected split', 0), ...series.marks().slice(1, -1), stop('end', '512 次', '512 draws', end)],
    frame: (_, t, zh) => !shots(t) ? zh ? '选定示例' : 'Selected split' : zh ? `第 ${shots(t)} 次抽样` : `Draw ${shots(t)}`,
    fields: [['prob', '选定分配的概率', 'Selected probability', '%', 3], ['wa', '所选 ΩA', 'Selected ΩA', '', 0],
        ['wb', '所选 ΩB', 'Selected ΩB', '', 0], ['ways', '所选排法乘积', 'Selected multiplicity', '', 0],
        ['total', '总微观态数', 'All microstates', '', 0], ['entropy', '所选熵 S/kB', 'Selected S/kB', '', 6],
        ['mean', 'qA 理论均值', 'Mean qA', '', 6], ['mode', '最可能的 qA', 'Most likely qA'],
        ['last', '本次 qA', 'Last qA', '', 0], ['rate', '所选频率', 'Observed frequency', '%', 5],
        ['average', 'qA 样本均值', 'Sample mean qA', '', 6], ['shots', '独立抽样数', 'Independent draws', '', 0]],
    inline: ['prob', 'ways', 'last', 'rate', 'mode'],
    data: (p, t, zh) => {
        const a = solid(p, t), empty = zh ? '未抽样' : 'No draws', none = zh ? '不可达' : 'Unreachable';
        return [100 * a.chance, a.weight ? a.wa : none, a.weight ? a.wb : none, a.weight, a.total, a.weight ? Math.log(a.weight) : none,
            a.mean, modeText(a, zh), a.last ?? empty, a.rate === undefined ? empty : 100 * a.rate, a.average ?? empty, a.k];
    },
    given: (p, zh) => zh ? `A、B 各有 ${p.na}、${p.nb} 个可区分振子，共享 ${p.quanta} 个等能量子。微观态等可能，选 qA = ${p.bin}。种子 ${p.seed}。` :
        `A and B have ${p.na} and ${p.nb} distinct oscillators sharing ${p.quanta} equal quanta. Equiprobable microstates. Select qA = ${p.bin}. Seed ${p.seed}.`,
    hint: ['点柱下的量子数或两块固体之间的箭头，回到所选示例。再逐次重新抽取整个体系的一个微观态。', 'Choose a column or use the arrows between solids to see an example. Then draw fresh microstates of the joint system.'],
    note, feedback: note,
    assume: ['两块弱耦合的爱因斯坦固体组成孤立系统，所有振子频率相同，略去零点能。每种占据数向量等可能。独立抽取平衡微观态，不模拟传热速率。选定示例不计入抽样。', 'Two weakly coupled Einstein solids form an isolated system. Equal frequencies, zero-point energy omitted. Every occupation vector is equally likely. Independent equilibrium draws do not model heat-flow kinetics. Selected examples never enter the sample.'],
    caption: ['每根杆是一个振子，每粒珠是一份能量。上方区分选定示例与整体系抽样。下方蓝线给出理论概率，金柱记录抽样频率。', 'One post per oscillator and one bead per quantum. The top shows either a selected example or one draw from the full system. Blue marks theory and gold shows frequencies.'],
    math: [tex `q_A+q_B=Q,\quad \Omega(N,q)=\binom{N+q-1}{q}`,
        tex `P(q_A)=\frac{\Omega(N_A,q_A)\Omega(N_B,Q-q_A)}{\Omega(N_A+N_B,Q)}`,
        tex `\langle q_A\rangle=\frac{Q N_A}{N_A+N_B},\quad S(q_A)=k_B\ln(\Omega_A\Omega_B)`],
    forecast: { at: 'first', direct: true, label: '选中分配的概率', en: 'Selected split probability', unit: '%', digits: 3,
        scale: () => ({ min: 0, max: 100, start: 50, step: 1 }), read: p => allocations(p).chance * 100, explain },
    source: 'Duke Physics 363, 15 Feb 2011, p. 8, coupled Einstein solids · UNM PHYS 301, Spring 2026, PC1, Q2, oscillator multiplicity.',
});
//# sourceMappingURL=lightlab-solid.js.map