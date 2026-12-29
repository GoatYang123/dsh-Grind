import { ctl, fmt, lab, tex } from './lab-kit.js';
import { draws, percent, replay, series, shots } from './lightlab-series.js';
// 相同中心频率与时间强度 RMS 宽度 σ。波函数是强度包络的平方根。
// 两个输入各有一个光子，输出按 (C,D) 的光子数标记，未给光子分配经典路径。
export const envelope = (t, sigma) => Math.exp(-.5 * (t / sigma) ** 2);
export function splitter(p) {
    const R = p.reflect / 100, T = 1 - R, angle = p.angle, delay = p.delay, sigma = p.sigma;
    const radians = Math.PI * angle / 180;
    const cos2 = angle === 90 ? 0 : Math.cos(radians) ** 2, sin2 = angle === 90 ? 1 : Math.sin(radians) ** 2;
    const baseline = R * R + T * T, mismatch = ((p.reflect - 50) / 50) ** 2;
    function at(tau) {
        const b = (tau / (2 * sigma)) ** 2;
        const overlap = cos2 * Math.exp(-b);
        // 把 (R−T)² 与 2RT(1−M) 分开，极小时间差不被 1−exp 舍成零。
        const defect = sin2 + cos2 * (-Math.expm1(-b));
        const split = mismatch + 2 * R * T * defect;
        const together = R * T * (1 + overlap);
        return { overlap, split, together };
    }
    return { R, T, delay, sigma, angle, baseline, visibility: 2 * R * T * cos2 / baseline, at, ...at(delay) };
}
export function hom(p, t) {
    const a = splitter(p), k = shots(t), random = draws(p.seed), counts = [0, 0, 0];
    let last;
    for (let i = 0; i < k; i++) {
        const u = random();
        last = u < a.together ? 0 : u < a.together + a.split ? 1 : 2;
        counts[last] = counts[last] + 1;
    }
    return { ...a, k, counts, last, rate: k ? counts[1] / k : undefined };
}
export const portPair = (n) => `(${n}, ${2 - n})`;
function explain(p, _t, zh) {
    const a = splitter(p);
    if (!a.R || !a.T)
        return zh ? '分束器完全透射或反射，每个输出口各收到一个光子。' :
            'With total transmission or reflection, each port gets one photon.';
    if (a.angle === 90)
        return zh ? '偏振正交，两个输入可区分。两种符合途径的概率直接相加。' :
            'Orthogonal polarization distinguishes the inputs. Add the two coincidence probabilities.';
    if (!a.angle && !a.delay)
        return zh ? '两个光子不可区分。双反射与双透射的符合振幅相减，平方后得到 (R−T)²。' :
            'For indistinguishable photons, both-reflected and both-transmitted amplitudes subtract. Squaring gives (R−T)².';
    return zh ? `重叠度为 ${fmt(a.overlap, 5)}，从可区分基线扣除 2RT 乘以这个重叠度。` :
        `The overlap is ${fmt(a.overlap, 5)}. Subtract 2RT times this overlap from the distinguishable baseline.`;
}
function note(p, t, zh) {
    const a = hom(p, t);
    if (a.last === undefined)
        return explain(p, t, zh);
    const ports = portPair(a.last), prob = percent(a.split), rate = percent(a.rate);
    return zh ? `本次 (C, D) = ${ports}。共 ${a.k} 对入射，${a.counts[1]} 对分开，频率 ${rate}，理论符合概率 ${prob}。` :
        `This shot gave (C, D) = ${ports}. Of ${a.k} pairs, ${a.counts[1]} split (${rate}). Predicted coincidence probability is ${prob}.`;
}
export const lighthom = lab({
    title: ['双光子干涉', 'Hong–Ou–Mandel dip'],
    cue: /双光子(?:干涉|不可分辨|不可区分)|(?:光子|分束器).{0,10}(?:符合谷|同一端口|同一输出口|不可分辨性)|洪[–－—·-]?欧[–－—·-]?曼德尔|hong[ –—-]?ou[ –—-]?mandel|\bHOM(?:\b|干涉|谷|效应)|two.photon interference|photon indistinguishability/i,
    why: ['每边送入一个光子，为什么两只探测器不一起响？', 'Why can one photon in each input give no coincidences?'],
    controls: [ctl('delay', '相对延时 τ', 'Relative delay τ', -6, 6, 0, .2, 'ps'),
        ctl('angle', '线偏振夹角', 'Polarization angle', 0, 90, 0, 1, '°'), ctl('reflect', '功率反射率 R', 'Power reflectivity R', 0, 100, 50, 1, '%'),
        ctl('sigma', '强度脉冲标准差 σ', 'RMS intensity width σ', .5, 2, 1, .05, 'ps'), replay()],
    ...series, compare: ['angle', 0, 90],
    fields: [['split', '理论符合概率 P(1,1)', 'Coincidence P(1,1)', '%', 3], ['left', '理论 P(2,0)', 'Theory P(2,0)', '%', 5],
        ['right', '理论 P(0,2)', 'Theory P(0,2)', '%', 5], ['overlap', '模重叠度 M', 'Mode overlap M', '', 6], ['baseline', '可区分基线', 'Distinguishable baseline', '%', 5],
        ['visibility', '理论谷可见度', 'Dip visibility', '%', 5], ['last', '本次端口 (C, D)', 'Last ports (C, D)'],
        ['coinc', '符合次数', 'Coincidences', '', 0], ['shots', '入射光子对数', 'Input pairs', '', 0], ['rate', '符合频率', 'Observed coincidences', '%', 4]],
    inline: ['split', 'last', 'rate'],
    data: (p, t, zh) => {
        const a = hom(p, t), empty = zh ? '未测' : 'No shots';
        return [100 * a.split, 100 * a.together, 100 * a.together, a.overlap, a.baseline * 100, a.visibility * 100,
            a.last === undefined ? empty : portPair(a.last), a.counts[1], a.k, a.rate === undefined ? empty : 100 * a.rate];
    },
    given: (p, zh) => zh ? `两个输入口各发一个同频高斯单光子，强度标准差 σ = ${p.sigma} ps。延时 ${p.delay} ps，线偏振夹角 ${p.angle}°，反射率 ${p.reflect}%。种子 ${p.seed}。` :
        `One Gaussian photon per input, same carrier and RMS intensity width σ = ${p.sigma} ps. Delay ${p.delay} ps, polarization angle ${p.angle}°, reflectivity ${p.reflect}%. Seed ${p.seed}.`,
    hint: ['左右拖金色波包顶点，观察符合谷。让两个波包重合，再改偏振夹角和分光比。', 'Drag the gold envelope peak to scan the dip. Align the two packets, then change polarization and splitting ratio.'],
    note, feedback: note,
    assume: ['每次重新制备两个独立纯态单光子。除时间、偏振外模式完全匹配。高斯变换极限脉冲，σ 是时间强度标准差。无损、偏振无关的分束器。理想数分辨探测，探测窗覆盖整对波包。', 'Independent pure single photons, matched except for delay and linear polarization. Transform-limited Gaussians with time-domain intensity standard deviation σ. A lossless polarization-independent splitter and ideal number resolution. Both wave packets fit inside the detection window.'],
    caption: ['波包图是到达时间密度的相对形状。C、D 读数属于同一次测量。曲线是理论符合概率，虚线是可区分基线。', 'Envelopes show relative arrival-time densities. C and D record the same trial. The curve is the predicted coincidence probability. Dashes show the distinguishable baseline.'],
    math: [tex `T=1-R,\qquad M=e^{-\tau^2/(4\sigma^2)}\cos^2\theta`,
        tex `P_{11}=R^2+T^2-2RTM,\quad P_{20}=P_{02}=RT(1+M)`,
        tex `\mathcal V=\frac{2RT\cos^2\theta}{R^2+T^2}`],
    forecast: { at: 'eight', direct: true, label: '符合概率', en: 'Coincidence probability', unit: '%', digits: 3,
        scale: () => ({ min: 0, max: 100, start: 50, step: 1 }), read: p => splitter(p).split * 100, explain },
    source: 'A. M. Brańczyk, arXiv:1711.00080, secs. 2–4, eqs. 30, 35 · Nature Nanotechnology 12 (2017), doi:10.1038/nnano.2017.218, p. 2.',
});
//# sourceMappingURL=lightlab-hom.js.map