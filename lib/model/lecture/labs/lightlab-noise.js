import { ctl, fmt, lab, tex } from './lab-kit.js';
import { draws, replay, series, shots } from './lightlab-series.js';
// 以 X=(a+a†)/2 为约定。输入正交方差为 1/(4G)、G/4，真空从损耗端口耦入。
// 在轴上投影协方差椭圆。接点 C u / σ 通常不在射线上，直接拿交点会误读宽度。
export function quadrature(p) {
    const gain = p.gain, eta = p.eff / 100, angle = p.angle, phi = angle * Math.PI / 180;
    const x = angle === 90 ? 0 : Math.cos(phi), y = angle === 180 ? 0 : Math.sin(phi);
    const vx = (1 - eta + eta / gain) / 4, vy = (1 - eta + eta * gain) / 4;
    const variance = vx === vy ? vx : vx + (vy - vx) * y * y;
    const sigma = Math.sqrt(variance);
    return { x, y, vx, vy, variance, sigma, pointX: vx * x / sigma, pointY: vy * y / sigma, product: vx * vy,
        ratio: 4 * variance, db: 10 * Math.log10(4 * variance), r: Math.log(gain) / 2 };
}
export const gaussianDensity = (x, sigma) => Math.exp(-.5 * (x / sigma) ** 2) / (sigma * Math.sqrt(2 * Math.PI));
// 每次只抽当前本振相位下的一个实数，不把 X 和 Y 当作一次同时测出的两个数。
export function homodyne(p, t) {
    const q = quadrature(p), k = shots(t), random = draws(p.seed), record = [];
    let squares = 0;
    for (let i = 0; i < k; i++) {
        const x = q.sigma * Math.sqrt(-2 * Math.log(random())) * Math.cos(2 * Math.PI * random());
        record.push(x);
        squares += x * x;
    }
    return { ...q, k, record, last: record.at(-1), rms: k ? Math.sqrt(squares / k) : undefined };
}
function explain(p, _t, zh) {
    const a = quadrature(p), v = fmt(a.variance, 5), s = fmt(a.sigma, 5);
    const reason = p.eff === 0 ? (zh ? '信号全损失，探测到真空。' : 'Complete loss leaves vacuum. ') :
        p.gain === 1 ? (zh ? '没有压缩，噪声圆各向等宽。' : 'Without squeezing the circle has equal widths. ') :
            zh ? '把椭圆沿本振方向投影，量投影的半宽。' : 'Take the half-width of the ellipse projected onto the LO axis. ';
    return zh ? `${reason}方差为 ${v}，开方得到标准差 ${s}。` : `${reason}The variance is ${v}, giving a standard deviation of ${s}.`;
}
function note(p, t, zh) {
    const a = homodyne(p, t);
    if (a.last === undefined)
        return explain(p, t, zh);
    const reading = fmt(a.last, 4), rms = fmt(a.rms, 4), sigma = fmt(a.sigma, 4);
    return zh ? `这一次测到 ${reading}。${a.k} 次读数的均方根是 ${rms}，与理论标准差 ${sigma} 比一比。` :
        `One reading is ${reading}. Compare the RMS over ${a.k} shots (${rms}) with the predicted standard deviation ${sigma}.`;
}
export const lightnoise = lab({
    title: ['正交分量压缩', 'Quadrature squeezing'],
    cue: /正交(?:分量|场|振幅)(?:的|噪声)?压缩|(?:光场|真空)正交压缩|^正交压缩$|压缩(?:光|态|真空).{0,12}(?:噪声|本振|正交|损耗|相位|零拍)|(?:光学|平衡|同相|本振).{0,6}零拍(?:探测|检测)|噪声椭圆|^压缩态$|^squeezed states?$|quadrature squeez|squeez(?:ed|ing).{0,14}(?:quadrature|homodyne|noise|variance|loss)|homodyne.{0,10}(?:squeez|noise|quadrature)|optical squeezing/i,
    why: ['把本振转九十度，噪声还能一样小吗？', 'Does squeezing survive a quarter-turn of the LO?'],
    controls: [ctl('angle', '本振相位 θ', 'Local oscillator θ', 0, 180, 0, 3, '°'),
        ctl('gain', '压缩因子 G = exp(2r)', 'Squeeze factor G = exp(2r)', 1, 9, 4, .1),
        ctl('eff', '传输效率 η', 'Transmission η', 0, 100, 100, 1, '%'), replay()],
    ...series, compare: ['angle', 0, 90],
    fields: [['sigma', '理论标准差 σ', 'Predicted σ', '', 5], ['variance', '投影方差', 'Projected variance', '', 6],
        ['ratio', '方差与真空之比', 'Variance / vacuum', '', 5], ['db', '相对真空噪声', 'Noise vs vacuum', 'dB', 4],
        ['last', '本次读数', 'Last quadrature', '', 5], ['rms', '样本均方根', 'Sample RMS', '', 5], ['shots', '已测次数', 'Shots', '', 0],
        ['vx', 'X 方差', 'X variance', '', 6], ['vy', 'Y 方差', 'Y variance', '', 6], ['product', '两主轴方差乘积', 'Principal variance product', '', 6],
        ['r', '压缩参数 r', 'Squeeze parameter r', '', 5]],
    inline: ['sigma'],
    data: (p, t, zh) => {
        const a = homodyne(p, t), absent = zh ? '未测' : 'No shots';
        return [a.sigma, a.variance, a.ratio, a.db, a.last ?? absent, a.rms ?? absent, a.k, a.vx, a.vy, a.product, a.r];
    },
    given: (p, zh) => zh ? `零均值压缩真空，G = ${p.gain}，沿 X 压缩，η = ${p.eff}%。本振 θ = ${p.angle}°。真空标准差 0.5。种子 ${p.seed}。` :
        `Zero-mean squeezed vacuum along X. G = ${p.gain}, η = ${p.eff}%, local oscillator at ${p.angle}°. Vacuum σ = 0.5. Seed ${p.seed}.`,
    hint: ['拖金色本振把手。观察椭圆在金轴上的投影，再把传输效率调到零。', 'Turn the gold local oscillator handle. Follow the projection on its axis, then bring transmission down to zero.'],
    note, feedback: note,
    assume: ['强本振、理想平衡零拍，X 与 Y 是同一模式的两个正交分量。入射态为纯压缩真空。损耗用真空端口分束器模拟。每份新制备的态只测一个分量。用已知均值零计算样本均方根。', 'Ideal balanced homodyne with a strong local oscillator. X and Y are quadratures of one mode. A vacuum port models loss on pure squeezed vacuum. Each fresh copy yields one quadrature. RMS uses the known zero mean.'],
    caption: ['虚线表示真空参考。椭圆记录二阶矩，金线是投影。曲线给出密度。短线为最近至多 32 次读数，箭头表示超出图域。', 'Dashed guides show vacuum. The ellipse encodes second moments. Gold shows the projection. The curve gives density. Ticks show up to 32 recent shots. Arrows mark off-scale values.'],
    math: [tex `X=\frac{a+a^\dagger}{2},\quad Y=\frac{a-a^\dagger}{2i},\quad G=e^{2r}`,
        tex `X_\theta=X\cos\theta+Y\sin\theta`,
        tex `4\sigma_\theta^2=1-\eta+\eta(G^{-1}\cos^2\theta+G\sin^2\theta)`,
        tex `V_X V_Y\ge\frac{1}{16},\quad V_X=\sigma_0^2,\quad V_Y=\sigma_{\pi/2}^2`],
    forecast: { at: 'eight', direct: true, label: '正交分量的标准差', en: 'Quadrature standard deviation', unit: '',
        scale: () => ({ min: 0, max: 1.5, start: .5, step: .025 }), read: p => quadrature(p).sigma, explain },
    source: 'MIT 6.453 (Fall 2016), lecture 6, pp. 1–6 · Universität Hamburg, Tohermes, ch. 2, Figs. 2.6–2.7 (loss and vacuum coupling).',
});
//# sourceMappingURL=lightlab-noise.js.map