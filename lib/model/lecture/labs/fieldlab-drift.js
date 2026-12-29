import { digits, niceTop } from '../physics/controls.js';
import { ctl, lab, pick, stop, tex } from './lab-kit.js';
const cycle = 2 * Math.PI;
export const guideSpeed = (p) => p.electric / (p.pole ? -p.field : p.field);
export const orbitTime = (p) => cycle * p.factor / (1e5 * p.field);
export function driftScale(p) {
    const max = niceTop(Math.max(40, Math.abs(p.vx) + 2 * Math.abs(guideSpeed(p))));
    return { min: -max, max, step: max / 200, start: 0 };
}
// 时间 s，位置 cm，速度 km/s，力 aN。均匀场下的导引中心随 E×B 漂移，沿磁场分量匀速。
// 令 θ 带电荷和磁场的符号。越过演示周期后只约化三角函数，不截断位置或漂移。
export function driftAt(p, t) {
    const B = p.pole ? -p.field : p.field, E = p.electric, q = p.charge ? -1 : 1, factor = p.factor, vz = p.vz;
    const omega = 1e5 * q * B / factor, T = orbitTime(p), u = guideSpeed(p), v = p.vx;
    const diff = Math.abs(v - u) <= 4 * Number.EPSILON * Math.max(Math.abs(u), Math.abs(v)) ? 0 : v - u;
    const turns = t / T, quadrants = turns * 4, k = Math.round(quadrants);
    const exact = Math.abs(k - quadrants) <= 8 * Number.EPSILON * Math.max(1, quadrants);
    const theta = (turns % 1) * cycle, orientation = Math.sign(omega);
    const s = orientation * (exact ? [0, 1, 0, -1][k % 4] : Math.sin(theta));
    const c = exact ? [1, 0, -1, 0][k % 4] : Math.cos(theta);
    const cm1 = exact ? c - 1 : -2 * Math.sin(theta / 2) ** 2;
    const r = 1e5 * diff / omega, gx = 1e5 * u * t, gy = -r;
    const x = gx + r * s, y = r * cm1, z = 1e5 * vz * t;
    const vx = c === 1 ? v : u + diff * c, vy = -diff * s;
    const Fe = .16 * q * E, Fbx = .16 * q * B * vy, Fy = -.16 * q * B * diff * c, Fby = diff ? -.16 * q * B * vx : -Fe;
    const work = .01 * Fe * y, speed = Math.hypot(vx, vy, vz);
    return { B, E, q, factor, T, omega, u, diff, vz, turns, x, y, z, vx, vy, gx, gy, r, radius: Math.abs(r),
        Fe, Fbx, Fby, Fy, work, speed, force: Math.hypot(Fbx, Fy), kinetic: .0008 * factor * speed ** 2 };
}
function explain(p, t, zh) {
    const a = driftAt(p, t), v = digits(a.u, 5), instant = digits(a.vx, 5);
    if (!a.diff)
        return zh ? '初始横向速度恰好等于 E/B。电场力和磁场力始终相抵，粒子保持原速度。' :
            'Initial vx equals E/B. The electric and magnetic forces cancel throughout, so the velocity stays constant.';
    if (!a.E)
        return zh ? '电场为零，导引中心没有横向漂移。沿 z 的运动仍保持原速度。' :
            'With no electric field the guiding center has no transverse drift. Motion along z keeps its initial velocity.';
    return zh ? `导引中心沿 x 的漂移速度为 ${v} km/s，此刻粒子自身的 vx 为 ${instant} km/s。电荷反号会反转回旋方向，E × B 的方向不变。` :
        `The guiding center drifts at ${v} km/s along x. The particle now has vx = ${instant} km/s. Reversing the charge reverses the gyration but leaves the E × B direction unchanged.`;
}
export const crossdrift = lab({
    title: ['正交电磁场漂移', 'Crossed fields'],
    cue: /正交电磁场|交叉电磁场|电磁场.{0,5}(?:漂移|速度选择)|(?:导引中心|E\s*[×x]\s*B).{0,8}(?:漂移|drift)|速度选择器|crossed (?:electric and magnetic )?fields|velocity selector|guiding cent(?:er|re) drift/i,
    why: ['正负粒子回旋方向相反，导引中心的漂移也相反吗？', 'Do opposite charges also drift in opposite directions?'],
    controls: [pick('charge', '电荷符号', 'Charge', [['正电', 'Positive'], ['负电', 'Negative']], 1),
        ctl('electric', '电场 Ey', 'Electric field Ey', -40, 40, 20, 1, 'V/m'),
        ctl('field', '磁场大小', 'Field magnitude', 1, 5, 2, .25, 'mT'), pick('pole', '磁场方向', 'Field direction', [['+z', '+z'], ['−z', '−z']]),
        { ...ctl('vx', '初速度 vx', 'Initial vx', -40, 40, 0, 1, 'km/s'), crossing: guideSpeed },
        ctl('vz', '初速度 vz', 'Initial vz', -15, 15, 4, .5, 'km/s'), ctl('factor', '质量倍数', 'Mass multiplier', 1, 2, 1, .1),
        ctl('yaw', '观察方位角', 'Camera azimuth', -180, 180, 28, 4, '°'), ctl('tilt', '观察仰角', 'Camera elevation', -90, 90, 52, 2, '°')],
    duration: orbitTime, speed: 5e-6, sharedEnd: true, compare: ['charge', 0, 1],
    fields: [['drift', '导引中心漂移速度 ux', 'Guiding center drift ux', 'km/s', 5],
        ['instant', '粒子此刻的 vx', 'Instantaneous vx', 'km/s', 5], ['vertical', '粒子此刻的 vy', 'Instantaneous vy', 'km/s', 5],
        ['distance', '粒子位置 x', 'Particle x', 'cm', 5], ['displacement', '粒子位置 y', 'Particle y', 'cm', 5], ['height', '粒子位置 z', 'Particle z', 'cm', 5],
        ['period', '回旋周期', 'Gyroperiod', 'μs', 5], ['gyroradius', '回旋半径', 'Gyroradius', 'cm', 5],
        ['electricforce', '电场力 y 分量', 'Electric force along y', 'aN', 5], ['magneticy', '磁场力 y 分量', 'Magnetic force along y', 'aN', 5],
        ['magneticx', '磁场力 x 分量', 'Magnetic force along x', 'aN', 5], ['force', '合力大小', 'Net force magnitude', 'aN', 5],
        ['work', '电场力做功', 'Work by electric force', 'aJ', 5], ['energy', '动能', 'Kinetic energy', 'aJ', 5]],
    inline: ['drift', 'instant', 'force', 'height'],
    data: (p, t) => { const a = driftAt(p, t); return [a.u, a.vx, a.vy, a.x, a.y, a.z, 1e6 * a.T, a.radius, a.Fe, a.Fby, a.Fbx, a.force, a.work, a.kinetic]; },
    marks: (p, end) => [stop('start', '入场', 'Entry', 0), stop('quarter', '四分之一周期', 'Quarter period', end / 4),
        stop('half', '半周期', 'Half period', end / 2), stop('period', '一个周期', 'One period', end)],
    frame: (p, t, zh) => digits(1e6 * t, 5) + ' μs · ' + digits(t / orbitTime(p), 4) + (zh ? ' 周期' : ' T'),
    given: (p, zh) => zh ? `匀强场 Ey = ${p.electric} V/m，Bz = ${p.pole ? '-' : ''}${p.field} mT。粒子带${p.charge ? '负' : '正'}电，|q|/m = 10⁸ / ${p.factor} C/kg，从原点以 (${p.vx}, 0, ${p.vz}) km/s 入场。` :
        `Uniform Ey = ${p.electric} V/m, Bz = ${p.pole ? '-' : ''}${p.field} mT. A ${p.charge ? 'negative' : 'positive'} particle with |q|/m = 10⁸ / ${p.factor} C/kg enters at the origin with velocity (${p.vx}, 0, ${p.vz}) km/s.`,
    hint: ['拖轨迹转视角，拖时间点看受力。切换电荷，再点速度选择。', 'Drag the orbit to rotate and scrub time to inspect the forces. Flip the charge and try velocity selection.'],
    note: explain, feedback: explain,
    assume: ['均匀恒定的正交电磁场，非相对论，无碰撞。理想粒子 |q| = 1.6 × 10⁻¹⁹ C，基准质量 1.6 × 10⁻²⁷ kg。初始 vy = 0，Bz 非零。', 'Uniform steady crossed fields, nonrelativistic motion, no collisions. Ideal particle with |q| = 1.6 × 10⁻¹⁹ C, reference mass 1.6 × 10⁻²⁷ kg, initial vy = 0 and nonzero Bz.'],
    caption: ['蓝线为粒子轨迹，绿虚线为导引中心轨迹，灰圈在当前高度，浅色虚线投影到 xy 面。金、蓝短箭头分别指电场和磁场方向。右图从 +z 俯视，近共线的力平移错开。', 'Blue traces the particle and dashed green its guiding center. The gray ring is at the current height, with a faint dashed projection of the path in xy. Short gold and blue arrows show E and B. The force diagram looks down from +z and offsets nearly collinear forces.'],
    math: [tex `\mathbf F=q(\mathbf E+\mathbf v\times\mathbf B)`,
        tex `\mathbf u=\frac{\mathbf E\times\mathbf B}{B^2},\quad u_x=E_y/B_z`,
        tex `\Omega=\frac{qB_z}{m},\quad v_x=u_x+(v_{0x}-u_x)\cos(\Omega t)`],
    forecast: { at: 'period', direct: true, label: '导引中心的漂移速度 ux', en: 'Drift velocity ux', unit: 'km/s', scale: driftScale,
        read: p => guideSpeed(p), explain },
    source: 'MIT 22.611J Introduction to Plasma Physics I, chapter 2, equation 2.17 and figure 2.3. NASA SVS 4265, E × B drift.',
});
//# sourceMappingURL=fieldlab-drift.js.map