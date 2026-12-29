import { clamp, ctl, fmt, lab, stop, tex } from './lab-kit.js';
import { batch, draws, exposure, percent, replay, shots } from './lightlab-series.js';
// 演示的前 3 s 对应完整方脉冲长 L μs，后段复制同样的制备并只在末端读出。
// t 是播放秒数，u、pulse 是物理微秒。f、δ 是 MHz，均为频率而非角频率。
export const pulseFrame = 3;
export const drivenTime = (p, t) => p.pulse * clamp(t / pulseFrame);
// 以最近的半整数为原点化简，整周期时精确回零，临界点附近不强行归零。
function phasor(q) {
    const n = Math.round(2 * q), residual = Math.PI * (q - .5 * n);
    const c = Math.cos(residual), s = Math.sin(residual);
    switch (n % 4) {
        case 1: return { c: -s, s: c };
        case 2: return { c: -c, s: -s };
        case 3: return { c: s, s: -c };
        default: return { c, s };
    }
}
export function stateAt(p, u) {
    const f = p.drive, d = p.detune, frequency = Math.hypot(f, d);
    const { c, s } = phasor(frequency * u);
    const a = frequency ? f / frequency : 0, b = frequency ? d / frequency : 0;
    const e = -a * s, gr = c, gi = b * s;
    return { u, frequency, ceiling: a * a, e, gr, gi, excited: e * e, ground: e === 0 ? 1 : Math.min(1, gr * gr + gi * gi) };
}
export function rabi(p, t) {
    const state = stateAt(p, drivenTime(p, t)), k = shots(t - pulseFrame);
    const random = draws(p.seed), record = [];
    let last, hits = 0;
    for (let i = 0; i < k; i++) {
        const yes = random() < state.excited;
        if (yes)
            hits++;
        last = yes ? 'e' : 'g';
        record.push(last);
    }
    return { ...state, k, last, hits, record, rate: k ? hits / k : undefined };
}
function explain(p, t, zh) {
    const a = stateAt(p, drivenTime(p, t));
    if (!p.drive || !a.u)
        return zh ? '初态是基态，没有驱动或没有持续时间就不会转移布居。' :
            'The system starts in the ground state. Zero coupling or zero duration leaves the population there.';
    if (!p.detune)
        return zh ? `共振时，先求脉冲面积 2πfL = ${fmt(2 * p.drive * a.u, 5)}π，激发概率是半角的正弦平方。` :
            `On resonance the pulse area is 2πfL = ${fmt(2 * p.drive * a.u, 5)}π. Square the sine of half this angle.`;
    return zh ? `失谐后，振荡频率为 ${fmt(a.frequency, 5)} MHz，激发布居的上限只有 ${percent(a.ceiling)}。` :
        `Detuning raises the oscillation frequency to ${fmt(a.frequency, 5)} MHz but limits excitation to ${percent(a.ceiling)}.`;
}
function note(p, t, zh) {
    const a = rabi(p, t);
    if (!a.last)
        return explain(p, t, zh);
    return zh ? `这次读到 |${a.last}⟩。重复制备 ${a.k} 次，测到激发态 ${a.hits} 次。曲线表示脉冲结束、测量之前的概率。` :
        `This shot yielded |${a.last}⟩. Of ${a.k} fresh preparations, ${a.hits} gave the excited state. The curve shows pre-measurement probabilities.`;
}
export const lightrabi = lab({
    title: ['受驱两能级跃迁', 'Rabi oscillations'],
    cue: /受驱(?:动)?(?:的)?(?:两|二)能级(?:系统|跃迁)?|(?:拉比|拉贝|Rabi)(?:振荡|振动|频率|脉冲|跃迁)|(?:两|二)能级.{0,12}(?:π脉冲|共振驱动|失谐跃迁|布居反转)|^Rabi$|\brabi (?:oscillations?|flops?|flopping|pulses?|frequency)|driven two.level|(?:π|pi)[ -]?pulse.{0,14}(?:qubit|resonan|atom)/i,
    why: ['把 π 脉冲拉长一倍，激发概率还会增大吗？', 'Does doubling a π pulse excite the atom more?'],
    controls: [ctl('pulse', '方脉冲长度 L', 'Pulse length L', 0, 2, .5, .025, 'μs'),
        ctl('drive', '共振驱动 f = Ω/2π', 'Resonant drive f = Ω/2π', 0, 2, 1, .05, 'MHz'),
        ctl('detune', '失谐 δ = ν₀ − ν', 'Detuning δ = ν₀ − ν', -2, 2, 0, .05, 'MHz'), replay()],
    duration: pulseFrame + exposure(batch), compare: ['detune', 0, 1], speed: 1.1,
    fields: [['excited', '激发态概率', 'Excited probability', '%', 3], ['ground', '基态概率', 'Ground probability', '%', 6],
        ['ceiling', '可达概率上限', 'Excitation ceiling', '%', 6], ['frequency', '布居振荡频率 F', 'Population frequency F', 'MHz', 6],
        ['elapsed', '驱动时间', 'Drive time', 'μs', 6], ['last', '本次读出', 'Last result'], ['shots', '测量次数', 'Shots', '', 0],
        ['hits', '测到激发态', 'Excited counts', '', 0], ['rate', '测得激发态占比', 'Excited fraction', '%', 5],
        ['gr', '基态振幅实部', 'Real ground amplitude', '', 6], ['gi', '基态振幅虚部', 'Imaginary ground amplitude', '', 6],
        ['ei', '激发态振幅虚部', 'Imaginary excited amplitude', '', 6]],
    inline: ['excited', 'last', 'rate'],
    data: (p, t, zh) => {
        const a = rabi(p, t), empty = zh ? '未测' : 'No shots';
        return [100 * a.excited, 100 * a.ground, 100 * a.ceiling, a.frequency, a.u, a.last ? `|${a.last}⟩` : empty, a.k, a.hits,
            a.rate === undefined ? empty : 100 * a.rate, a.gr, a.gi, a.e];
    },
    marks: (_, end) => [stop('start', '基态', 'Ground', 0), stop('half', '脉冲过半', 'Mid-pulse', pulseFrame / 2),
        stop('pulse', '脉冲结束', 'Pulse end', pulseFrame), stop('first', '一次读出', 'One shot', pulseFrame + exposure(1)),
        stop('many', '128 次', '128 shots', pulseFrame + exposure(128)), stop('end', '512 次', '512 shots', end)],
    frame: (p, t, zh) => `${fmt(drivenTime(p, t), 5)} μs` + (t > pulseFrame ? zh ? ` · ${shots(t - pulseFrame)} 次` : ` · ${shots(t - pulseFrame)} shots` : ''),
    given: (p, zh) => zh ? `初态 |g⟩，共振驱动 f = ${p.drive} MHz，失谐 δ = ${p.detune} MHz。方脉冲长 ${p.pulse} μs，结束后才测能量。种子 ${p.seed}。` :
        `Start in |g⟩. Resonant drive f = ${p.drive} MHz, detuning δ = ${p.detune} MHz. Apply a ${p.pulse} μs square pulse, then measure energy. Seed ${p.seed}.`,
    hint: ['拖金色脉冲终点，观察两支振幅箭头。加上失谐，找到新的第一个峰，再逐次测量。', 'Drag the gold pulse endpoint and watch both amplitude arrows. Add detuning and locate the new first peak. Then take separate shots.'],
    note, feedback: note,
    assume: ['初态为基态。近共振、旋波近似、恒定耦合方脉冲，无耗散。失谐为跃迁频率减驱动频率。旋转系中取基底 (e, g)。所有重复测量都先重新制备并施加完整脉冲。', 'Initial ground state, near resonance and rotating-wave approximation. Constant square drive without decay. Detuning is transition minus drive frequency. Rotating-frame basis (e, g). Repeat the full preparation and pulse before each energy measurement.'],
    caption: ['圆盘上右为实轴正向，上为虚轴正向。箭头为测前的复振幅，长度平方给出概率。蓝线标出各个脉冲长度的理论结果，金色竖线是脉冲终点。', 'Right is real, up is imaginary. Arrows show pre-measurement amplitudes. Their squared lengths give probabilities. Blue predicts the result versus pulse length. Gold marks the selected endpoint.'],
    math: [tex `H=\frac{h}{2}\begin{pmatrix}\delta& f\\ f&-\delta\end{pmatrix},\quad F=\sqrt{f^2+\delta^2}`,
        tex `c_e=-i\frac{f}{F}\sin(\pi Fu),\quad c_g=\cos(\pi Fu)+i\frac{\delta}{F}\sin(\pi Fu)`,
        tex `P_e=|c_e|^2=\frac{f^2}{F^2}\sin^2(\pi Fu)\quad(F>0)`,
        tex `F=0\Longrightarrow (c_e,c_g)=(0,1)`],
    forecast: { at: 'pulse', direct: true, label: '脉冲末端激发概率', en: 'Excitation at pulse end', unit: '%', digits: 3,
        scale: () => ({ min: 0, max: 100, start: 50, step: 1 }), read: (p, t) => stateAt(p, drivenTime(p, t)).excited * 100, explain },
    source: 'UC Berkeley, Two and Three Level Systems, pp. 1–2, eqs. 5–7. Here f and δ are cyclic frequencies in MHz.',
});
//# sourceMappingURL=lightlab-rabi.js.map