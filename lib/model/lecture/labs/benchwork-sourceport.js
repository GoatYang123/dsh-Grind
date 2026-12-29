import { clamp, ctl, fmt, lab, stop, tex } from './lab-kit.js';
const labels = [
    ['原电路', 'Original'], ['只留 E₁', 'E₁ only'], ['只留 E₂', 'E₂ only'], ['叠加', 'Add voltages'],
    ['开路', 'Open load'], ['看入电阻', 'Look in'], ['接回负载', 'Reconnect'],
];
const keys = ['start', 'first', 'second', 'sum', 'open', 'off', 'end'];
export function port(p, t) {
    const { e1 = 12, e2 = -6, r1 = 3, r2 = 6, rl = 6 } = p, phase = Math.floor(clamp(t, 0, 6));
    const short1 = phase === 2 || phase === 5, short2 = phase === 1 || phase === 5, open = phase === 4 || phase === 5;
    // 电压在两组解中保留符号。仅在结果确属抵消时除去浮点尾数，避免虚假的微电流箭头。
    const rth = r1 * r2 / (r1 + r2), g = 1 / r1 + 1 / r2 + 1 / rl;
    const add = (a, b) => Math.abs(a + b) < 8 * Number.EPSILON * Math.max(Math.abs(a), Math.abs(b)) ? 0 : a + b;
    const u1 = e1 / r1 / g, u2 = e2 / r2 / g, full = add(u1, u2);
    const uth = add(e1 * r2, e2 * r1) / (r1 + r2), equivalent = uth * rl / (rl + rth);
    const v = phase === 5 ? 0 : open ? uth : short2 ? u1 : short1 ? u2 : full;
    const i = open ? 0 : v / rl, i1 = add(short1 ? 0 : e1, -v) / r1, i2 = add(short2 ? 0 : e2, -v) / r2;
    return { e1, e2, r1, r2, rl, phase, short1, short2, open, v, i, i1, i2, power: i * i * rl, u1, u2, full, uth, rth, equivalent, naive: (u1 * u1 + u2 * u2) / rl };
}
function note(p, t, zh) {
    const a = port(p, t);
    if (a.phase === 1 || a.phase === 2) {
        const i = a.short1 ? 1 : 2;
        return zh ? `把 E${i} 设为零伏，原处用导线接通。R${i} 仍在电路里，照样影响端口电压。` :
            `Set E${i} to zero volts. A wire replaces it, leaving R${i} in the network to affect the port voltage.`;
    }
    if (a.phase === 4)
        return zh ? '拔下负载后，负载电流为零。两个电源之间仍有通路，测到的是开路电压。' :
            'Removing the load makes its current zero. The source branches still form a loop. Read the open-circuit voltage.';
    if (a.phase === 5)
        return zh ? '负载先断开，再用短路线替代两个独立电压源。从 A、B 看进去，两电阻并联。' :
            'With the load open, short both independent voltage sources. From A and B the two resistors are in parallel.';
    if (a.phase === 6)
        return zh ? `同一负载接在等效源两端，读到 ${fmt(a.equivalent, 4)} V。外部读数相同，原电路的内部电流仍要用原图求。` :
            `The equivalent source gives the same ${fmt(a.equivalent, 4)} V across this load. Use the original circuit to recover its internal currents.`;
    return zh ? '先按极性叠加两次的电压，再平方除以负载电阻。分项的功率不能直接相加。' :
        'Add the signed voltages first. Square their sum and divide by the load resistance. Adding the separate powers generally fails.';
}
export const sourceport = lab({
    title: ['戴维南等效与叠加定理', 'Thévenin equivalent and superposition'],
    cue: /戴维[南宁]|戴[维威]宁|等效电源|开路电压.{0,12}(?:等效|内阻)|叠加定理|电路.{0,12}叠加原理|独立电压源.{0,12}置零|th[eé]venin|superposition (?:theorem|in circuits)|(?:resistive|linear|dc) circuit.{0,20}superposition/i,
    why: ['电压能叠加，负载的功率也能相加吗？', 'Can we add the separate load powers?'],
    controls: [ctl('e1', '电源 E₁', 'Source E₁', -12, 12, 12, .5, 'V'), ctl('e2', '电源 E₂', 'Source E₂', -12, 12, -6, .5, 'V'),
        ctl('r1', '电阻 R₁', 'Resistor R₁', 1, 10, 3, .25, 'kΩ'), ctl('r2', '电阻 R₂', 'Resistor R₂', 1, 10, 6, .25, 'kΩ'),
        ctl('rl', '负载 RL', 'Load RL', 1, 10, 6, .25, 'kΩ')],
    primary: 'rl', duration: 6, compare: ['rl', 2, 6],
    fields: [['v', '端口电压 UAB', 'Port voltage UAB', 'V', 4], ['i', '负载电流', 'Load current', 'mA', 5],
        ['power', '负载功率', 'Load power', 'mW', 6], ['u1', 'E₁ 单独带载', 'E₁ alone with load', 'V', 5],
        ['u2', 'E₂ 单独带载', 'E₂ alone with load', 'V', 5], ['naive', '分项功率之和', 'Sum of separate powers', 'mW', 6],
        ['uth', '原电路开路电压', 'Original open voltage', 'V', 5], ['rth', '等效内阻', 'Equivalent resistance', 'kΩ', 5],
        ['eq', '等效源带载电压', 'Loaded equivalent', 'V', 5], ['i1', '第一路向 A', 'First branch toward A', 'mA', 5],
        ['i2', '第二路向 A', 'Second branch toward A', 'mA', 5]],
    inline: ['v'],
    data: (p, t) => { const a = port(p, t); return [a.v, a.i, a.power, a.u1, a.u2, a.naive, a.uth, a.rth, a.equivalent, a.i1, a.i2]; },
    marks: () => labels.map(([zh, en], i) => stop(keys[i], zh, en, i)),
    frame: (_, t, zh) => labels[Math.floor(clamp(t, 0, 6))][zh ? 0 : 1],
    forecast: { direct: true, at: 'end', label: '带载 UAB', en: 'Loaded UAB', unit: 'V', digits: 4,
        scale: () => ({ min: -12, max: 12, step: .05, start: 0 }), read: p => port(p, 6).full, explain: note },
    given: (p, zh) => (zh ? '两源左端共接地 B，右端电位分别为 E₁、E₂，分别经 R₁、R₂ 接 A。RL 接在 A、B 间。求 UAB。' :
        'Both sources start at ground B. Their right terminals at E₁ and E₂ feed A through R₁ and R₂ respectively. RL joins A to B. Find UAB. ') +
        `E₁ = ${p.e1} V, E₂ = ${p.e2} V. R₁, R₂, RL = ${p.r1}, ${p.r2}, ${p.rl} kΩ.`,
    hint: ['点电源数值让它单独工作，点刀闸拆接负载。点 A 看等效内阻，上下拖 RL 改负载。', 'Tap a source label to isolate it. Tap the switch to remove or restore the load, A to find the resistance, or drag RL vertically.'],
    caption: ['电源符号的正端在右。箭头表示支路实际电流。把独立电压源置零时，导线仍接通。', 'Source voltages are measured positive to the right. Arrows show actual current. A zeroed ideal voltage source leaves a wire.'],
    assume: ['线性电阻、独立理想直流电压源。UAB 取 A 减 B，负载电流以 A 到 B 为正。开关断开时表读端口电压。', 'Linear resistors and independent ideal DC voltage sources. UAB means A minus B. Load current is positive A to B. The meter reads the port even with the load open.'],
    math: [tex `U_{th}=\frac{E_1R_2+E_2R_1}{R_1+R_2},\quad R_{th}=\frac{R_1R_2}{R_1+R_2}`,
        tex `U_L=U_{th}\frac{R_L}{R_{th}+R_L}=U_{L1}+U_{L2}`, tex `P_L=\frac{(U_{L1}+U_{L2})^2}{R_L}`],
    note, feedback: note, source: 'MIT 6.002 lecture 3 · All About Circuits, DC network analysis, superposition',
});
//# sourceMappingURL=benchwork-sourceport.js.map