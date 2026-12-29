import { clamp, ctl, fmt, lab, pick, stop, tex } from './lab-kit.js';
import { block, cylinder } from './drafting-solid.js';
/** A vertical through bore with a counterbore as deep as its round boss.
 * The observer looks from the front (+y). Only y >= d survives the cut. */
export const travel = 5;
const start = -26;
export const halfChord = (r, d) => Math.sqrt(Math.max(0, (r - Math.abs(d)) * (r + Math.abs(d))));
const instant = (offset, d) => travel * (d - start) / (offset - start);
function crossings(p) {
    const r = p.dia / 2, R = p.seat / 2;
    return [-22, -R, -r, 0, r, R, 22].map((d, i) => ({ d, i, t: instant(p.offset, d) }))
        .filter(m => m.d < p.offset);
}
function plane(p, t) {
    const end = p.offset;
    if (t <= 0)
        return start;
    if (t >= travel)
        return end;
    // An exact keyframe gets the actual radius, including decimal radii. No
    // tolerance band: a neighboring plane still cuts a positive chord on entry.
    const stop = crossings(p).find(m => t === m.t);
    return stop?.d ?? start + (end - start) * clamp(t / travel);
}
export function sectionAt(p, t) {
    const length = 72, depth = 56, h = 24, step = 12, boss = 22, d = plane(p, t);
    const r = p.dia / 2, R = p.seat / 2;
    const foot = block(2, [-length / 2, -depth / 2, 0], [length / 2, depth / 2, h], 2, 'enamel', { u: 0, v: 0, r, id: 0 });
    const hub = cylinder(2, h, h + step, 0, 0, boss, 2, 'enamel', { u: 0, v: 0, r: R, id: 1 });
    const pieces = [foot, hub];
    const solid = { pieces, cut: { y: d, x0: -length / 2 - 4, x1: length / 2 + 4, z0: -4, z1: h + step + 4 } };
    const small = halfChord(r, d), large = halfChord(R, d), face = halfChord(boss, d);
    // The rear silhouette may be wider than the actual section. Its excess is never hatched.
    const rear = d <= 0 ? boss : face;
    const area = (length - 2 * small) * h + 2 * (face - large) * step;
    return { solid, d, r, R, small, large, face, rear, area, length, depth, h, step, boss };
}
function state({ r, d }, zh) {
    const a = Math.abs(d);
    if (a > r)
        return zh ? '未切到小孔' : 'Outside bore';
    if (a === r)
        return zh ? '与小孔相切' : 'Tangent to bore';
    return d === 0 ? (zh ? '过孔轴' : 'On axis') : (zh ? '偏心相交' : 'Off axis');
}
function explain(p, t, zh) {
    const c = sectionAt(p, t), a = Math.abs(c.d), r = fmt(c.r);
    if (a > c.r)
        return zh ? `剖切面离孔轴 ${fmt(a)} mm，超过小孔半径 ${r} mm。小孔没有切口。` :
            `The plane is ${fmt(a)} mm from the axis, beyond the ${r} mm bore radius. It misses the bore.`;
    if (a === c.r)
        return zh ? `偏距恰等于小孔半径 ${r} mm，只沿一条母线接触，开口宽为零。` :
            `The offset equals the ${r} mm radius. The plane touches one generator of the bore, so the opening has zero width.`;
    if (c.d === 0)
        return zh ? `剖切面过轴。弦穿过圆心，开口宽就是直径 ${fmt(2 * c.r)} mm。` :
            `The plane passes through the axis. The chord is a diameter, ${fmt(2 * c.r)} mm.`;
    return zh ? `小孔半径 ${r} mm，偏距 ${fmt(a)} mm。半弦长 ${fmt(c.small)} mm，开口宽 ${fmt(2 * c.small)} mm。` :
        `Radius ${r} mm, offset ${fmt(a)} mm. The half-chord measures ${fmt(c.small)} mm, so the opening spans ${fmt(2 * c.small)} mm.`;
}
function describe(p, t, zh) {
    const c = sectionAt(p, t);
    if (p.mode === 1)
        return zh ? `只画 A–A 切到的材料，合计 ${fmt(c.area, 2)} mm²。孔内和切面后方都不画剖面线。` :
            `Only material on A–A is shown, ${fmt(c.area, 2)} mm². No hatching in the holes or behind the plane.`;
    if (c.d <= -c.boss)
        return zh ? '剖切面还在凸台前方。凸台留在后面，看得见轮廓，不能给它画剖面线。' :
            'The plane is in front of the boss. Its outline is visible beyond the plane, so leave it unhatched.';
    if (p.feature === 1)
        return zh ? `上孔直径 ${fmt(c.R * 2)} mm，此处开口宽 ${fmt(2 * c.large)} mm。上下两个圆共轴，偏距相同。` :
            `The counterbore is ${fmt(c.R * 2)} mm in diameter. Its opening here is ${fmt(2 * c.large)} mm. Both bores share one axis and offset.`;
    return explain(p, t, zh);
}
export const sectioncut = lab({
    cue: /剖切面|剖面线|剖视图|全剖视|移出断面|剖切.{0,15}(?:圆孔|通孔|沉孔|开口|材料|截面)|(?:制图|机械|剖视).{0,10}断面图|sectional view|(?:cutting|section) plane|section (?:lining|view|hatching)|(?:counterbore|engineering drawing).{0,15}section/i,
    title: ['移动剖切面', 'Moving a section plane'],
    why: ['孔径没变，为什么剖开的口越来越窄？', 'Why does the opening narrow at a fixed diameter?'],
    controls: [
        { ...ctl('offset', '剖切终点 d，向后为正', 'Final cut d, positive to rear', -25, 25, -6, .5, 'mm'), crossing: p => -p.dia / 2 },
        ctl('dia', '小孔直径', 'Bore diameter', 12, 24, 20, 1, 'mm'),
        ctl('seat', '沉孔直径', 'Counterbore diameter', 28, 36, 32, 1, 'mm'),
        pick('mode', '图样', 'Drawing', [['剖视图', 'Section view'], ['断面图', 'Cut face only']]),
        pick('feature', '追踪', 'Follow', [['小孔', 'Bore'], ['沉孔', 'Counterbore'], ['材料', 'Stock']])
    ],
    duration: travel, speed: .8, compare: ['offset', -6, 0],
    fields: [['opening', '小孔开口宽', 'Bore opening', 'mm', 4], ['counter', '沉孔开口宽', 'Counterbore opening', 'mm', 4],
        ['position', '剖切位置 d', 'Plane position d', 'mm', 4], ['area', '切到的材料面积', 'Area cut in solid', 'mm²', 3],
        ['state', '剖面与小孔', 'Bore intersection']],
    inline: ['opening', 'counter', 'position', 'area', 'state'],
    data: (p, t, zh) => { const c = sectionAt(p, t); return [2 * c.small, 2 * c.large, c.d, c.area, state(c, zh)]; },
    marks: p => [stop('start', '凸台前', 'Before boss', 0), ...crossings(p).map(({ i, t }) => stop(['boss', 'wide', 'tangent', 'axis', 'far', 'rim', 'past'][i], ['碰到凸台', '碰到沉孔', '小孔相切', '过孔轴', '离开小孔', '离开沉孔', '移出凸台'][i], ['Touch boss', 'Touch recess', 'Tangent', 'On axis', 'Exit bore', 'Exit recess', 'Exit boss'][i], t)),
        stop('end', '给定剖面', 'Target', travel)],
    frame: (p, t) => 'd = ' + fmt(plane(p, t), 2) + ' mm',
    hint: ['上下拖俯视图里的 A–A 线。移过孔轴，看三维切面与图上的开口一起收窄。再切换剖视图和断面图。', 'Slide A–A up or down in the top view. Move past the axis and watch the opening narrow in both views. Toggle the cut face alone.'],
    given: (p, zh) => zh ? `同轴小通孔 ⌀${fmt(p.dia)}，上部沉孔 ⌀${fmt(p.seat)}。剖切面 A–A 的终点 d = ${fmt(p.offset)} mm，以孔轴为零，向后为正。` :
        `Through bore ⌀${fmt(p.dia)}, concentric counterbore ⌀${fmt(p.seat)}. Plane A–A ends at d = ${fmt(p.offset)} mm relative to the axis, positive toward the rear.`,
    note: describe, feedback: describe,
    assume: ['单位 mm。底座 72 × 56 × 24，凸台 ⌀44 高 12，沉孔止于底座顶面。竖直平面由前往后平移，移去观察者一侧。开口宽指剖切面内的水平弦长，未切到或相切计零。', 'All dimensions in mm. Base 72 × 56 × 24, boss ⌀44 by 12 high. The recess ends flush with the base top. The plane moves rearward. Remove the near side and measure horizontal chords on the plane, zero outside or at tangency.'],
    caption: ['向后看 · 斜线只画在切到的材料上。d 以孔轴为零，向后为正。', 'Looking rearward · Hatching marks cut material. d is positive behind the axis.'],
    math: [tex `w=2\sqrt{\max(0,r^2-d^2)}`, tex `A=24(72-w)+12(w_{22}-w_R)`],
    forecast: { at: 'end', direct: true, label: '小孔在剖面内的开口宽', en: 'Bore opening on A–A', unit: 'mm',
        scale: () => ({ min: 0, max: 24, step: .5, start: 12 }), read: (p, t) => 2 * sectionAt(p, t).small, explain },
    source: 'Y. S. Suh, Engineering Graphics secs. 9.1–9.3 · EngineeringTechnology.org, Section Views.',
});
//# sourceMappingURL=drafting-section.js.map