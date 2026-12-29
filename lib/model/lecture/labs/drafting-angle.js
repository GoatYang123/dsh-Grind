import { ctl, fmt, lab, pick, stop, tex } from './lab-kit.js';
import { block, cylinder } from './drafting-solid.js';
/** 第一角法。由左向右看时，图纸的右向是实体的 −y，前缘在图的右手边。 */
export function bracket(p) {
    const length = 80, depth = 60, thick = 16, bevel = 5;
    const lug = { x: 21, z: 36, r: 15, bore: 8, front: 34, back: 50 };
    const bore = { u: p.edge, v: p.front, r: p.dia / 2, id: 0 };
    const eye = { u: lug.x, v: lug.z, r: lug.bore, id: 1 };
    const plate = block(2, [0, 0, 0], [length, depth, thick], 2, 'enamel', bore, bevel);
    const neck = block(1, [lug.x - lug.r, lug.front, thick], [lug.x + lug.r, lug.back, lug.z], 1, 'enamel', eye);
    const cap = cylinder(1, lug.front, lug.back, lug.x, lug.z, lug.r, 1, 'enamel', eye);
    const solid = { pieces: [plate, neck, cap] };
    return { solid, length, depth, thick, bevel, lug, bore, height: lug.z + lug.r, side: depth - bore.v };
}
function explain(p, _t, zh) {
    const { depth, bore, side } = bracket(p);
    return zh ? `从左看，前缘落在右边。底孔轴距右边 ${fmt(bore.v)} mm，距左边 ${depth} − ${fmt(bore.v)} = ${fmt(side)} mm。` :
        `The front edge is on the right in the left view. The vertical axis is ${fmt(bore.v)} mm from the right, hence ${depth} − ${fmt(bore.v)} = ${fmt(side)} mm from the left.`;
}
function note(p, t, zh) {
    if (p.feature === 1)
        return zh ? '耳孔朝前。从正面能看到圆口，俯视图和左视图只能看见表示孔壁的两条虚线。' :
            'The eye faces forward. Its circular opening is visible from the front. Two dashed lines locate its walls in each of the other views.';
    if (p.feature === 2)
        return zh ? '底座长 80、宽 60、厚 16 mm。看左视图与主视图的上下边，再对照俯视图的前后边。' :
            'The base measures 80 × 60 × 16 mm. Match its height in the front and left views, and its depth in the top and left views.';
    return explain(p, t, zh);
}
export const firstangle = lab({
    cue: /从(?:左|上)[侧面边方]?看.{0,15}(?:底孔|虚线|耳孔|主视图|左视图|俯视图)|^(?:工程制图|机械制图|engineering drawing|mechanical drawing)$|第一角(?:法|投影)|三视图|主俯左|(?:主视图|左视图|俯视图).{0,18}(?:孔|投影|虚线|台阶|对正|视图)|长对正|宽相等.{0,8}高平齐|(?:机械|工程)制图.{0,12}(?:视图|投影|虚线|读图|入门)|first[- ]angle|(?:orthographic|multiview) (?:projection|views?|drawing)|three[- ]view drawing|(?:hidden lines?|left[- ]side view).{0,16}(?:drawing|view|hole)/i,
    title: ['第一角法三视图', 'First-angle views'],
    why: ['底孔靠前，从左看，孔轴落在哪一边？', 'Which side is the front edge on in a left view?'],
    controls: [ctl('front', '底孔轴距前缘', 'Axis from front', 12, 48, 18, 1, 'mm'),
        ctl('edge', '底孔轴距左端', 'Axis from left end', 48, 68, 56, 1, 'mm'),
        ctl('dia', '底孔直径', 'Vertical bore diameter', 10, 20, 16, 1, 'mm'),
        pick('feature', '追踪特征', 'Track feature', [['底孔', 'Base hole'], ['耳孔', 'Eye'], ['底座', 'Base']])],
    duration: 4, speed: .64, compare: ['front', 18, 42],
    fields: [['side', '左视图孔轴距图左边', 'Axis from left of side view', 'mm'],
        ['front', '底孔轴距前缘', 'Axis from front', 'mm'], ['edge', '底孔轴距左端', 'Axis from left end', 'mm'],
        ['dia', '底孔直径', 'Base hole diameter', 'mm'], ['height', '总高', 'Overall height', 'mm'], ['eye', '耳孔直径', 'Eye diameter', 'mm']],
    inline: ['side', 'front', 'edge', 'eye'],
    data: p => { const b = bracket(p); return [b.side, b.bore.v, b.bore.u, 2 * b.bore.r, b.height, 2 * b.lug.bore]; },
    marks: () => [stop('start', '斜看支座', 'Oblique', 0), stop('front', '正对前面', 'Front', 1),
        stop('top', '从上往下', 'Top', 2), stop('left', '从左往右', 'Left', 3), stop('end', '回看支座', 'Return', 4)],
    frame: (_p, t, zh) => [zh ? '斜看' : 'Oblique', zh ? '主视' : 'Front', zh ? '俯视' : 'Top', zh ? '左视' : 'Left', zh ? '斜看' : 'Oblique'][t] ?? (zh ? '转动视角' : 'Turning'),
    given: (p, zh) => zh ? `底座 80 × 60 × 16 mm。竖直底孔 ⌀${fmt(p.dia)}，轴距左端 ${fmt(p.edge)}、距前缘 ${fmt(p.front)} mm。按第一角法作图。` :
        `First angle. Base 80 × 60 × 16 mm. The vertical ⌀${fmt(p.dia)} hole is ${fmt(p.edge)} mm from the left end and ${fmt(p.front)} mm from the front.`,
    hint: ['拖实体转动，双指缩放，点耳孔追踪虚线。拖俯视图的底孔，沿折线找它在左视图的位置。', 'Drag to orbit, pinch to zoom. Tap the eye to trace its hidden edges. Drag the hole in the top view and follow the bend to the left view.'],
    caption: ['第一角法 · 尺寸单位 mm。粗实线是可见轮廓，虚线是被挡住的轮廓。', 'First angle · mm. F marks the front. Dashes show hidden edges.'],
    assume: ['主视沿 +y，俯视沿 −z，左视沿 +x。底座前缘为 y = 0。三张图同一比例。转动只改变观察位置，导线和颜色用于追踪特征。', 'Front looks along +y, top along −z and left along +x. Front edge at y = 0. Same scale on the sheet. Orbit changes only the observer. Guides and color trace features.'],
    note, feedback: note,
    math: [tex `(x,y,z)\mapsto (x,z),\ (x,y),\ (D-y,z)`, tex `D=60\,\mathrm{mm}`],
    forecast: { at: 'left', direct: true, label: '左视图中孔轴距图左边', en: 'Axis from the left of the side view', unit: 'mm',
        scale: () => ({ min: 0, max: 60, step: 1, start: 30 }), read: p => bracket(p).side, explain },
    source: 'General Draughting sec. 3.6, Principles of visualisation · EngineeringTechnology.org, First-Angle Projection.',
});
//# sourceMappingURL=drafting-angle.js.map