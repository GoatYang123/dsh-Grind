import { clamp, ctl, fmt, lab, pick, stop, tex } from './lab-kit.js';
import { binary, bit } from './digital.js';
// D₁ 取外部串行位，D₂、D₃ 只读沿前的 Q₁、Q₂。先形成整行快照，再统一写回。
export function shifts(p, t) {
    const { s1 = 1, s2 = 1, s3 = 0, seed = 0, delay = .5 } = p, stream = [s1, s2, s3];
    let old = seed;
    const events = stream.map((input, i) => {
        const edge = 2 * i + 1, ready = edge + delay, code = (input << 2) | (old >> 1);
        const flip = old ^ code, event = { edge, ready, old, code, flip };
        old = code;
        return event;
    });
    const now = events.reduce((n, e) => Math.abs(n - e.ready) <= 4 * Number.EPSILON * e.ready ? e.ready : n, clamp(t, 0, 6));
    const captured = events.filter(e => e.edge <= now), writes = events.filter(e => e.ready <= now);
    const index = Math.min(2, Math.floor(now / 2)), din = stream[index], clock = now % 2 >= 1 ? 1 : 0;
    const edge = captured.at(-1), busy = !!edge && now < edge.ready, code = writes.at(-1)?.code ?? seed;
    const d = (din << 2) | (code >> 1), word = binary(code, 3), held = edge ? binary(edge.code, 3) : '···';
    const flips = [2, 1, 0].map(j => events.filter(e => bit(e.flip, j)).map(e => e.ready));
    return { seed, stream, delay, events, now, index, din, clock, edge, busy, code, d, word, held, flips,
        cycles: captured.length, updated: writes.length, phase: edge ? clamp((now - edge.edge) / delay) : 0 };
}
function note(p, t, zh) {
    const a = shifts(p, t), e = a.edge;
    if (!e)
        return zh ? `还没到第一次上升沿。现在读到的 ${a.word} 是初值，输入端可以先准备好下一位。` :
            `No rising edge yet. The displayed ${a.word} is the initial state. The first bit can already be present at D.`;
    if (a.busy)
        return zh ? `第 ${a.cycles} 个沿同时采到 ${a.held}。原输出 ${a.word} 仍保留到 ${fmt(e.ready, 4)} ns 才更新。` :
            `Edge ${a.cycles} samples ${a.held} together. The outputs still read ${a.word} until ${fmt(e.ready, 4)} ns.`;
    const before = binary(e.old, 3);
    return zh ? `沿前是 ${before}。第一级取输入，后两级取沿前的 ${before.slice(0, 2)}，更新后为 ${a.word}。一个沿只能前移一级。` :
        `Before the edge the word was ${before}. Stage 1 samples the input. Stages 2 and 3 take the old ${before.slice(0, 2)}, giving ${a.word}. Each bit moves one stage.`;
}
export const shiftchain = lab({
    title: ['移位寄存器的时序', 'Shift register timing'],
    cue: /移位寄存器|串入并出|串行转并行|多级.{0,5}触发器|触发器.{0,6}(?:级联|串联|移位)|shift[ -]register|serial[ -](?:in[ -]parallel[ -]out|to[ -]parallel)|cascaded (?:D )?flip[ -]?flops/i,
    why: ['同一个时钟沿能把一位数据送过三级吗？', 'Can one clock edge move a bit through three stages?'],
    controls: [...['s1', 's2', 's3'].map((key, j) => pick(key, `输入第 ${j + 1} 位`, `Input bit ${j + 1}`, [['0', '0'], ['1', '1']], j === 2 ? 0 : 1)),
        ctl('seed', '初值 Q₁Q₂Q₃', 'Initial Q₁Q₂Q₃', 0, 7, 0, 1, '', true), ctl('delay', '时钟到 Q 延迟', 'Clock to Q delay', .1, .9, .5, .1, 'ns')],
    primary: 'delay', duration: 6, compare: ['s1', 0, 1],
    fields: [['code', '当前十进制读数', 'Current decimal value', '', 0], ['word', '当前 Q₁Q₂Q₃', 'Current Q₁Q₂Q₃'],
        ['held', '最近上升沿采入', 'Most recent samples'], ['before', '沿前的 Q₁Q₂Q₃', 'Q before that edge'],
        ['input', '当前串行输入', 'Serial input', '', 0], ['d', '当前 D₁D₂D₃', 'Present D₁D₂D₃'],
        ['cycle', '已采样次数', 'Edges sampled', '', 0], ['writes', '已写回次数', 'Output updates', '', 0],
        ['now', '实际时间', 'Physical time', 'ns', 5]],
    inline: ['code', 'word', 'now', 'input'],
    data: (p, t, zh) => {
        const a = shifts(p, t);
        return [a.code, a.word, a.held, a.edge ? binary(a.edge.old, 3) : zh ? '首沿前' : 'Before edge 1', a.din, binary(a.d, 3), a.cycles, a.updated, a.now];
    },
    marks: p => [stop('start', '初态', 'Initial', 0), ...shifts(p, 0).events.flatMap((e, i) => [
            stop('edge' + (i + 1), '沿 ' + (i + 1) + ' 采样', 'Sample ' + (i + 1), e.edge),
            stop('write' + (i + 1), '第 ' + (i + 1) + ' 次写回', 'Update ' + (i + 1), e.ready)
        ]), stop('end', '结束', 'End', 6)],
    frame: (_, t) => `${fmt(clamp(t, 0, 6), 4)} ns`,
    forecast: { direct: true, at: 'write3', label: '第三次写回的十进制值', en: 'Value after update 3', unit: '', digits: 0,
        scale: () => ({ min: 0, max: 7, step: 1, start: 0 }), read: (p, t) => shifts(p, t).code, explain: note },
    given: (p, zh) => {
        const a = shifts(p, 0), s = a.stream.join(' → ');
        return zh ? `三级 D 触发器依次串接，同在 1、3、5 ns 的上升沿采样，延迟 ${fmt(a.delay)} ns。Q₁Q₂Q₃ 初值 ${a.word}，串入第一级 ${s}。第三次更新后按 Q₁ 最高位读十进制。` :
            `Three cascaded D stages sample together at 1, 3 and 5 ns. Delay ${fmt(a.delay)} ns. Initial Q₁Q₂Q₃ = ${a.word}. Input to stage 1 is ${s}. Read decimal after update 3, Q₁ most significant.`;
    },
    hint: ['点上方三位修改输入。点时钟线前进到下一次采样或更新，横拖最下轨读每个时刻。', 'Tap the input bits to edit them. Tap the clock rail for the next sample or update, or slide along the bottom trace.'],
    caption: ['时钟上升沿同时锁存三路 D，过同一延迟才更新 Q。Q₁ 在左，按最高位读取。', 'Rising edges capture all three D pins together. Q changes after a shared delay. Q₁ is the leftmost, most significant bit.'],
    assume: ['共用时钟，无偏斜，建立与保持均满足。输入在下降沿换位，时钟到 Q 为同一固定延迟。忽略级间连线延迟。', 'One clock with no skew. Setup and hold are satisfied. Input changes on falling edges. Equal fixed clock-to-Q delays and negligible interconnect delay.'],
    math: [tex `(Q_1,Q_2,Q_3)^+=(D_{\rm in},Q_1^-,Q_2^-)`, tex `N=4Q_1+2Q_2+Q_3`],
    note, feedback: note, source: 'MIT 6.004, lecture 5, D registers, sampling and propagation delay',
});
//# sourceMappingURL=benchwork-shiftchain.js.map