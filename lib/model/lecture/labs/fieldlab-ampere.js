import { digits, niceTop } from '../physics/controls.js';
import { clamp, ctl, lab, stop, tex } from './lab-kit.js';
const turn = 2 * Math.PI;
// 半角为 u 的圆弓面积除以半径平方。接近相切时保留 u³ 主项。
const segment = (u) => u < .003 ? u ** 3 * (2 / 3 - u * u * (2 / 15 - 4 * u * u / 315)) : u - Math.sin(u) * Math.cos(u);
export function enclosedShare(a, R, d) {
    if (d >= a + R)
        return 0;
    if (d <= Math.abs(a - R))
        return Math.min(1, (R / a) ** 2);
    const area4 = Math.sqrt((a + R + d) * (a + R - d) * (a - R + d) * (R - a + d));
    const u = Math.atan2(area4, d * d + a * a - R * R), v = Math.atan2(area4, d * d + R * R - a * a);
    return clamp((segment(u) + (R / a) ** 2 * segment(v)) / Math.PI);
}
export function circularB(amps, a, x, y) {
    // 距离用 cm，磁感应强度用 μT。导线内用半径 r 以内的电流，轴心处 B = 0。
    const k = 20 * amps / Math.max(x * x + y * y, a * a);
    return { bx: -y * k, by: x * k };
}
export function ampereAt(p, t) {
    const d = p.offset, R = p.radius, a = p.wire, I = p.amps, f = clamp(t / 4);
    const angle = turn * f, c = f === .25 || f === .75 ? 0 : Math.cos(angle), s = f === .5 || f === 1 ? 0 : Math.sin(angle);
    const x = d + R * c, y = R * s, r = Math.hypot(x, y), { bx, by } = circularB(I, a, x, y);
    const tangent = 20 * I * (R + d * c) / Math.max(r * r, a * a), local = R * tangent / (40 * Math.PI);
    const share = enclosedShare(a, R, d), full = I * share;
    // 导线外，积分的原函数是绕导线的极角。穿过导线时拼接内部的线性场积分。
    // 只算参数角的上半圈，余下各点由 x 轴反射获得，避免 2π 处跳变。
    const half = turn * Math.min(f, 1 - f);
    let cut = Math.PI;
    if (R + d <= a)
        cut = 0;
    else if (Math.abs(d - R) < a && d > 0)
        cut = Math.acos(clamp((a * a - R * R - d * d) / (2 * R * d), -1, 1));
    const out = Math.min(half, cut);
    const outside = out ? Math.atan2(R * Math.sin(out), d + R * Math.cos(out)) : 0;
    const inside = R * (R * (half - out) + d * (Math.sin(half) - Math.sin(out))) / (a * a);
    const part = I * (outside + inside) / turn;
    const sum = f === .5 ? full / 2 : f > .5 ? full - part : part;
    return { d, R, a, I, f, angle, c, s, x, y, r, bx, by, tangent, local, share, full, sum, B: Math.hypot(bx, by) };
}
export function ampereScale(p) {
    const max = niceTop(Math.abs(p.amps));
    return { min: -max, max, step: max / 200, start: 0 };
}
export function amperePeak(p) {
    const R = p.radius, d = p.offset;
    const f = d > R ? Math.acos(-R / d) / turn : 1;
    return Math.max(Math.abs(ampereAt(p, 4 * f).sum), Math.abs(ampereAt(p, 4).sum));
}
function explain(p, t, zh) {
    const a = ampereAt(p, t);
    if (!a.I)
        return zh ? '电流为零，磁场和环量均为零。' : 'There is no current, so the field and circulation both vanish.';
    if (a.f < 1) {
        const sign = a.tangent === 0 ? (zh ? '为零' : 'zero') : a.tangent > 0 ? (zh ? '为正' : 'positive') : (zh ? '为负' : 'negative');
        return zh ? `磁场沿逆时针切线的投影${sign}，每弧度贡献 ${digits(a.local, 5)} A。沿弧的累计量还不能直接当成所包电流。` :
            `The counterclockwise component is ${sign}. This contributes ${digits(a.local, 5)} A per radian. An open arc does not give the enclosed current.`;
    }
    if (!a.share)
        return zh ? '环路没有包住载流截面。靠近导线的一段与远侧弧段贡献异号，正负相抵，整圈环量为零。' :
            'No current threads the loop. The parts with one sign cancel those of the opposite sign near the wire. The full circulation vanishes.';
    const part = digits(100 * a.share, 5), sum = digits(a.full, 5);
    return zh ? `电流密度均匀。环路圈住 ${part}% 的载流截面，所包电流为 ${sum} A，等于整圈环量除以 μ₀。` :
        `Current density is uniform. The loop covers ${part}% of the current-carrying cross section. Its enclosed current is ${sum} A, equal to the full circulation divided by μ₀.`;
}
export const amperepath = lab({
    title: ['偏心安培环路', 'Ampère’s loop'],
    cue: /安培环路|安培迴路|安培回路|磁场的?环量|偏心.{0,10}环路|amp[eè]re(?:an|['’]s)? (?:loop|law|circuital|path)|magnetic (?:field )?circulation/i,
    why: ['整条路径上都有磁场，绕完一圈会积出零吗？', 'Can B be nonzero all around a loop but integrate to zero?'],
    controls: [{ ...ctl('offset', '圆心距', 'Center separation', 0, 16, 8, .5, 'cm'), crossing: p => p.radius + p.wire },
        ctl('radius', '环路半径', 'Loop radius', 1, 10, 5, .5, 'cm'), ctl('wire', '导线半径', 'Wire radius', 1, 5, 2, .5, 'cm'),
        ctl('amps', '导线电流', 'Wire current', -20, 20, 10, .5, 'A')],
    compare: p => ({ ...p, offset: p.offset ? 0 : p.radius + p.wire + 1 }), duration: 4, speed: .6,
    fields: [['sum', '沿弧积分除以 μ₀', 'Path integral divided by μ₀', 'A', 5],
        ['bt', '沿路径的磁场分量', 'Tangential field', 'μT', 5], ['strength', '磁感应强度大小', 'Magnetic field magnitude', 'μT', 5],
        ['slope', '每弧度的积分贡献', 'Contribution per radian', 'A/rad', 5], ['distance', '当前点距导线轴心', 'Distance from wire axis', 'cm', 5],
        ['covered', '所包载流面积占比', 'Enclosed area fraction', '%', 5], ['enclosed', '所包电流', 'Enclosed current', 'A', 5]],
    inline: ['sum', 'bt', 'covered'],
    data: (p, t) => { const a = ampereAt(p, t); return [a.sum, a.tangent, a.B, a.local, a.r, 100 * a.share, a.full]; },
    marks: () => [stop('start', '最右点', 'Rightmost', 0), stop('quarter', '上端', 'Top', 1), stop('half', '最左点', 'Leftmost', 2),
        stop('third', '下端', 'Bottom', 3), stop('full', '闭合', 'Closed', 4)],
    frame: (_, t, zh) => (zh ? '已走 ' : 'Traversed ') + digits(360 * clamp(t / 4), 5) + '°',
    given: (p, zh) => zh ? `半径 ${p.wire} cm 的长直圆导线中均匀流过 ${p.amps} A，向外为正。安培环路半径 ${p.radius} cm，圆心在导线轴心右侧 ${p.offset} cm。从环路最右侧逆时针走。` :
        `A long wire of radius ${p.wire} cm carries ${p.amps} A uniformly. Out of the page is positive. Trace a circle of radius ${p.radius} cm centered ${p.offset} cm to the right of the wire axis, counterclockwise from the rightmost point.`,
    hint: ['拖圆心移动环路，拖上端改变半径。比较相切、穿过导线与同心。', 'Drag the center to move the path or its top to change the radius. Compare tangency, overlap and concentric circles.'],
    note: explain, feedback: explain,
    assume: ['真空中无限长圆柱导线，直流均匀分布，μ₀ ≈ 4π × 10⁻⁷ T·m/A。始终逆时针积分，向纸外的电流为正。进度是路径角。', 'Infinite cylindrical wire in vacuum, uniform steady current, μ₀ ≈ 4π × 10⁻⁷ T·m/A. Traverse counterclockwise. Current out of the page is positive. Progress is angle along the path.'],
    caption: ['俯看横截面。蓝箭头只标磁场方向。黑箭头沿逆时针切线，B∥ 是磁场在切线上的投影。沿路径投影为正的弧用绿色，负的用红色。斜纹标出所包的载流截面。', 'Cross section. Blue shows field directions only. Black marks the counterclockwise tangent. B∥ is the component along it. Counted arcs are green for positive projections and red for negative ones. Hatching marks the enclosed conducting area.'],
    math: [tex `B_\varphi(r)=\frac{\mu_0 I}{2\pi}\frac{r}{\max(r^2,a^2)}`,
        tex `\frac{1}{\mu_0}\oint\mathbf B\cdot\mathrm d\boldsymbol\ell=I_{\rm enc}=I\frac{A_{\rm enc}}{\pi a^2}`],
    forecast: { at: 'full', direct: true, label: '整圈环量除以 μ₀', en: 'Circulation divided by μ₀', unit: 'A', scale: ampereScale,
        read: (p, t) => ampereAt(p, t).sum, explain },
    source: 'OpenStax University Physics Vol. 2, section 12.5, Ampère’s law and a cylindrical conductor.',
});
//# sourceMappingURL=fieldlab-ampere.js.map