import { digits, niceTop } from '../physics/controls.js';
import { clamp, ctl, lab, pick, stop, tex } from './lab-kit.js';
export const tau = 2 * Math.PI;
const nodes = [.1834346424956498, .525532409916329, .7966664774136267, .9602898564975363];
const weights = [.362683783378362, .3137066458778873, .2223810344533745, .1012285362903763];
const sin = (x) => x === Math.PI || x === tau ? 0 : Math.sin(x);
const cos = (x) => x === Math.PI / 2 || x === 1.5 * Math.PI ? 0 : Math.cos(x);
// 线圈在 xy 平面，探针在 (ρ,0,z)。几何用 cm，场用 μT，μ₀/(4π) 的换算系数为 10。
// 返回 dB/dφ，不把一小段的方向误当成全环的场。负电流只反转磁场。
export function element(p, angle) {
    const R = p.radius, z = p.height, d = p.rho, c = cos(angle), s = sin(angle);
    const k = 10 * p.amps * R / ((R * c - d) ** 2 + (R * s) ** 2 + z * z) ** 1.5;
    return [k * z * c, k * z * s, k * (R - d * c)];
}
export function loopLimit(p) {
    // 积分时使用 |dℓ × r| ≤ |dℓ| |r|。整圈的模长上界也涵盖全部部分和，与答案无关。
    const R = p.radius, z = p.height, d = p.rho;
    return 10 * Math.abs(p.amps) * tau * R / (Math.hypot(R - d, z) * Math.hypot(R + d, z));
}
export function loopScale(p) {
    const max = niceTop(loopLimit(p));
    return { min: -max, max, step: max / 200, start: 0 };
}
// 轴上用解析积分。离轴后分段作八点 Gauss–Legendre 求积。z ≥ 2 cm，最窄峰也由多个节点覆盖。
function integrate(p, lo, hi) {
    let x = 0, y = 0, z = 0;
    const n = Math.ceil((hi - lo) * 48 / tau);
    if (n <= 0)
        return [0, 0, 0];
    const h = (hi - lo) / (2 * n);
    for (let i = 0; i < n; i++) {
        const mid = lo + (2 * i + 1) * h;
        for (let j = 0; j < 4; j++) {
            const u = h * nodes[j], k = h * weights[j], a = element(p, mid - u), b = element(p, mid + u);
            x += k * (a[0] + b[0]);
            y += k * (a[1] + b[1]);
            z += k * (a[2] + b[2]);
        }
    }
    return [x, y, z];
}
export function loopAt(p, t) {
    const fraction = clamp(t / 4), sweep = tau * fraction, paired = !!p.pair, angle = paired ? sweep / 2 : sweep;
    const R = p.radius, d = p.rho, z = p.height, I = p.amps;
    let x = 0, y = 0, bz = 0;
    if (I && fraction) {
        if (d === 0) {
            const k = 10 * I * R / (R * R + z * z) ** 1.5;
            x = paired ? 0 : k * z * sin(angle);
            y = paired ? 0 : k * z * 2 * sin(angle / 2) ** 2;
            bz = k * R * sweep;
        }
        else if (fraction === 1) {
            // 镜像的两个半环具有相反的 y 分量。
            const half = integrate(p, 0, Math.PI);
            x = 2 * half[0];
            bz = 2 * half[2];
        }
        else {
            const a = integrate(p, 0, angle), b = paired ? integrate(p, Math.PI, Math.PI + angle) : [0, 0, 0];
            x = a[0] + b[0];
            y = a[1] + b[1];
            bz = a[2] + b[2];
        }
    }
    return { R, d, z, I, angle, fraction, paired, sweep, x, y, bz, side: Math.hypot(x, y), size: Math.hypot(x, y, bz), end: element(p, angle) };
}
function explain(p, t, zh) {
    const a = loopAt(p, t), B = digits(a.bz, 5), x = digits(a.x, 5), side = digits(a.side, 5);
    if (!a.I)
        return zh ? '电流为零，每一段的贡献都为零。' : 'With no current, every element contributes zero.';
    if (!a.fraction)
        return zh ? '从正 x 轴开始累加。黄色短箭头只给出正在考察的电流元产生的场方向。' : 'Begin at +x. Short gold arrows show the field direction due to the selected element or pair.';
    if (!a.d) {
        if (a.paired || a.fraction === 1)
            return zh ? `轴上，对径两段的横向分量抵消，轴向分量相加。累计 Bz = ${B} μT。` :
                `On axis, opposite elements cancel transversely and reinforce axially. The running Bz is ${B} μT.`;
        return zh ? `只加了部分线圈。横向分量还剩 ${side} μT，累计 Bz = ${B} μT。` :
            `Only part of the loop is counted. The transverse field is ${side} μT and the running Bz is ${B} μT.`;
    }
    return zh ? `离开中轴，对径两段不再等距。累计 Bx = ${x} μT，Bz = ${B} μT。整圈的 By 仍因关于 xz 面的对称性而抵消。` :
        `Off axis, opposite elements no longer have equal distances. So far Bx = ${x} μT and Bz = ${B} μT. For the full loop, reflection across xz cancels By.`;
}
export const biotloop = lab({
    title: ['圆电流的磁场', 'Biot–Savart loop'],
    cue: /毕奥.{0,6}萨伐尔|毕奥.{0,6}萨瓦尔|圆(?:形)?(?:电流|线圈).{0,9}(?:磁场|轴上|磁感应)|biot.{0,4}savart|field of (?:a |the )?(?:circular |current )loop/i,
    why: ['圆电流每一小段都给出斜向的场，为什么在轴上只剩轴向？', 'Why can tilted contributions give a purely axial field?'],
    controls: [ctl('rho', '探针离轴距离', 'Radial offset', 0, 20, 0, .5, 'cm'), ctl('height', '探针高度', 'Probe height', 2, 16, 5, .5, 'cm'),
        ctl('radius', '线圈半径', 'Loop radius', 5, 15, 10, .5, 'cm'), ctl('amps', '电流', 'Current', -10, 10, 5, .5, 'A'),
        pick('pair', '求和次序', 'Sum order', [['沿环', 'Around'], ['对径', 'Opposite pairs']]),
        ctl('yaw', '观察方位角', 'Camera azimuth', -180, 180, 32, 4, '°'), ctl('tilt', '观察仰角', 'Camera elevation', -90, 90, 18, 2, '°')],
    compare: p => ({ ...p, rho: p.rho ? 0 : p.radius }), duration: 4, speed: .68,
    fields: [['bz', '累计磁场 Bz', 'Running Bz', 'μT', 5], ['bx', '累计磁场 Bx', 'Running Bx', 'μT', 5],
        ['by', '累计磁场 By', 'Running By', 'μT', 5], ['side', '横向场大小', 'Transverse magnitude', 'μT', 5],
        ['total', '累计磁场大小', 'Magnitude of sum', 'μT', 5], ['arc', '已计入弧长', 'Arc included', 'cm', 5],
        ['local', '当前电流元的 dBz/dφ', 'Current element dBz/dφ', 'μT/rad', 5]],
    inline: ['bz', 'bx', 'by'],
    data: (p, t) => { const a = loopAt(p, t); return [a.bz, a.x, a.y, a.side, a.size, a.R * a.sweep, a.end[2]]; },
    marks: () => [stop('start', '取第一段', 'First element', 0), stop('quarter', '计入四分之一', 'Quarter counted', 1),
        stop('half', '计入半圈', 'Half counted', 2), stop('full', '计入整圈', 'Full loop', 4)],
    frame: (_, t, zh) => (zh ? '累计弧角 ' : 'Arc counted ') + digits(360 * clamp(t / 4), 5) + '°',
    given: (p, zh) => zh ? `单匝细圆线圈在 xy 平面，半径 ${p.radius} cm，电流 ${p.amps} A。从 +z 往下看，逆时针电流为正。探针 P = (${p.rho}, 0, ${p.height}) cm。` :
        `A single thin circular loop in xy, radius ${p.radius} cm, current ${p.amps} A. Positive current runs counterclockwise from +z. Probe P = (${p.rho}, 0, ${p.height}) cm.`,
    hint: ['拖线圈转视角，拖红色探针改变位置。点对径，比较轴上与离轴。', 'Drag the loop to orbit the view and the red probe to move it. Compare opposite pairs on and off axis.'],
    note: explain, feedback: explain,
    assume: ['真空中的单匝细导线，恒定电流。取 μ₀ ≈ 4π × 10⁻⁷ T·m/A。进度表示已纳入求和的线段，与通电时间无关。离轴用分段数值积分。', 'Single filamentary loop in vacuum, steady current, μ₀ ≈ 4π × 10⁻⁷ T·m/A. Progress is the arc included in a sum, independent of time. Off-axis values use numerical quadrature.'],
    caption: ['红点是探针。金箭头指所选电流元产生的场方向，绿箭头是已加各段的矢量和。沿箭头看去会缩短，分量按固定的空间轴读取。', 'Red marks the probe. Gold shows individual field directions and green shows the vector sum so far. Arrows shorten when viewed end on. Components use fixed spatial axes.'],
    math: [tex `\mathrm d\mathbf B=\frac{\mu_0 I}{4\pi}\frac{\mathrm d\boldsymbol\ell\times\mathbf r}{r^3}`,
        tex `\rho=0:\quad B_z=\frac{\mu_0 I R^2}{2(R^2+z^2)^{3/2}}\quad (2\pi)`],
    forecast: { at: 'full', direct: true, label: '整圈的 Bz', en: 'Full-loop Bz', unit: 'μT', scale: loopScale, read: (p, t) => loopAt(p, t).bz, explain },
    source: 'OpenStax University Physics Vol. 2, sections 12.1 and 12.4, Biot–Savart law and the magnetic field of a current loop.',
});
//# sourceMappingURL=fieldlab-biot.js.map