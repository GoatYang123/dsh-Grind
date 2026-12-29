import { clamp, lab, pick, stop, tex } from './lab-kit.js';
export const minterms = Array.from({ length: 8 }, (_, i) => i);
export const gray = [0, 1, 3, 2];
export const bits = (i) => i.toString(2).padStart(3, '0');
export const truth = (p, i) => p['m' + i] ?? 1 - i % 2;
const count = (v) => minterms.filter(i => v & (1 << i)).length;
// 变量用 A、B、C 三位表示。care 的 1 表示组内不变，value 给出它的取值。
// 三个变量共 3³ 个可能的积项，检查原始八格，不能包含零格。
const cubes = minterms.flatMap(care => minterms.filter(v => (v & care) === v).map(value => {
    const cells = minterms.filter(i => (i & care) === value), letters = ['A', 'B', 'C'];
    const term = letters.map((letter, j) => !(care & (4 >> j)) ? '' : letter + (value & (4 >> j) ? '' : '′')).join('') || '1';
    const free = letters.filter((_, j) => !(care & (4 >> j))).join(', ');
    const mask = cells.reduce((n, i) => n | (1 << i), 0);
    return { care, value, term, free, mask, cells, literals: count(care), wrap: (care & 3) === 1 && !(value & 1) };
})).sort((a, b) => a.literals - b.literals || a.care - b.care || a.value - b.value);
export function minimalSop(mask) {
    const valid = cubes.filter(c => (c.mask & mask) === c.mask);
    const primes = valid.filter(c => !valid.some(d => c !== d && (c.mask & d.mask) === c.mask));
    let groups = primes, literals = primes.reduce((sum, c) => sum + c.literals, 0);
    for (let k = 0; k < 1 << primes.length; k++) {
        const n = count(k);
        if (n > groups.length)
            continue;
        const chosen = primes.filter((_, j) => k & (1 << j));
        if (chosen.reduce((m, c) => m | c.mask, 0) !== mask)
            continue;
        const size = chosen.reduce((m, c) => m + c.literals, 0);
        if (n < groups.length || size < literals) {
            groups = chosen;
            literals = size;
        }
    }
    return { groups, literals, terms: groups.length, expr: groups.map(g => g.term).join(' + ') || '0' };
}
export function mapState(p, t) {
    const ones = minterms.filter(i => truth(p, i)), sop = minimalSop(ones.reduce((m, i) => m | (1 << i), 0));
    const stage = Math.floor(clamp(t, 0, 6)), n = sop.terms;
    const index = stage < 2 || stage === 6 || !n ? -1 : Math.min(n - 1, stage - 2);
    const group = sop.groups[index];
    return { ...sop, ones, stage, index, group };
}
const steps = (n) => [stop('start', '真值表', 'Truth table', 0), stop('gray', '相邻列', 'Neighbors', 1),
    ...minterms.slice(0, n).map(i => stop('g' + (i + 1), '第 ' + (i + 1) + ' 组', 'Group ' + (i + 1), 2 + i)), stop('end', '合并', 'Combine', 6)];
function note(p, t, zh) {
    const a = mapState(p, t), g = a.group;
    if (!a.ones.length)
        return zh ? '所有输出都是零，函数为常量 0。不需要任何积项。' : 'All outputs are zero. The constant 0 needs no product terms.';
    if (a.ones.length === 8)
        return zh ? '八格全为 1，合在一起得到常量 1。按一个空积项计数，不含变量。' :
            'All eight cells form a single group. Count constant 1 as one empty product with no literals.';
    if (a.stage < 2)
        return zh ? '列标按 00、01、11、10 排列。第一列和最后一列只差一个比特，也可以相邻成组。' :
            'Columns run 00, 01, 11, 10. The first and last labels differ by one bit, so those columns are neighbors too.';
    if (g) {
        if (!g.free)
            return zh ? '这一格的相邻位置都为零，只能单独成组，三个变量都留下。' :
                'Every neighbor is zero. This cell must stand alone, keeping all three variables.';
        return zh ? `${g.wrap ? '把两侧边缘接起来。' : ''}这一组里 ${g.free} 的值会变。消去变化的变量，留下 ${g.term}。` :
            `${g.wrap ? 'Join the left and right edges. ' : ''}${g.free} ${g.free.length === 1 ? 'varies' : 'vary'} within the group. Remove the changing variables to leave ${g.term}.`;
    }
    return zh ? `每组只能含 1，要把每个 1 至少覆盖一次。先比积项数，再比变量出现次数。一个最简式是 ${a.expr}。` :
        `Cover every 1 at least once, without any zeros. Minimize terms first, then literals. One minimum form is ${a.expr}.`;
}
export const kmap = lab({
    title: ['三变量卡诺图', 'Three-variable Karnaugh map'],
    cue: /卡诺图|格雷码.{0,8}化简|逻辑函数.{0,6}最简与或|karnaugh|\bk[- ]?maps?\b|sum of products.{0,16}minimi/i,
    why: ['卡诺图最左和最右的格子能圈在一起吗？', 'Can a Karnaugh group cross the edge?'],
    controls: minterms.map(i => pick('m' + i, `${bits(i)} 的输出`, `Output for ${bits(i)}`, [['0', '0'], ['1', '1']], 1 - i % 2)),
    primary: 'm0', duration: 6, compare: ['m0', 0, 1],
    fields: [['terms', '最少积项数', 'Minimum term count', '', 0], ['expr', '一个最简与或式', 'One minimum SOP'],
        ['literals', '变量出现次数', 'Literal count', '', 0], ['ones', '真值为 1 的格数', 'Cells with a 1', '', 0],
        ['group', '当前圈出的项', 'Selected term'], ['free', '本组消去的变量', 'Variables removed']],
    inline: ['terms'],
    data: (p, t, zh) => {
        const a = mapState(p, t);
        return [a.terms, a.expr, a.literals, a.ones.length, a.group?.term ?? (zh ? '未选单组' : 'No selection'), a.group?.free || (zh ? '无' : 'None')];
    },
    marks: p => steps(mapState(p, 6).terms), frame: (p, t, zh) => {
        const a = mapState(p, t);
        return a.index >= 0 ? (zh ? '第 ' + (a.index + 1) + ' 组' : 'Group ' + (a.index + 1)) :
            a.stage === 6 ? (zh ? '合并' : 'Combined') : a.stage === 0 ? (zh ? '真值表' : 'Truth table') : (zh ? '相邻列' : 'Neighbors');
    },
    forecast: { direct: true, at: 'end', label: '最少积项数', en: 'Fewest product terms', unit: '', digits: 0,
        scale: () => ({ min: 0, max: 4, step: 1, start: 0 }), read: p => mapState(p, 6).terms, explain: note },
    given: (p, zh) => {
        const ones = minterms.filter(i => truth(p, i)), list = ones.length ? `{${ones.join(', ')}}` : '∅';
        return zh ? `ABC 由高到低编号，F 为 1 的最小项集合为 ${list}，其余全为 0。求最简与或式的积项数。常量 0 计零项，1 计一项。` :
            `ABC, A most significant. F is 1 for minterms ${list} and 0 elsewhere. Find the minimum SOP term count. Count 0 as no terms and 1 as one.`;
    },
    hint: ['点真值表的行或卡诺图中的格子改输出。点式子里的积项，单看哪几个变量被消掉了。', 'Tap a truth row or a map cell to flip its output. Tap a product term to isolate the variables that drop out.'],
    caption: ['行标是 A，列标是 BC。相邻格只变一位，左右边缘相接。组可以重叠，不能含零。', 'Rows are A, columns are BC. Neighbors differ by one bit. Left and right edges meet. Groups may overlap but cannot contain a zero.'],
    assume: ['三个变量的完全指定函数，不含无关项。按两级与或式先最少积项，再最少变量出现次数。并列时展示一种。', 'Three fully specified inputs, no don’t-cares. Minimize two-level sum-of-products terms first and literal count second. Ties show one solution.'],
    math: [tex `XY+X\overline{Y}=X`, tex `2^k\ \mathrm{cells}\ \Longrightarrow\ 3-k\ \mathrm{literals}`],
    note, feedback: note, source: 'MIT 6.004, lecture 4, Karnaugh maps and minimal sum-of-products',
});
//# sourceMappingURL=benchwork-kmap.js.map