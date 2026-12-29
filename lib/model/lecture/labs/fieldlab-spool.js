import { digits, niceTop } from '../physics/controls.js';
import { cosD, sinD } from './drive-angles.js';
import { ctl, lab, stop, tex } from './lab-kit.js';
export const spoolR = .2, spoolG = 10;
export const throughFoot = (p) => p.ratio === .5 ? 60 : Math.acos(p.ratio) * 180 / Math.PI;
export const spoolScale = (p) => {
    const max = niceTop(p.pull / p.mass);
    return { min: -max, max, step: max / 200, start: 0 };
};
// 线从小轴下方出，拉力绕轮心为正力矩。取向右与逆时针为正。
// 纯滚动时 a + Rα = 0。若静摩擦不够，接触处相对地面向右滑，摩擦向左。
export function spoolAt(p, t) {
    const k = .5, m = p.mass, R = spoolR, r = R * p.ratio, F = p.pull, a = p.angle, c = cosD(a), s = sinD(a);
    const I = k * m * R * R, N = m * spoolG - F * s, limit = p.mu * N;
    const need = F * (k * c + p.ratio) / (1 + k), critical = throughFoot(p);
    const rolls = need <= limit + 8 * Number.EPSILON * need;
    const d = Math.abs(c - p.ratio) <= 4 * Number.EPSILON ? 0 : c - p.ratio;
    const friction = -(rolls ? need : limit), lever = -R * d, moment = F * lever;
    const ax = rolls ? F * d / (m * (1 + k)) : (F * c + friction) / m;
    const alpha = rolls ? -ax / R : (r * F + R * friction) / I;
    const dx = .5 * ax * t * t, phi = .5 * alpha * t * t, v = ax * t, omega = alpha * t;
    const slip = rolls ? 0 : dx + R * phi, heat = -friction * slip;
    const energy = (m * v * v + I * omega * omega) / 2, work = F * (c * dx + r * phi);
    return { m, R, r, I, F, c, s, N, friction, limit, need, critical, lever, moment, rolls, ax, alpha, dx, phi, v, omega, slip, work, energy, heat };
}
function explain(p, t, zh) {
    const a = spoolAt(p, t), angle = digits(a.critical, 5), need = digits(a.need, 5), limit = digits(a.limit, 5), ax = digits(a.ax, 5);
    if (!a.F)
        return zh ? '拉力为零，线轴从静止保持静止。' : 'Zero pull leaves the spool at rest.';
    if (!a.rolls)
        return zh ? `纯滚动需要 ${need} N 摩擦力，地面最多给 ${limit} N。轮缘向右滑，改用水平合力算得加速度 ${ax} m/s²。` :
            `Rolling would need ${need} N of friction. Only ${limit} N is available. The rim slips right. Horizontal net force gives ${ax} m/s².`;
    if (a.moment === 0)
        return zh ? `拉力作用线通过接地点，拉力对该点的力矩为零。静摩擦 ${need} N 恰好抵消向右的拉力分量。` :
            `The pull passes through the contact point and has zero moment there. Static friction of ${need} N cancels its horizontal component.`;
    return zh ? `拉力线在 ${angle}° 经过接地点。现在拉力对接地点产生${a.moment > 0 ? '逆' : '顺'}时针力矩，摩擦够用，线轴向${a.ax < 0 ? '左' : '右'}滚。` :
        `The pull passes through contact at ${angle}°. Now its moment about contact is ${a.moment > 0 ? 'counterclockwise' : 'clockwise'}. Enough friction lets the spool roll ${a.ax < 0 ? 'left' : 'right'}.`;
}
export const spoolpull = lab({
    title: ['线轴的反向滚动', 'The spool paradox'],
    cue: /线轴(?:的|悖论|反向|滚动|受力|拉力|问题|实验)|(?:拉|拽|滚动|反向).{0,6}(?:线轴|绕线轮|线盘)|(?:绕线轮|线盘).{0,8}(?:滚|拉力|反向)|spool (?:paradox|rolls?|problem)|(?:rolling|pulling|pull|rolling of) (?:a |the )?spool|yo.?yo paradox/i,
    why: ['绳子向右上拉，线轴会向左滚吗？', 'Can a pull up and to the right roll a spool to the left?'],
    controls: [{ ...ctl('angle', '拉绳仰角', 'Pull angle', 0, 90, 75, 1, '°'), crossing: throughFoot },
        ctl('pull', '拉力 F', 'Pull', 0, 8, 6, .1, 'N'), ctl('mass', '线轴质量', 'Spool mass', 1, 4, 2, .1, 'kg'),
        ctl('ratio', '小轴半径比 r/R', 'Hub radius ratio', .2, .8, .5, .05, ''), ctl('mu', '摩擦因数 μ', 'Friction coefficient', 0, 1, .5, .02, '')],
    duration: 1, speed: .19, compare: p => ({ ...p, angle: p.angle > throughFoot(p) ? 0 : 90 }),
    fields: [['ax', '轴心水平加速度', 'Center acceleration', 'm/s²', 5], ['x', '轴心位移', 'Center displacement', 'm', 5],
        ['alpha', '角加速度', 'Angular acceleration', 'rad/s²', 5], ['force', '地面对轴的摩擦力', 'Friction on spool', 'N', 5],
        ['limit', '静摩擦上限', 'Static limit', 'N', 5], ['normal', '支持力', 'Normal force', 'N', 5],
        ['contact', '拉力对接地点的力矩', 'Pull moment about contact', 'N·m', 5],
        ['angle', '转角', 'Rotation', 'rad', 5], ['slip', '轮缘累计滑移', 'Rim slip distance', 'm', 5],
        ['work', '拉力功', 'Pull work', 'J', 5], ['energy', '动能', 'Kinetic energy', 'J', 5], ['heat', '摩擦生热', 'Heat from sliding', 'J', 5]],
    inline: ['ax', 'x', 'force', 'limit', 'slip', 'contact'],
    data: (p, t) => { const a = spoolAt(p, t); return [a.ax, a.dx, a.alpha, a.friction, a.limit, a.N, a.moment, a.phi, a.slip, a.work, a.energy, a.heat]; },
    marks: () => [stop('start', '刚拉绳', 'First pull', 0), stop('half', '半秒', 'Half second', .5), stop('end', '一秒', 'One second', 1)],
    frame: (_, t) => digits(t, 5) + ' s',
    given: (p, zh) => zh ? `线从小轴下方出，r/R = ${p.ratio}，R = 0.2 m，I = mR²/2。线轴 ${p.mass} kg，仰角 ${digits(p.angle, 6)}°，拉力 ${p.pull} N，μ = ${p.mu}，g = 10 m/s²。水平向右为正。` :
        `String under the hub. r/R = ${p.ratio}, R = 0.2 m, I = mR²/2. Mass ${p.mass} kg, pull ${p.pull} N at ${digits(p.angle, 6)}°, μ = ${p.mu}, g = 10 m/s². Right is positive.`,
    hint: ['拖绳端改仰角，点临界角让虚线通过接地点。试着把摩擦因数降到零。', 'Drag the string end. Tap the critical angle to aim the line through contact. Then turn friction down to zero.'],
    note: explain, feedback: explain,
    assume: ['水平地面，静止起拉，拉力与方向恒定。轴芯和线的质量忽略，线不在芯上滑动。I = mR²/2，R = 0.2 m，g = 10 m/s²。静、动摩擦因数相同。逆时针为正。', 'Level ground, constant pull from rest. Massless hub and string with no slip between them. I = mR²/2, R = 0.2 m, g = 10 m/s². Equal static and kinetic coefficients. Counterclockwise positive.'],
    caption: ['金虚线延长拉力线。轮上刻痕跟着转动。地面刻度随视野调整，拖点标拉绳方向。', 'Gold dashes extend the line of pull. The rim mark turns with the spool. Ground spacing follows the view. The handle sets the pull direction.'],
    math: [tex `ma=F\cos\theta+f,\quad I\alpha=Fr+fR`, tex `N=mg-F\sin\theta,\quad |f_s|\le\mu N`,
        tex `a=-R\alpha=\frac{F(\cos\theta-r/R)}{m+I/R^2}\quad(\rm rolling)`],
    forecast: { at: 'end', direct: true, label: '轴心水平加速度', en: 'Center acceleration', unit: 'm/s²', scale: spoolScale,
        read: (p, t) => spoolAt(p, t).ax, explain },
    source: 'University of Iowa 1K10.30, Walk the Spool · Purdue Physics 1J-13, friction and rolling.',
});
//# sourceMappingURL=fieldlab-spool.js.map