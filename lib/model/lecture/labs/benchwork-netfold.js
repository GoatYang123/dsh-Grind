import { clamp, ctl, fmt, lab, pick, stop, tex } from './lab-kit.js';
// M 经开关接到 B。闭合时 R4 两端同电位。各帧只是同一端口关系的不同画法。
export function fold(p, t) {
    const { r1 = 2, r2 = 6, r3 = 3, r4 = 3, volts = 10 } = p, short = !!p.link;
    const leg = r3 + (short ? 0 : r4), parallel = r2 * leg / (r2 + leg), resistance = r1 + parallel;
    const total = volts / resistance, vx = parallel * total, i2 = vx / r2, i3 = vx / leg, i4 = short ? 0 : i3;
    return { r1, r2, r3, r4, short, volts, leg, parallel, resistance, total, vx, vm: i4 * r4, i2, i3, i4, phase: Math.floor(clamp(t / 2, 0, 3)) };
}
const rs = (i, n) => ctl('r' + i, '电阻 R' + i, 'Resistor R' + i, 1, 12, n, .5, 'Ω');
export const foldName = (t, zh) => (zh ? ['辨认节点', '下支路', '两路并联', '端口等效'] :
    ['Nodes', 'Lower path', 'Parallel paths', 'Equivalent'])[Math.floor(clamp(t / 2, 0, 3))];
function note(p, t, zh) {
    const a = fold(p, t);
    if (a.short)
        return zh ? `M 与 B 由导线连通，R₄ 两端电压为零。下支路只剩 R₃ 起作用，电源电流为 ${fmt(a.total, 4)} A。` :
            `M is wired to B. There is no drop across R₄, so the lower path contributes only R₃. Source current is ${fmt(a.total, 4)} A.`;
    return zh ? `M 处没有分流。先把 R₃、R₄ 串联成 ${fmt(a.leg)} Ω，再和 R₂ 并联，最后加 R₁。` :
        `No current branches off at M. Combine R₃ and R₄ into ${fmt(a.leg)} Ω, put that in parallel with R₂, then add R₁.`;
}
export const netfold = lab({
    title: ['混联电路的等效电阻', 'Equivalent resistance in a mixed network'],
    cue: /电阻.{0,5}(?:被|让)?导线短(?:路|接)|混联电路|等效电阻|电阻(?:网络|等效|化简)|(?:串并联|电路).{0,10}化简|电阻.{0,8}(?:被短接|被短路)|equivalent resistance|resistor network|series.parallel reduction|bypass(?:ed)? resistor/i,
    why: ['画在一起的两只电阻，一定能直接相加吗？', 'Which resistors can we combine first?'],
    controls: [rs(1, 2), rs(2, 6), rs(3, 3), rs(4, 3), pick('link', '跨接开关 S', 'Bypass S', [['断开', 'Open'], ['闭合', 'Closed']], 0),
        ctl('volts', '电源 U', 'Source U', 1, 18, 10, .5, 'V')],
    primary: 'link', compare: ['link', 1, 0], duration: 6,
    fields: [['req', '端口电阻', 'Equivalent resistance', 'Ω', 4], ['total', '电源电流', 'Source current', 'A', 5],
        ['leg', '下支路电阻', 'Lower path', 'Ω', 4], ['parallel', 'X 到 B 的电阻', 'X to B', 'Ω', 5],
        ['vx', 'X 点电位', 'Voltage at X', 'V', 5], ['vm', 'M 点电位', 'Voltage at M', 'V', 5],
        ['i2', '上支路 I₂', 'Upper path I₂', 'A', 5], ['i3', '下支路 I₃', 'Lower path I₃', 'A', 5],
        ['i4', '通过 R₄', 'Through R₄', 'A', 5], ['step', '当前变换', 'Current step']],
    inline: ['total', 'req'],
    data: (p, t, zh) => { const a = fold(p, t); return [a.resistance, a.total, a.leg, a.parallel, a.vx, a.vm, a.i2, a.i3, a.i4, foldName(t, zh)]; },
    marks: () => [stop('start', '辨认节点', 'Nodes', 0), stop('leg', '下支路', 'Lower path', 2),
        stop('parallel', '两路并联', 'Parallel paths', 4), stop('end', '端口等效', 'Equivalent', 6)],
    frame: (_, t, zh) => foldName(t, zh),
    forecast: { direct: true, at: 'end', label: 'A、B 间等效电阻', en: 'Resistance across A and B', unit: 'Ω', digits: 4,
        scale: () => ({ min: 0, max: 20, step: .05, start: 0 }), read: p => fold(p, 6).resistance, explain: note },
    given: (p, zh) => (zh ? 'A 经 R₁ 到 X。X 一路经 R₂ 到 B，另一路沿 R₃、M、R₄ 到 B。求 A、B 间的等效电阻。' :
        'A feeds X through R₁. Paths from X to B are X–R₂–B and X–R₃–M–R₄–B. Find resistance across A and B. ') +
        `U = ${p.volts} V, R₁–R₄ = ${p.r1}, ${p.r2}, ${p.r3}, ${p.r4} Ω. S (M–B) ${p.link ? (zh ? '闭合' : 'closed') : (zh ? '断开' : 'open')}.`,
    hint: ['点简化图逐步折合。点 S 跨接 M 和 B，再横拖 R₄ 上的箭头。', 'Tap the smaller circuit to step through. Tap S to connect M to B, then drag the R₄ arrow sideways.'],
    caption: ['简化图保留 A、B 两端。沿时间条依次折合，电源看到的电流始终相同。', 'The reduced drawing keeps terminals A and B. Step through the reductions and compare the current seen by the source.'],
    assume: ['理想直流电源、导线和开关，B 为参考地。等效电阻只指电源外部的无源网络。每一步都是同一稳态的等效变换。', 'Ideal DC source, wires and switch. B is ground. Only the passive network outside the source is reduced. Each step describes the same steady state.'],
    math: [tex `R_L=R_3+R_4\;(S\ \mathrm{open}),\qquad R_L=R_3\;(S\ \mathrm{closed})`,
        tex `R_{AB}=R_1+\frac{R_2R_L}{R_2+R_L},\qquad I=\frac{U}{R_{AB}}`],
    note, feedback: note, source: 'OpenStax University Physics Vol. 2 ch. 10.2 · MIT 6.002 lecture 2',
});
//# sourceMappingURL=benchwork-netfold.js.map