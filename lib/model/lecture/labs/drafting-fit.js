import { clamp, ctl, fmt, lab, pick, stop, tex } from './lab-kit.js';
import { block, cylinder } from './drafting-solid.js';
export const closeTime = 4;
/** Signed slack in the entered decimal dimensions. No display rounding or
 * arbitrary tolerance decides which face makes contact. Lengths are 2–42 mm. */
export function slack(shoulder, ring, wheel) {
    const inputs = [shoulder, ring, wheel].map(n => String(n));
    const places = Math.max(...inputs.map(v => v.split('.')[1]?.length ?? 0));
    const units = (s) => { const [a = '', b = ''] = s.split('.'); return BigInt(a + b.padEnd(places, '0')); };
    return Number(units(inputs[0]) - units(inputs[1]) - units(inputs[2])) / 10 ** places;
}
function group(pieces) {
    return { id: pieces[0].id, pieces, from: pieces[0].from, to: pieces[pieces.length - 1].to };
}
/** Fixed stop face at x=0. A rigid axial push first meets either the shaft
 * shoulder or the roller rim. Any shortfall remains a real gap at the shoulder.
 * Explosion adds drawing distances along X only, without changing lengths. */
export function assemblyAt(p, t) {
    const L = p.shoulder, a = p.ring, b = p.wheel, tail = 12, head = 9;
    const reserve = slack(L, a, b);
    const play = Math.max(0, reserve), short = Math.max(0, -reserve);
    const open = 1 - clamp(t / closeTime), spacing = open * p.spread, move = play * p.push / 100;
    const miss = short + open * (L + tail) + 3 * spacing, shoulder = -miss || 0, root = shoulder - L;
    const left = spacing + move, right = spacing + play * (1 - p.push / 100);
    const wheelEnd = -right || 0, wheelStart = wheelEnd - b, ringEnd = wheelStart - left, ringStart = open ? ringEnd - a : root;
    const spindle = (x, y, r) => cylinder(0, x, y, 0, 0, r, 0, 'steel');
    const pulley = (x, y, r) => cylinder(0, x, y, 0, 0, r, 2, 'jade', { u: 0, v: 0, r: 9, id: 2 });
    const pin = group([
        spindle(root - head, root - head + 1.5, 14), spindle(root - head + 1.5, root - 1.5, 16),
        spindle(root - 1.5, root, 14), spindle(root, shoulder, 8), spindle(shoulder, shoulder + tail, 5)
    ]);
    const spacer = group([cylinder(0, ringStart, ringEnd, 0, 0, 14, 1, 'brass', { u: 0, v: 0, r: 9, id: 1 })]);
    const wheel = group([pulley(wheelStart, wheelStart + 5, 23), pulley(wheelStart + 5, wheelEnd - 5, 18), pulley(wheelEnd - 5, wheelEnd, 23)]);
    const plate = group([block(0, [0, -26, -26], [14, 26, 26], 3, 'enamel', { u: 0, v: 0, r: 5.5, id: 3 }, 5)]);
    const parts = [pin, spacer, wheel, plate];
    const solid = { pieces: parts.flatMap(c => c.pieces) };
    return { solid, parts, pin, spacer, wheel, plate, open, root, shoulder, left, right, reserve, play, miss, short, spacing };
}
export function fitStatus(p, t, zh) {
    const a = assemblyAt(p, t);
    if (a.open > 0)
        return zh ? '沿轴分开' : 'Exploded';
    if (a.short > 0)
        return zh ? '轴肩未到位' : 'Shoulder held off';
    return a.play > 0 ? (zh ? '轴肩到位' : 'Shoulder seated') : (zh ? '两处同时接触' : 'Both faces touch');
}
function reason(p, t, zh) {
    const { play, short } = assemblyAt(p, t);
    if (short > 0)
        return zh ? `定距环和槽轮叠起来比轴肩长 ${fmt(short)} mm。槽轮先碰到座板，轴肩还差 ${fmt(short)} mm，槽轮没有游隙。` :
            `The stack is ${fmt(short)} mm longer than the shoulder. The wheel hits the plate first. The shoulder stays ${fmt(short)} mm short and the wheel cannot slide.`;
    if (!play)
        return zh ? '环厚加轮宽恰好等于肩长。轮端和轴肩同时贴座，两端都没有游隙。' :
            'The ring and wheel exactly span the shoulder. Rim and shoulder reach the plate together. No play remains.';
    return zh ? `肩长 ${fmt(p.shoulder)} mm，扣除环厚 ${fmt(p.ring)} 和轮宽 ${fmt(p.wheel)}，还剩 ${fmt(play)} mm。推轮只改变两侧怎样分这段空隙。` :
        `From the ${fmt(p.shoulder)} mm shoulder subtract ${fmt(p.ring)} mm for the ring and ${fmt(p.wheel)} mm for the wheel. The remaining ${fmt(play)} mm is shared between the two ends.`;
}
function explain(p, t, zh) {
    const { open, right, left, play } = assemblyAt(p, t);
    if (open > 0)
        return zh ? `图中轮到座板相隔 ${fmt(right, 2)} mm。沿同一根轴装回去，再量槽轮能移动多远。` :
            `The drawn gap to the plate is ${fmt(right, 2)} mm. Slide the parts home on the same axis before measuring wheel travel.`;
    if (play && p.push)
        return zh ? `轮左侧 ${fmt(left)} mm，右侧 ${fmt(right)} mm。合计仍是 ${fmt(play)} mm。` :
            `Left gap ${fmt(left)} mm, right gap ${fmt(right)} mm. Together they still give ${fmt(play)} mm.`;
    return reason(p, t, zh);
}
export const explodedfit = lab({
    title: ['装配图与爆炸图', 'Exploded assembly'],
    cue: /装配图|爆炸图|机械.{0,16}(?:分解图|装配关系|轴向间隙)|轴向游隙|装配尺寸链|(?:轴肩|肩轴|定距环|槽轮).{0,16}(?:间隙|装配|游隙|座板|尺寸链)|exploded (?:assembly|drawing|view|diagram)|assembly drawing|axial (?:play|clearance|stack)|shoulder (?:pin|shaft).{0,15}(?:fit|clearance)/i,
    why: ['爆炸图里隔得远，装回去就一定松吗？', 'Do exploded gaps predict wheel play?'],
    controls: [ctl('shoulder', '轴肩长度 L', 'Shoulder length L', 30, 42, 36, .5, 'mm'),
        ctl('ring', '定距环厚 a', 'Spacer thickness a', 2, 6, 3, .5, 'mm'), ctl('wheel', '槽轮宽 b', 'Wheel width b', 26, 34, 30, .5, 'mm'),
        ctl('spread', '完全拆开的附加间距', 'Extra exploded spacing', 8, 26, 18, 1, 'mm'),
        ctl('push', '槽轮向座板移动比例', 'Wheel travel toward plate', 0, 100, 0, 1, '%'),
        pick('part', '追踪零件', 'Follow part', [['肩轴', 'Pin'], ['定距环', 'Spacer'], ['槽轮', 'Wheel'], ['座板', 'Plate']], 2)],
    duration: closeTime, speed: .74, compare: ['shoulder', 36, 31],
    fields: [['play', '装回后总游隙', 'Final axial play', 'mm', 4], ['reserve', '肩长减叠厚', 'Length minus stack', 'mm', 4],
        ['left', '轮至环当前间距', 'Current gap to spacer', 'mm', 4], ['right', '轮至座当前间距', 'Current gap to plate', 'mm', 4],
        ['miss', '轴肩离座面', 'Shoulder to plate', 'mm', 4], ['state', '接触状态', 'Contact']],
    inline: ['play', 'left', 'right', 'miss', 'state'],
    data: (p, t, zh) => { const c = assemblyAt(p, t); return [c.play, c.reserve, c.left, c.right, c.miss, fitStatus(p, t, zh)]; },
    marks: () => [stop('start', '爆炸图', 'Exploded', 0), stop('lining', '沿轴合拢', 'On axis', 2),
        stop('near', '接近座板', 'Approaching', 3.5), stop('end', '装回', 'At stop', closeTime)],
    frame: (_p, t, zh) => t === closeTime ? (zh ? '已推到止点' : 'At stop') : (zh ? '拉开 ' : 'Exploded ') + fmt(100 * (1 - clamp(t / closeTime)), 1) + '%',
    given: (p, zh) => zh ? `肩长 L = ${fmt(p.shoulder)}，定距环厚 a = ${fmt(p.ring)}，槽轮宽 b = ${fmt(p.wheel)} mm。座板固定，沿轴推到首次接触。` :
        `Shoulder L = ${fmt(p.shoulder)} mm, spacer a = ${fmt(p.ring)} mm, wheel b = ${fmt(p.wheel)} mm. Fix the plate and push axially to first contact.`,
    hint: ['拖蓝点拆开或装回，点件号找实体。装回后推槽轮，比较左右两处空隙。再把肩长改到 31 mm。', 'Use the blue handle to explode and return. Tap a part number. At the stop, slide the wheel and compare both gaps. Shorten the shoulder to 31 mm.'],
    assume: ['单位 mm。刚性同轴件，座板固定，定距环贴轴头。测量时推轴到首次接触并保持，忽略摩擦、公差和变形。⌀16 轴配 ⌀18 孔，⌀10 导向端配 ⌀11 座孔。拆装为轴向移位示意，省略紧固。', 'All dimensions in mm. Rigid coaxial parts, fixed plate, spacer held at the head. Push the pin to first contact and hold it. No friction, tolerance or deflection. ⌀16 shaft in ⌀18 bores, ⌀10 pilot in ⌀11 plate. Axial displacements only. Fastening omitted.'],
    caption: ['轴向剖视 · 肩轴沿轴剖时按外形画。读数单位 mm，拆装时视图自动缩放。', 'Axial section · Pin shown unsectioned. All values in mm. Views auto-fit during assembly.'],
    note: explain, feedback: explain,
    math: [tex `c=L-(a+b)`, tex `g=\max(0,c),\quad h=\max(0,-c)`],
    forecast: { at: 'end', direct: true, label: '装回后槽轮总游隙', en: 'Total axial play at the stop', unit: 'mm',
        scale: () => ({ min: 0, max: 14, step: .5, start: 7 }), read: (p, t) => assemblyAt(p, t).play, explain: reason },
    source: 'Y. S. Suh, Engineering Graphics secs. 9.3, 16.2–16.3 · Rigid axial stack, nominal dimensions.',
});
//# sourceMappingURL=drafting-fit.js.map