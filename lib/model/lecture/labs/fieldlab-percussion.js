import { digits, niceTop } from '../physics/controls.js';
import { ctl, lab, stop, tex } from './lab-kit.js';
// 光滑水平桌面俯视。杆由 O 竖直向画面下方伸出，受到朝右的水平冲量时逆时针转。
// 先用关于 O 的角冲量定理，再用质心动量定理。轴承冲量的符号是“支点作用在杆上”。
export const strikeClock = .06, rodLength = 1.2;
export function percussion(p) {
    const m = p.mass, M = p.tip, L = rodLength;
    const cm = L * (m / 2 + M) / (m + M), I = L * L * (m / 3 + M);
    const sweet = 100 * L * (m / 3 + M) / (m / 2 + M);
    return { m, M, L, cm, I, sweet };
}
export function strikeAt(p, t) {
    const a = percussion(p), { I, cm, sweet, m, M } = a;
    const hit = p.hit / 100, after = t >= strikeClock, J = after ? p.kick : 0;
    const rate = hit ? J * hit / I : 0, time = Math.max(0, t - strikeClock), theta = rate * time;
    const delta = p.hit - sweet, ratio = Math.abs(delta) <= 4 * Number.EPSILON * sweet ? 0 : delta / sweet;
    const reaction = J && ratio ? J * ratio : 0, speed = cm * rate;
    return { ...a, after, J, hit, rate, theta, reaction, speed, px: (m + M) * speed, energy: .5 * I * rate ** 2,
        bearing: (m + M) * speed * rate, x: cm * Math.sin(theta), y: -cm * Math.cos(theta) };
}
export function pivotScale(p) {
    const max = niceTop(Math.abs(p.kick));
    return { min: -max, max, step: max / 200, start: 0 };
}
function explain(p, t, zh) {
    const a = strikeAt(p, t), point = digits(a.sweet, 5), push = digits(a.reaction, 5), moment = digits(a.hit * a.J, 5);
    if (!a.after)
        return zh ? '杆还没挨打。量一下敲击点到支点的距离。' : 'Before impact. Measure the distance from the pivot to the strike.';
    if (!a.J)
        return zh ? '没有敲击冲量，支点不用补冲量，杆也不转。' : 'Without an applied impulse the pivot supplies none and the rod stays still.';
    if (!a.reaction)
        return zh ? `打击中心在 ${point} cm，敲击冲量刚好等于质心动量的增量。支点冲量为零，转起来后仍须提供向心力。` :
            `At ${point} cm the hit alone gives the change in total momentum. The pivot impulse vanishes. The pivot still supplies centripetal force during rotation.`;
    return zh ? `绕 O 的角冲量为 ${moment} N·m·s。转速确定质心的动量增量，扣掉敲击冲量，支点还给杆 ${push} N·s。打击中心在 ${point} cm。` :
        `Angular impulse about O is ${moment} N·m·s. Rotation fixes the change in total momentum. Subtract the hit to find ${push} N·s from the pivot. The center of percussion is at ${point} cm.`;
}
export const strikepivot = lab({
    title: ['打击中心与支点冲量', 'Center of percussion'],
    cue: /打击中心|撞击中心|打击点.{0,12}(?:支点|转轴|冲量)|(?:铰链|支点|转轴|轴承)(?:的)?冲量|(?:冲量|敲击).{0,10}(?:刚杆|细杆|支点)|cent(?:er|re) of percussion|pivot impulse|percussion point|striking a pivoted rod/i,
    why: ['敲在质心上，支点就不会受冲击吗？', 'Does striking the center of mass spare the pivot?'],
    controls: [{ ...ctl('hit', '击点距支点', 'Distance from pivot', 0, 120, 60, 2, 'cm'), crossing: p => percussion(p).sweet },
        ctl('kick', '敲击冲量', 'Strike impulse', -3, 3, 2, .1, 'N·s'), ctl('mass', '匀杆质量', 'Uniform rod mass', 1, 6, 3, .1, 'kg'),
        ctl('tip', '端部配重', 'Tip mass', 0, 3, 0, .1, 'kg')],
    duration: .86, speed: .14, compare: p => ({ ...p, hit: Math.abs(p.hit - percussion(p).sweet) < 1e-10 ? 60 : percussion(p).sweet }),
    fields: [['pivot', '支点给杆的冲量', 'Impulse from pivot', 'N·s', 5], ['momentum', '刚受击后的总动量 x 分量', 'Total x momentum just after impact', 'kg·m/s', 5],
        ['angular', '对 O 的角冲量', 'Angular impulse about O', 'N·m·s', 5], ['rate', '角速度', 'Angular speed with sign', 'rad/s', 5],
        ['center', '质心距 O', 'Center of mass from O', 'cm', 5], ['point', '打击中心距 O', 'Center of percussion from O', 'cm', 5],
        ['inertia', '对 O 的转动惯量', 'Inertia about O', 'kg·m²', 6], ['bearing', '转动中支点力的大小', 'Radial pivot force', 'N', 5],
        ['energy', '转动动能', 'Rotational kinetic energy', 'J', 5], ['angle', '转角', 'Turn angle', '°', 5]],
    inline: ['pivot', 'center', 'bearing', 'rate', 'momentum', 'point'],
    data: (p, t) => { const a = strikeAt(p, t); return [a.reaction, a.px, a.J * a.hit, a.rate, 100 * a.cm, a.sweet, a.I, a.bearing, a.energy, a.theta * 180 / Math.PI]; },
    marks: () => [stop('start', '敲击前', 'Before impact', 0), stop('impact', '冲量结束', 'Just struck', strikeClock),
        stop('turn', '击后 0.4 秒', '0.4 s later', .46), stop('later', '击后 0.8 秒', '0.8 s later', .86)],
    frame: (_, t, zh) => t < strikeClock ? (zh ? '击前 ' : 'Before ') + digits(1000 * (strikeClock - t), 4) + ' ms' :
        (zh ? '击后 ' : 'After ') + digits(1000 * (t - strikeClock), 4) + ' ms',
    given: (p, zh) => zh ? `水平桌面上有长 120 cm、质量 ${p.mass} kg 的匀杆，绕一端 O 转动。末端另有 ${p.tip} kg。距 O ${p.hit} cm 处给垂直于杆的冲量 ${p.kick} N·s，向右为正。` :
        `Uniform 120 cm, ${p.mass} kg rod on a horizontal table pivoted at O with ${p.tip} kg added at the tip. Strike at ${p.hit} cm with a transverse impulse of ${p.kick} N·s. Right is positive.`,
    hint: ['沿虚杆拖击点，观察支点冲量的正负。再给杆端加配重，点打击中心。', 'Slide the strike along the original rod. Check the sign of the pivot impulse. Add a tip mass and tap the percussion point.'],
    note: explain, feedback: explain,
    assume: ['水平光滑桌面，匀质刚性细杆，末端配重为质点。支点固定且无摩擦。敲击很短，初始静止，冲量垂直于杆。向右、逆时针为正。', 'Level frictionless table, thin uniform rod and point load at the tip. Ideal fixed pivot. Instantaneous transverse impulse from rest. Right and counterclockwise are positive.'],
    caption: ['俯视。橙色支点冲量和红色敲击冲量保留在击中姿态。黑白点随质心运动，蓝箭头指速度方向，绿箭头指向心方向。', 'Top view. Orange pivot and red strike impulses stay in the impact frame. At the split center-of-mass mark, blue shows velocity direction and green points inward.'],
    math: [tex `I_O=(m/3+M)L^2,\quad d=\frac{m/2+M}{m+M}L`,
        tex `I_O\omega=Jh,\quad J_O=(m+M)d\omega-J`, tex `h_* = \frac{I_O}{(m+M)d}`],
    forecast: { at: 'impact', direct: true, label: '支点给杆的冲量', en: 'Impulse from pivot', unit: 'N·s', scale: pivotScale,
        read: (p, t) => strikeAt(p, t).reaction, explain },
    source: 'Duke Physics 181 Final Solutions, p. 5, center of percussion · UCSB demonstration 28.38.',
});
//# sourceMappingURL=fieldlab-percussion.js.map