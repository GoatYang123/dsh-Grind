import { clamp, ctl, fmt, lab, stop, tex } from './lab-kit.js';
export const nodePhase = (t) => Math.floor(clamp(t / 1.5, 0, 4));
const phase = (t, zh) => (zh ? ['参考方向', '支路方程', '节点电压', '左回路', '右回路'] :
    ['References', 'Branches', 'Node voltage', 'Left loop', 'Right loop'])[nodePhase(t)];
// 以 kΩ 和 mA 表示。两个电源的正端分别通过 R1、R2 接到 X，R3 从 X 到地。
export function nodeResult(p, t) {
    const { e1 = 10, e2 = 3, r1 = 2, r2 = 3, r3 = 6 } = p;
    const sum = 1 / r1 + 1 / r2 + 1 / r3, drive = e1 / r1 + e2 / r2, raw = drive / sum;
    const near = (a, b) => Math.abs(a - b) <= 8 * Number.EPSILON * Math.max(a, b);
    const vx = near(raw, e1) ? e1 : near(raw, e2) ? e2 : raw;
    const drop1 = e1 - vx, drop2 = e2 - vx;
    const i1 = drop1 / r1, i2 = drop2 / r2, i3 = vx / r3;
    return { r1, r2, r3, e1, e2, drive, sum, vx, i1, i2, i3, drop1, drop2, phase: nodePhase(t) };
}
function note(p, t, zh) {
    const a = nodeResult(p, t);
    if (a.phase > 2) {
        const left = a.phase === 3, n = left ? 1 : 2, v = left ? a.drop1 : a.drop2;
        if (v === 0)
            return zh ? `R${n} 两端等电位，沿它走既不升压也不降压。` : `R${n} has equal terminal voltages. There is no rise or drop across it.`;
        return zh ? `从电源正端走向 X，经过 R${n} 时${v < 0 ? '升' : '降'}压 ${fmt(Math.abs(v), 4)} V。再经过 R3 返回地，电位回到零。` :
            `From the positive terminal toward X, the potential ${v < 0 ? 'rises' : 'falls'} by ${fmt(Math.abs(v), 4)} V across R${n}. R3 takes it back to ground.`;
    }
    if (a.i1 < 0 || a.i2 < 0)
        return zh ? `I${a.i1 < 0 ? 1 : 2} 算出负值，实际电流从 X 流向电源，和选定的参考箭头反向。` :
            `I${a.i1 < 0 ? 1 : 2} is negative. Current flows from X toward the source, opposite to the chosen reference.`;
    return zh ? '支路两端电位相等时电流为零。把带符号的电流相加，流入 X 的总量恰好等于流出的总量。' :
        'Equal terminal voltages give zero current. With signed currents, the total entering X equals the total leaving.';
}
export const nodewalk = lab({
    title: ['节点电压法与回路电压', 'Node voltage and Kirchhoff loops'],
    cue: /节点(?:电压法?|方程|分析法?)|结点(?:电压法?|方程)|基尔霍夫(?:电压|电流|定律|方程)|回路电压|列(?:写|出)?电路方程|KVL|KCL|nodal (?:analysis|equations?)|node.voltage|Kirchhoff.{0,10}(?:loop|voltage|current|law)/i,
    why: ['电流算出负值，电路方程就列错了吗？', 'Does a negative current mean a wrong equation?'],
    controls: [ctl('e1', '左电源 E₁', 'Left source E₁', 0, 12, 10, .25, 'V'), ctl('e2', '右电源 E₂', 'Right source E₂', 0, 12, 3, .25, 'V'),
        ...[2, 3, 6].map((v, i) => ctl('r' + (i + 1), '电阻 R' + (i + 1), 'Resistor R' + (i + 1), 1, 12, v, .5, 'kΩ'))],
    primary: 'e2', compare: ['e2', 9, 3], duration: 6,
    fields: [['vx', 'X 点电位', 'Voltage at X', 'V', 4], ['i1', '左端向 X 的 I₁', 'I₁ left to X', 'mA', 5],
        ['i2', '右端向 X 的 I₂', 'I₂ right to X', 'mA', 5], ['i3', '从 X 向地的 I₃', 'I₃ from X to ground', 'mA', 5],
        ['drop1', '左端到 X 的压降', 'Drop from left to X', 'V', 5], ['drop2', '右端到 X 的压降', 'Drop from right to X', 'V', 5],
        ['g', '总电导', 'Total conductance', 'mS', 6], ['drive', '两个源项之和', 'Sum of source terms', 'mA', 5]],
    inline: ['vx', 'i1', 'i2', 'i3'],
    data: (p, t) => { const a = nodeResult(p, t); return [a.vx, a.i1, a.i2, a.i3, a.drop1, a.drop2, a.sum, a.drive]; },
    marks: () => [stop('start', '参考方向', 'References', 0), stop('terms', '支路方程', 'Branches', 1.5),
        stop('solve', '节点电压', 'Node voltage', 3), stop('left', '左回路', 'Left loop', 4.5), stop('right', '右回路', 'Right loop', 6)],
    frame: (_, t, zh) => phase(t, zh),
    forecast: { direct: true, at: 'solve', label: 'X 点电位', en: 'Voltage at X', unit: 'V', digits: 4,
        scale: () => ({ min: 0, max: 12, step: .05, start: 0 }), read: p => nodeResult(p, 3).vx, explain: note },
    given: (p, zh) => (zh ? '两电源负端接地，正端分别经 R₁、R₂ 接到 X。R₃ 从 X 接地。求 X 对地电压。' :
        'Both negative terminals are grounded. The positive terminals feed X through R₁ and R₂ respectively. R₃ joins X to ground. Find VX. ') +
        `E₁ = ${p.e1} V, E₂ = ${p.e2} V. R₁–R₃ = ${p.r1}, ${p.r2}, ${p.r3} kΩ.`,
    hint: ['点 X 列节点方程，点左、右回路沿线验算。上下拖电源，找 I₂ 反向的位置。', 'Tap X for its equation or either loop to check its voltages. Drag a source vertically until I₂ reverses.'],
    caption: ['细箭头规定电流正方向，粗箭头显示实际流向。两条回路都从地出发，经电源正端走向 X。', 'Thin arrows set the positive directions. Thick arrows show actual flow. Follow either loop from ground through its source to X.'],
    assume: ['理想直流电源，线性电阻，底边整条导线为参考地。I₁、I₂ 流入 X 为正，I₃ 从 X 流出为正。', 'Ideal DC sources and linear resistors. The bottom wire is ground. I₁ and I₂ are positive toward X, I₃ away from X.'],
    math: [tex `I_1+I_2=I_3,\quad\frac{E_1-V_X}{R_1}+\frac{E_2-V_X}{R_2}=\frac{V_X}{R_3}`,
        tex `E_1-I_1R_1-V_X=0,\quad E_2-I_2R_2-V_X=0`],
    note, feedback: note, source: 'MIT 6.002 lectures 1–2, KCL, KVL and the node method',
});
//# sourceMappingURL=benchwork-nodewalk.js.map