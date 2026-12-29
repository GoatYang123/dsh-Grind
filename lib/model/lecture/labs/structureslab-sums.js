import { ctl, lab, tex } from './lab-kit.js';
import { film, completion } from './step-film.js';
import { literal } from './structureslab-trace.js';
export const sumCode = {
    build: ['T ← build(A)', '建好区间树', 'Build tree'],
    write: ['T[leaf(i)] ← v', '改一个叶子', 'Write leaf'],
    pull: ['for p ↑: pull(p)', '回写父节点', 'Update parent'],
    begin: ['s ← 0, query(root)', '开始查询', 'Start query'],
    skip: [' if p∩Q=∅: return', '没有交集', 'Disjoint'],
    take: [' if p ⊆ Q: s += T[p]', '整段取走', 'Take whole'],
    split: [' else: query children', '拆成两段', 'Split range'],
    finish: ['return s', '区间和', 'Range sum'],
};
export const original = [2, 1, 3, 2, 4, 1, 2, 3];
const leaves = original.length;
export function bounds(node) {
    const level = 2 ** Math.floor(Math.log2(node)), len = leaves / level, left = 1 + (node - level) * len;
    return [left, left + len - 1];
}
export const span = (l, r) => l === r ? `[${l}]` : `[${l}, ${r}]`;
export const interval = (p) => [Math.min(p.a, p.b), Math.max(p.a, p.b)];
export const indexOfLeaf = (i) => i + leaves - 1;
// 节点 1 是根。上行时没有改写到的祖先仍是旧值，查询必须等它们全部回写。
export function sumSteps(p) {
    const tree = Array(leaves).fill(0).concat(...original);
    const pending = [], used = [], skipped = [], frames = [];
    const [left, right] = interval(p), q = span(left, right), i = p.index, leaf = indexOfLeaf(i);
    let sum = 0;
    const pull = (j) => tree[j] = tree[j * 2] + tree[j * 2 + 1];
    for (let j = leaves - 1; j; j--)
        pull(j);
    function take(op, node, detail, line, mark) {
        frames.push({ op, node, detail, line, sum, tree: [...tree], pending: [...pending], used: [...used], skipped: [...skipped], ...(mark ? { mark } : {}) });
    }
    take('build', 1, literal(`T[1] = ${tree[1]}`), ['底排是 8 个数。每个父节点存左右两段之和，根存全段总和。', 'Each parent stores the sum of its two children. The root sums all eight leaves.'], ['start', '原数组', 'Original']);
    const old = tree[leaf];
    tree[leaf] = p.value;
    for (let j = leaf >> 1; j; j >>= 1)
        pending.push(j);
    take('write', leaf, literal(`${old} → ${p.value}`), [`只把第 ${i} 格从 ${old} 写成 ${p.value}。虚线框里的祖先还没重算。`,
        `Write ${p.value} at position ${i}, replacing ${old}. Dashed ancestors are waiting for updates.`], ['write', '只改叶子', 'Leaf only']);
    while (pending.length) {
        const j = pending.shift(), a = tree[j * 2], b = tree[j * 2 + 1], v = pull(j), label = span(...bounds(j));
        take('pull', j, literal(`${a} + ${b} = ${v}`), [`区间 ${label} 只加两个孩子，得到 ${v}。${j === 1 ? '根已更新，可以查区间了。' : '继续沿这条路向上。'}`,
            `For ${label}, add its two children to get ${v}. ${j === 1 ? 'The root is current. We can now query.' : 'Continue up this path.'}`], j === 1 ? ['root', '根已更新', 'New root'] : j === (leaf >> 1) ? ['parent', '第一个父节点', 'First parent'] : undefined);
    }
    take('begin', 1, literal(`Q = ${q}`), [`从根开始，查询闭区间 ${q}。只在整段都落在里面时才累加。`, `Query the inclusive range ${q} from the root. Add a node only when its whole interval fits.`], ['query', '开始查询', 'Query']);
    function query(j) {
        const [l, r] = bounds(j), block = span(l, r);
        if (r < left || l > right) {
            skipped.push(j);
            take('skip', j, literal(`${block} ∩ Q = ∅`), [`${block} 与 ${q} 不相交。跳过整棵子树，累计值仍是 ${sum}。`,
                `${block} misses ${q}. Skip this subtree. The running sum stays ${sum}.`]);
        }
        else if (left <= l && r <= right) {
            const was = sum;
            used.push(j);
            sum += tree[j];
            take('take', j, literal(`${was} + ${tree[j]} = ${sum}`), [`${block} 整段都在 ${q} 内。加 ${tree[j]} 就够了，再进孩子会重复计算。`,
                `${block} lies inside ${q}. Add ${tree[j]} once. Visiting its children as well would double count.`], used.length === 1 ? ['first', '取第一段', 'First block'] : used.length === 2 ? ['second', '取第二段', 'Second block'] : undefined);
        }
        else {
            take('split', j, literal(`${block} ↙ ↘`), [`${block} 只有一部分在 ${q} 内。不能取整个 ${tree[j]}，分别检查左右孩子。`,
                `Only part of ${block} is inside ${q}. Do not take all ${tree[j]}. Check the two children separately.`]);
            query(j * 2);
            query(j * 2 + 1);
        }
    }
    query(1);
    const parts = used.map(j => tree[j]).join(' + ');
    take('finish', 0, used.length === 1 ? ['取 1 段', 'One block'] : literal(parts), [`${q} 恰好用 ${used.length} 段盖满。${parts} = ${sum}，每格只算一次。`,
        `${used.length} disjoint ${used.length === 1 ? 'block covers' : 'blocks cover'} ${q}. ${parts} = ${sum}. Every position counts once.`], completion('区间和', 'Total'));
    return frames;
}
export const sumFilm = film(sumSteps);
export const segsum = lab({
    title: ['线段树区间和', 'Segment tree sums'],
    cue: /线段树|单点(?:修改|更新).{0,8}区间(?:求和|查询)|segment[ -]tree|range sum.{0,9}point update/i,
    why: ['改一个叶子，哪些和必须重算？查一段时为什么能跳过几层？', 'Which sums change when one leaf changes?'],
    controls: [ctl('index', '改第几格', 'Update index', 1, 8, 5, 1, '', true), ctl('value', '写入的值', 'New value', 0, 9, 7, 1, '', true),
        ctl('a', '区间端点 A', 'Endpoint A', 1, 8, 2, 1, '', true), ctl('b', '区间端点 B', 'Endpoint B', 1, 8, 6, 1, '', true)],
    compare: ['index', 5, 7], ...sumFilm.clock,
    fields: [['sum', '已取的和', 'Sum so far', '', 0], ['root', '根中存的值', 'Root entry'], ['pieces', '已取段数', 'Blocks taken'], ['interval', '正在看的区间', 'Active interval'], ['pending', '待回写层数', 'Pending levels']],
    inline: ['root', 'sum'],
    data: (p, t) => {
        const a = sumFilm.at(p, t).now;
        return [['build', 'write', 'pull'].includes(a.op) ? '…' : a.sum, a.tree[1], a.used.length, span(...(a.node ? bounds(a.node) : interval(p))), a.pending.length];
    },
    given: (p, zh) => zh ? `从 1 编号。第 ${p.index} 格改成 ${p.value}，再查 ${span(...interval(p))}，两端都算。` :
        `Count from 1. Set position ${p.index} to ${p.value}, then sum ${span(...interval(p))}, including both ends.`,
    hint: ['点一个叶子换更新位置，拖下方两端换查询区间。蓝色整段只加一次。', 'Tap a leaf to move the update. Drag the two ends below to change the query. Each solid blue block counts once.'],
    assume: ['固定 8 个叶子，编号 1 到 8。端点 A、B 之间取闭区间，允许重合和互换。单点赋值后从下到上重算祖先。查询先左后右，整段取值后立刻返回。', 'Eight leaves numbered 1 to 8. Endpoints A and B give an inclusive range in either order, including a single position. Recompute ancestors bottom up after an assignment. Visit left first and stop descending on full cover.'],
    math: [tex `T_p=T_{2p}+T_{2p+1}`, tex `S=\sum_{j=L}^{R} A_j`],
    forecast: { at: 'end', direct: true, label: '更新后的区间和', en: 'Sum after update', unit: '',
        scale: () => ({ min: 0, max: 28, start: 0, step: 1 }), read: (p, t) => sumFilm.at(p, t).now.sum, explain: sumFilm.clock.note },
    source: 'CP-Algorithms · Segment Tree · Sum queries and point updates',
});
//# sourceMappingURL=structureslab-sums.js.map