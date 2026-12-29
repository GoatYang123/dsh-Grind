import { digits, niceTop } from '../physics/controls.js';
import { clamp, ctl, lab, pick, stop, tex } from './lab-kit.js';
export const brakeEnd = 2, startX = 1;
// 回路正向为逆时针，右边的导体棒向上为正。B > 0 指向纸面外。各开关状态从 t=0 分别重算。
export function rodAt(p, t) {
    const m = p.mass, R = p.resistance, L = p.length, v0 = p.speed, B = p.field / 1000, open = !!p.open;
    const damping = open ? 0 : (B * L) ** 2 / (m * R);
    const v = v0 * Math.exp(-damping * t), travel = damping ? v0 * (-Math.expm1(-damping * t)) / damping : v0 * t;
    const x = startX + travel, flux = B * L * x, emf = -B * L * v, I = open ? 0 : emf / R, F = I * L * B;
    const initial = m * v0 ** 2 / 2, kinetic = m * v ** 2 / 2, heat = initial * (-Math.expm1(-2 * damping * t)), power = I * I * R;
    return { m, R, L, v0, B, open, damping, v, travel, x, flux, emf, I, F, initial, kinetic, heat, power };
}
export function rodTime(p, where) {
    const end = rodAt(p, brakeEnd);
    if (end.v0 === 0 || where <= startX)
        return 0;
    if (where >= end.x)
        return brakeEnd;
    const delta = (where - startX) / end.v0;
    return clamp(end.damping ? -Math.log1p(-end.damping * delta) / end.damping : delta, 0, brakeEnd);
}
export function brakeScale(p) {
    const max = niceTop(Math.abs(p.field / 1000 * p.length * p.speed / p.resistance));
    return { min: -max, max, step: max / 200, start: 0 };
}
function explain(p, t, zh) {
    const a = rodAt(p, t), E = digits(a.emf, 5), I = digits(a.I, 5), Q = digits(a.heat, 5);
    if (!a.v0 || !a.B)
        return zh ? '磁通量不再随时间改变，动生电动势、电流和磁力都为零，棒的速度保持不变。' :
            'The flux stays constant, so motional emf, current and magnetic force vanish. The rod keeps its velocity.';
    if (a.open)
        return zh ? `棒上仍有 ${E} V 动生电动势。开路使电流为零，棒保持原速，不发热。` :
            `The rod still develops a motional emf of ${E} V. With the circuit open no current flows. Its speed stays constant and no heat is produced.`;
    const dir = zh ? (a.I > 0 ? '逆时针' : '顺时针') : (a.I > 0 ? 'counterclockwise' : 'clockwise');
    return zh ? `动生电动势 ${E} V，电流 ${I} A（${dir}）。棒上安培力向左，已把 ${Q} J 动能转成焦耳热。` :
        `The motional emf is ${E} V. The current is ${I} A (${dir}). The leftward magnetic force has converted ${Q} J of kinetic energy into Joule heat.`;
}
export const lenzbrake = lab({
    title: ['楞次定律与磁制动', 'Lenz’s law and magnetic braking'],
    cue: /磁制动|感应制动|电磁阻尼|动生电动势|(?:导体棒|金属棒).{0,12}(?:导轨|感应电流|磁场)|(?:导轨|楞次定律).{0,10}(?:导体棒|金属棒|磁制动)|magnetic braking|motional emf|sliding (?:conducting )?(?:bar|rod)|magnetic damping/i,
    why: ['把磁场反向，磁制动力也会反向吗？', 'Will reversing the field reverse the braking force?'],
    controls: [pick('open', '回路状态', 'Circuit', [['闭路', 'Closed'], ['开路', 'Open']]),
        ctl('field', '垂直磁场 Bz', 'Normal field Bz', -1000, 1000, 1000, 50, 'mT'),
        ctl('resistance', '电阻', 'Resistance', 1, 5, 2, .25, 'Ω'), ctl('mass', '棒的质量', 'Mass of rod', .25, 1, .5, .05, 'kg'),
        ctl('length', '两轨间距', 'Rail separation', .5, 1.5, 1, .05, 'm'), ctl('speed', '初始速度', 'Initial speed', 0, 3, 2, .1, 'm/s')],
    duration: brakeEnd, speed: .32, compare: ['open', 0, 1],
    fields: [['current', '感应电流', 'Induced current', 'A', 5], ['emf', '动生电动势', 'Motional emf', 'V', 5],
        ['force', '安培力 Fx', 'Magnetic force Fx', 'N', 5], ['velocity', '棒速', 'Speed of rod', 'm/s', 5],
        ['position', '棒距左端', 'Rod from left end', 'm', 5], ['flux', '磁通量', 'Magnetic flux', 'Wb', 5],
        ['heat', '累计焦耳热', 'Joule heat', 'J', 5], ['kinetic', '棒的动能', 'Kinetic energy', 'J', 5],
        ['power', '发热功率', 'Heating power', 'W', 5], ['rate', '速度衰减率', 'Velocity decay rate', 's⁻¹', 5]],
    inline: ['current', 'emf', 'force', 'velocity', 'heat', 'kinetic'],
    data: (p, t) => { const a = rodAt(p, t); return [a.I, a.emf, a.F, a.v, a.x, a.flux, a.heat, a.kinetic, a.power, a.damping]; },
    marks: () => [stop('start', '释放', 'Release', 0), stop('early', '0.5 秒', '0.5 s', .5),
        stop('one', '1 秒', '1 s', 1), stop('end', '2 秒', '2 s', brakeEnd)],
    frame: (_, t) => digits(t, 5) + ' s',
    given: (p, zh) => zh ? `水平光滑导轨间距 ${p.length} m，左端接 ${p.resistance} Ω 电阻，全程${p.open ? '开路' : '闭路'}。${p.mass} kg 的棒从距左端 1 m 处以 ${p.speed} m/s 向右自由滑行，Bz = ${p.field} mT，向纸外为正。` :
        `Smooth horizontal rails ${p.length} m apart with a ${p.resistance} Ω resistor at the left. Circuit ${p.open ? 'open' : 'closed'} throughout. A ${p.mass} kg rod starts 1 m from the left at ${p.speed} m/s to the right. Bz = ${p.field} mT, out positive.`,
    hint: ['拖棒回看，点开关或反转 B。切换条件按新题从头计算，比较同一时刻。', 'Drag the rod to scrub time. Tap the switch or reverse B. Compare separate runs at the same time.'],
    note: explain, feedback: explain,
    assume: ['匀强恒定外磁场，导棒与导轨电阻、摩擦、自感均忽略。无外力牵引。向纸外为正，逆时针电流为正。开关和场向分别在释放前设定。', 'Constant uniform external field. Negligible rail and rod resistance, friction and self-inductance. No applied drive. Positive is out of the page and counterclockwise. Circuit and field are set before release.'],
    caption: ['俯视。圈点表示磁场向外，圈叉向内。绿箭头标电流方向。红箭头是安培力，蓝箭头是速度。横纵方向分别定标，棒与接头放大。', 'Top view. Dots in circles point out of the page and crosses in. Green shows current direction, red magnetic force, blue velocity. Separate horizontal and vertical scales. Rod and contacts enlarged.'],
    math: [tex `\mathcal E=-B\ell v,\qquad F_x=I\ell B`,
        tex `\text{closed:}\quad I=\mathcal E/R,\quad v=v_0e^{-B^2\ell^2t/(mR)}`,
        tex `Q_{\rm J}=\tfrac12m(v_0^2-v^2)`],
    forecast: { at: 'one', direct: true, label: '1 秒后的感应电流', en: 'Induced current at 1 s', unit: 'A', scale: brakeScale,
        read: (p, t) => rodAt(p, t).I, explain },
    source: 'OpenStax University Physics Vol. 2, sections 13.2 and 13.3, Lenz’s law and motional emf.',
});
//# sourceMappingURL=fieldlab-brake.js.map