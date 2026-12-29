import { clamp, ctl, fmt, lab, pick, stop, tex } from './lab-kit.js';
import { binary, bit } from './digital.js';
export const sampleAt = 2.5;
// 只送入一次上升沿。异步后级接前级 Q 的下降沿，某位由 0 翻成 1 时不会向上进位。
// 同步模式三个时钟脚共用上升沿，翻转使能由沿前的低位计算。
export function counter(p, t) {
    const { seed = 3, delay = 1, sync = 0 } = p;
    const changes = [];
    let carry = true;
    for (let j = 0; j < 3; j++) {
        if (!carry)
            break;
        const raw = 1 + delay * (sync ? 1 : j + 1);
        changes.push(Math.abs(raw - sampleAt) <= 4 * Number.EPSILON * raw ? sampleAt : raw);
        carry = bit(seed, j) === 1;
    }
    const now = changes.reduce((n, v) => Math.abs(n - v) <= 4 * Number.EPSILON * v ? v : n, clamp(t, 0, 6));
    const done = changes.filter(v => v <= now).length, final = (seed + 1) % 8, settled = changes.at(-1);
    const code = seed ^ ((1 << done) - 1), word = binary(code, 3), initial = binary(seed, 3);
    const from = (j) => sync || !j ? 1 : changes[j - 1];
    const moving = (j) => j < changes.length && now >= from(j) && now < changes[j];
    return { sync, seed, initial, delay, changes, now, final, settled, code, word, done, from, moving,
        stable: now >= settled, transient: done > 0 && now < settled };
}
export function counterMoments(p) {
    const a = counter(p, 0);
    const moments = [stop('start', '初值', 'Initial', 0), stop('trigger', '输入上升沿', 'Clock rises', 1),
        stop('sample', '读数时刻', 'Read code', sampleAt), stop('end', '结束', 'End', 6)];
    const at = new Set();
    for (const [j, time] of a.changes.entries()) {
        if (at.has(time))
            continue;
        at.add(time);
        const done = time === a.settled;
        if (time === sampleAt) {
            moments[2] = stop('sample', done ? '读数，已稳定' : '读数，正在进位', done ? 'Read, settled' : 'Read during carry', sampleAt);
        }
        else
            moments.push(done ? stop('ready', '已稳定', 'Settled', time) :
                stop('q' + j, 'Q' + j + ' 翻转', 'Q' + j + ' flips', time));
    }
    return moments.sort((a, b) => a.t - b.t);
}
function note(p, t, zh) {
    const a = counter(p, t), target = binary(a.final, 3);
    if (a.now < 1)
        return zh ? `初值 ${a.initial}，按 Q₂、Q₁、Q₀ 的顺序读。第一个有效沿将在 1 ns 到达。` :
            `Start at ${a.initial} in Q₂, Q₁, Q₀ order. The first active edge arrives at 1 ns.`;
    if (a.stable)
        return zh ? `最后一次翻转在 ${fmt(a.settled)} ns 完成。${a.initial} 加一得到 ${target}，高出三位的进位舍去。` :
            `The last toggle completes at ${fmt(a.settled)} ns. Adding one to ${a.initial} gives ${target} after discarding carry out.`;
    if (!a.done)
        return a.sync ?
            zh ? '三个时钟脚一起收到上升沿。沿前所有更低位都为 1 的级才翻转，等同一个延迟后一起更新。' :
                'All stages see the rising clock edge together. A stage toggles if all lower bits were 1. The selected stages update together after one delay.' :
            zh ? '外部上升沿只到达最低位。先等这一级的输出变化，高位此时仍保持初值。' :
                'Only the low stage sees the external rising edge. Wait for its output. The upper bits still hold the initial value.';
    return zh ? `${a.word} 是中间码。Q${a.done - 1} 的下降沿已到下一级，Q${a.done} 要到 ${fmt(a.changes[a.done])} ns 才翻转。` :
        `${a.word} is temporary. The fall of Q${a.done - 1} has reached the next stage. Q${a.done} toggles at ${fmt(a.changes[a.done])} ns.`;
}
export const ripplecount = lab({
    title: ['异步与同步计数器', 'Ripple counter and synchronous counter'],
    cue: /异步.{0,6}计数器|同步.{0,6}计数器|行波计数|脉动计数|二进制.{0,4}计数器|计数器.{0,12}(?:进位|翻转|中间码|延迟|毛刺|异步|同步)|(?:ripple|asynchronous|synchronous|binary|modulo.?8) (?:up[ -])?counter/i,
    why: ['从 011 加一，过早读数会看到什么？', 'What happens if we read a counter too early?'],
    controls: [ctl('seed', '初值 Q₂Q₁Q₀', 'Initial Q₂Q₁Q₀', 0, 7, 3, 1, '', true), ctl('delay', '每级延迟', 'Delay per stage', .25, 1.5, 1, .05, 'ns'),
        pick('sync', '时钟接法', 'Clock wiring', [['异步', 'Ripple'], ['同步', 'Synchronous']])],
    primary: 'delay', duration: 6, compare: ['sync', 1, 0],
    fields: [['code', '当前十进制读数', 'Current decimal value', '', 0], ['word', '当前 Q₂Q₁Q₀', 'Current Q₂Q₁Q₀'],
        ['status', '计数状态', 'Count status'], ['settled', '最后翻转时刻', 'Last toggle', 'ns', 5],
        ['wait', '从输入沿到稳定', 'Time to settle', 'ns', 5], ['done', '已翻转的位数', 'Toggled bits', '', 0],
        ['final', '稳定读数', 'Settled code', '', 0], ['now', '实际时间', 'Physical time', 'ns', 5]],
    inline: ['code', 'word', 'now'],
    data: (p, t, zh) => {
        const a = counter(p, t);
        const s = a.stable ? (zh ? '稳定' : 'Settled') : a.transient ? (zh ? '中间码' : 'Transient') : a.now < 1 ? (zh ? '初态' : 'Initial') : (zh ? '等待首级' : 'Waiting');
        return [a.code, a.word, s, a.settled, a.settled - 1, a.done, a.final, a.now];
    },
    marks: counterMoments, frame: (_, t) => `${fmt(clamp(t, 0, 6), 4)} ns`,
    forecast: { direct: true, at: 'sample', label: '2.5 ns 处读数', en: 'Code at 2.5 ns', unit: '', digits: 0,
        scale: () => ({ min: 0, max: 7, step: 1, start: 0 }), read: (p, t) => counter(p, t).code, explain: note },
    given: (p, zh) => {
        const a = counter(p, 0);
        const wire = a.sync ? (zh ? '共用上升沿。' : 'Common rising clock. ') :
            (zh ? 'Q₀ 用上升沿，后级由前一级 Q 的下降沿触发。' : 'Q₀ takes the rising edge. Higher stages clock on the preceding Q falling. ');
        return zh ? `三位加法计数器，初值 Q₂Q₁Q₀ = ${a.initial}，1 ns 送入一次上升沿，每级延迟 ${fmt(a.delay)} ns。${wire}求 2.5 ns 时的十进制读数，恰好翻转时取新值。` :
            `Three-bit up counter. Initial Q₂Q₁Q₀ = ${a.initial}. One rising edge at 1 ns. Each stage takes ${fmt(a.delay)} ns. ${wire}Read decimal at 2.5 ns, taking new values at a transition.`;
    },
    hint: ['点初值中的位或切换时钟接法，左右拖每级延迟。拖下轨光点，在进位途中读数。', 'Tap an initial bit or the clock wiring. Drag the delay horizontally. Slide the lower trace cursor to read during carry.'],
    caption: ['电路从左到右为 Q₀、Q₁、Q₂。读数按 Q₂、Q₁、Q₀，高位在前。时钟脚的小圆圈表示下降沿触发。', 'The drawing runs from Q₀ to Q₂. Read Q₂, Q₁, Q₀ with the high bit first. Clock bubbles indicate falling-edge operation.'],
    assume: ['三位模 8 加一。各级时钟到 Q 延迟相等。同步 T 输入在沿前已稳定，忽略时钟偏斜和布线延迟。时间图在翻转瞬间取新值。', 'Three-bit modulo-8 increment. Identical clock-to-Q delays. Synchronous T inputs settle before the edge. Ignore clock skew and wire delays. At an edge, display the new value.'],
    math: [tex `N=4Q_2+2Q_1+Q_0,\quad N^+=(N+1)\bmod 8`, tex `T_0=1,\quad T_1=Q_0,\quad T_2=Q_1Q_0\quad(\mathrm{sync})`],
    note, feedback: note, source: 'NJIT ECE 294 Lab 4, Counters · William & Mary PHYS 351, chapter 5',
});
//# sourceMappingURL=benchwork-ripplecount.js.map