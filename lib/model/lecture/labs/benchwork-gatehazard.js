import { clamp, ctl, fmt, lab, pick, stop, tex } from './lab-kit.js';
// 延迟从 A 变化算到各乘积项的输出端，第二条路径含反相器。或门采用纯传输延迟。
// 全部事件按到达时刻同时生效，重合边沿从不产生零宽伪脉冲。
export function hazard(p, t) {
    const { dp = 1, dn = 3, load = 1, rise = 0, guard = 0 } = p;
    const snap = (n, v) => Math.abs(n - v) <= 4 * Number.EPSILON * Math.max(n, v) ? v : n;
    const tp = 1 + dp, tn = 1 + dn, fall = rise ? tn : tp, up = rise ? tp : tn;
    const width = guard ? 0 : Math.max(0, (rise ? dp : dn) - (rise ? dn : dp));
    const lo = snap(fall + load, up), hi = snap(up + load, fall);
    const now = [tp, tn, lo, hi].reduce(snap, clamp(t, 0, 8));
    const a = now >= 1 ? rise : 1 - rise, ab = now >= tp ? rise : 1 - rise, nc = now >= tn ? 1 - rise : rise;
    const any = ab || nc || guard ? 1 : 0, out = width > 0 && now >= lo && now < hi ? 0 : 1;
    return { dp, dn, load, rise, guard, tp, tn, fall, up, lo, hi, width, a, ab, nc, any, out, now };
}
export function hazardMoments(p) {
    const h = hazard(p, 0), items = [stop('start', '初态', 'Before', 0), stop('toggle', 'A 翻转', 'A flips', 1),
        stop('first', h.tp === h.tn ? '两路同时' : '先到一路', h.tp === h.tn ? 'Both paths' : 'First path', Math.min(h.tp, h.tn)),
        stop('last', '两路就绪', 'Paths ready', Math.max(h.tp, h.tn)), stop('end', '稳态', 'Settled', 8)];
    if (h.width > 0)
        items.push(stop('fall', 'F 下降', 'F falls', h.lo), stop('back', 'F 恢复', 'F rises', h.hi));
    // 若或门下降恰与另一乘积项上升重合，突出输出，但保留路径到达的说明。
    if (h.width > 0 && h.lo === h.up)
        items[3] = stop('last', '另一路到达，F 下降', 'Second path, F falls', h.up);
    return items.sort((a, b) => a.t - b.t).filter((s, j, v) => !j || s.t !== v[j - 1].t);
}
function note(p, t, zh) {
    const h = hazard(p, t);
    if (h.guard)
        return zh ? 'B 和 C 始终为 1。接入 BC 后，或门一直有一个高输入，即使另两路都低，也能保持输出。' :
            'B and C stay high. Adding BC holds one OR input high even when both other paths go low.';
    if (h.tp === h.tn)
        return zh ? '两项在同一时刻交接，同时更新。或门看不到两项同时为零的时段。' :
            'The two product terms switch simultaneously. There is no interval when both are low.';
    if (h.width === 0)
        return zh ? '新的一路先变高，原来的一路稍后才变低。中间有一段重叠，输出始终为 1。' :
            'The incoming path rises before the old path falls. They overlap, so the output stays high.';
    if (!h.out)
        return zh ? `当前输出跟随 ${fmt(h.load)} ns 前的输入。两项的低电平空档从 ${fmt(h.fall)} 到 ${fmt(h.up)} ns，向后平移后才出现在 F 上。` :
            `F reflects the inputs ${fmt(h.load)} ns earlier. The gap from ${fmt(h.fall)} to ${fmt(h.up)} ns reaches F after that delay.`;
    if (!h.any)
        return zh ? '两路都低了，或门的原输出暂时还在。等传播延迟过去，低脉冲才到输出。' :
            'Both paths are low. The old OR output persists until the propagation delay expires.';
    return zh ? `两项同时为零的时段经过或门后整体推迟，F 从 ${fmt(h.lo)} 到 ${fmt(h.hi)} ns 为低。纯传输延迟保留脉宽。` :
        `The OR gate shifts both edges equally. F is low from ${fmt(h.lo)} to ${fmt(h.hi)} ns. Transport delay preserves pulse width.`;
}
export const gatehazard = lab({
    title: ['门电路的静态 1 冒险', 'Static-1 hazard in a logic circuit'],
    cue: /静态\s*[1一]?\s*冒险|竞争冒险|(?:组合逻辑|逻辑门|门电路|或门|反相器).{0,12}(?:毛刺|冒险)|毛刺.{0,8}(?:冗余|延迟|逻辑)|static[ -]?1[ -]?hazard|(?:gate|logic|circuit).{0,12}(?:glitch|hazard)|consensus term/i,
    why: ['两端的真值都是 1，中间会短暂变成 0 吗？', 'Can a steady 1 glitch low during a transition?'],
    controls: [ctl('dp', 'P 路总延迟', 'P path delay', .5, 4, 1, .25, 'ns'), ctl('dn', 'N 路总延迟', 'N path delay', .5, 4, 3, .25, 'ns'),
        ctl('load', '或门延迟', 'OR delay', .5, 2, 1, .25, 'ns'), pick('rise', 'A 的跳变', 'Transition on A', [['1 → 0', '1 → 0'], ['0 → 1', '0 → 1']]),
        pick('guard', '连接 BC', 'Connect BC', [['断开', 'Open'], ['接通', 'Connected']])],
    primary: 'dn', duration: 8, compare: ['guard', 1, 0],
    fields: [['width', 'F 低脉冲宽度', 'Low pulse width at F', 'ns', 4], ['out', '输出 F', 'Output F', '', 0],
        ['in', '输入 A', 'Input A', '', 0], ['ab', 'P = AB', 'P = AB', '', 0], ['nc', 'N = A′C', 'N = A′C', '', 0],
        ['any', '或门输入至少一路为高', 'Any OR input high', '', 0], ['interval', '输出低电平区间', 'Low interval at F'],
        ['now', '实际时间', 'Physical time', 'ns', 5]],
    inline: ['width', 'now', 'in', 'ab', 'nc', 'out'],
    data: (p, t, zh) => {
        const h = hazard(p, t);
        return [h.width, h.out, h.a, h.ab, h.nc, h.any, h.width ? `[${fmt(h.lo, 5)}, ${fmt(h.hi, 5)}) ns` : zh ? '无' : 'None', h.now];
    },
    marks: hazardMoments, frame: (_, t) => `${fmt(clamp(t, 0, 8), 4)} ns`,
    forecast: { direct: true, at: 'end', label: '低脉冲宽度', en: 'Low pulse width', unit: 'ns', digits: 4,
        scale: () => ({ min: 0, max: 4, step: .01, start: 0 }), read: p => hazard(p, 8).width, explain: note },
    given: (p, zh) => `B=C=1, A ${p.rise ? '0→1' : '1→0'} (1 ns). P=AB (${p.dp} ns), N=A′C (${p.dn} ns). F=P+N${p.guard ? '+BC' : ''}. ` +
        (zh ? `两路均为总延迟。或门纯传输延迟 ${p.load} ns，求 F 的低脉宽。` : `Path delays include all gates before the OR. OR transport delay ${p.load} ns. Find the low pulse width at F.`),
    hint: ['横拖 P、N 路的圆点改总延迟。点 A 换方向，点 BC 接通或断开。拖时间线上的光点检查交接。', 'Drag either path dot horizontally to change delay. Tap A to reverse the edge or BC to switch the extra path. Slide the time cursor.'],
    caption: ['P 是 AB，N 是 A′C。时间图上方的色带标出两路同时低的区间，下方显示 F 的实际波形。', 'P is AB and N is A′C. The upper band marks when both paths are low. The bottom trace shows the resulting output F.'],
    assume: ['仅 A 在 1 ns 翻转一次，之前已稳定。N 延迟包括反相器。或门按纯传输延迟处理，不滤除窄脉冲。不模拟器件的模拟过渡。', 'Only A changes, once at 1 ns after settling. N includes inversion delay. OR uses transport delay without short-pulse rejection. Analog transitions are omitted.'],
    math: [tex `F=AB+\bar A C=AB+\bar A C+BC`,
        tex `w=\max(0,t_{\mathrm{rise}}-t_{\mathrm{fall}})\quad(\mathrm{BC\ disconnected})`],
    note, feedback: note, source: 'UMBC CMPE 212 Lab 7, static hazards · MIT 6.004, combinational logic',
});
//# sourceMappingURL=benchwork-gatehazard.js.map