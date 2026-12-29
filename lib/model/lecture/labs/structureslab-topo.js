import { lab, pick, tex } from './lab-kit.js';
import { film, completion } from './step-film.js';
import { literal } from './structureslab-trace.js';
export const topoCode = {
    start: ['d ← indegree(G)', '数入边', 'In-degrees'],
    seed: ['Q ← zeros(d)', '零入度入队', 'Seed queue'],
    loop: ['while Q ≠ ∅:', '检查队列', 'Check queue'],
    emit: [' u ← pop(Q), emit u', '取队首输出', 'Emit front'],
    edge: [' for v in adj[u]:', '看一条出边', 'Next edge'],
    lower: ['  d[v] ← d[v] − 1', '入度减一', 'Reduce by 1'],
    push: ['  if d[v]=0: push v', '检查入队', 'Ready yet?'],
    finish: ['return |out| = n', '检查完整性', 'All emitted?'],
};
export const vertices = ['A', 'B', 'C', 'D', 'E', 'F'];
export function arcs(p) {
    const edges = [['A', 'C'], ['B', 'C'], ['B', 'D']];
    if (p.bridge)
        edges.push(['C', 'D']);
    edges.push(['D', 'E']);
    if (p.back)
        edges.push(['E', 'C']);
    edges.push(['E', 'F']);
    return edges;
}
// Kahn 只判断是否有环。单独沿剩余有向边检查能否回到起点，避免把环的下游误涂成环。
function cycleNodes(edges) {
    return vertices.filter(start => {
        const seen = new Set();
        function closes(u) {
            if (seen.has(u))
                return false;
            seen.add(u);
            return edges.some(([a, b]) => a === u && (b === start || closes(b)));
        }
        return closes(start);
    });
}
export function topoSteps(p) {
    const edges = arcs(p), indegree = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0 };
    const frames = [], out = [], removed = [], queue = [];
    let cycle = [], blocked = [];
    for (const [, v] of edges)
        indegree[v]++;
    const take = (op, detail, line, mark, edge = null) => {
        frames.push({ op, detail, line, indegree: { ...indegree }, queue: [...queue], out: [...out], removed: [...removed], cycle, blocked, edge, ...(mark ? { mark } : {}) });
    };
    take('start', literal(`d[C] = ${indegree.C}`), [`箭头从先修任务指向后续任务。C 还有 ${indegree.C} 个前提未满足。`,
        `An arrow points from a prerequisite to its dependent. C has ${indegree.C} unmet prerequisites.`], ['start', '数入边', 'In-degrees']);
    const initial = vertices.filter(v => indegree[v] === 0);
    if (p.first)
        initial.reverse();
    queue.push(...initial);
    take('seed', literal(`Q = [${queue.join(', ')}]`), [`A、B 都没有前提。按指定顺序排队，先取 ${queue[0]}。`,
        `A and B have no prerequisites. In the chosen order, ${queue[0]} goes first.`], ['ready', '初始队列', 'Initial queue']);
    while (queue.length) {
        take('loop', literal(`|Q| = ${queue.length}`), [`队首是 ${queue[0]}，可以继续。`, `The front is ${queue[0]}. We can continue.`]);
        const u = queue.shift();
        out.push(u);
        take('emit', literal(`out ← ${out.join('')}`), [`输出 ${u}。现在只处理从 ${u} 发出的边。`, `Emit ${u}. Now process the outgoing edges of ${u} only.`], out.length === 1 ? ['first', '第一个出队', 'First out'] : out.length === 2 ? ['next', '第二个出队', 'Second out'] : undefined);
        for (const edge of edges.filter(e => e[0] === u)) {
            const [, v] = edge, degree = indegree[v];
            take('edge', literal(`${u} → ${v}`), [`找到 ${u} 指向 ${v} 的边。删除前，${v} 的入度是 ${degree}。`,
                `Inspect ${u} to ${v}. Before removing it, ${v} has in-degree ${degree}.`], undefined, edge);
            removed.push(edge);
            indegree[v]--;
            take('lower', literal(`d[${v}]  ${degree} → ${degree - 1}`), [`划去 ${u} → ${v}，只把 ${v} 的入度减 1，变成 ${degree - 1}。`, `Remove ${u} → ${v}. Only the in-degree of ${v} drops, to ${degree - 1}.`], v === 'C' && out.length <= 2 ? (out.length === 1 ? ['drop', 'C 第一次减一', 'First drop at C'] : ['two', '两条边已删', 'Two into C removed']) : undefined, edge);
            const ready = !indegree[v];
            if (ready)
                queue.push(v);
            take('push', ready ? literal(`${v} → Q`) : literal(`d[${v}] > 0`), ready ?
                [`${v} 最后一条入边已删，排到队尾。`, `The last incoming edge to ${v} is gone. Add ${v} at the back.`] :
                [`${v} 还有 ${indegree[v]} 条入边，暂时不能进队。`, `${v} still has ${indegree[v]} incoming ${indegree[v] === 1 ? 'edge' : 'edges'}. It must wait.`], undefined, edge);
        }
    }
    take('loop', literal('|Q| = 0'), ['队列空了。核对输出的点数，才能判断排序是否完成。', 'The queue is empty. Check the output count before declaring success.'], ['empty', '队列空了', 'Empty queue']);
    if (out.length !== vertices.length) {
        cycle = cycleNodes(edges.filter(e => !removed.includes(e)));
        blocked = vertices.filter(v => !out.includes(v) && !cycle.includes(v));
    }
    take('finish', literal(`${out.length} ${cycle.length ? '≠' : '='} ${vertices.length}`), cycle.length ?
        [`只输出 ${out.join('、')}。C → D → E → C 构成环。F 在等 E，却没有回到环上的路。`,
            `Only ${out.join(' and ')} came out. C → D → E → C is a cycle. F waits for E but has no path back.`] :
        [`六个点全部出队。沿原图的每条箭头，起点都排在终点前面。`,
            'All six vertices came out. The tail of every original edge appears before its head.'], completion('核对点数', 'Check count'));
    return frames;
}
export const topoFilm = film(topoSteps);
export const topoqueue = lab({
    title: ['拓扑排序', 'Topological order'],
    cue: /拓扑(?:排序|序列|序)|零入度|Kahn(?:'s)?\s*(?:算法|algorithm)|topological (?:order|sort)|toposort/i,
    why: ['队列空了就排完了吗？没排出的点都在环上吗？', 'If the queue empties, is every leftover vertex on a cycle?'],
    controls: [pick('back', '边 E → C', 'Edge E → C', [['移除', 'Absent'], ['接上', 'Present']], 1),
        pick('first', '先入队', 'First in queue', [['A', 'A'], ['B', 'B']]),
        pick('bridge', '边 C → D', 'Edge C → D', [['移除', 'Absent'], ['接上', 'Present']], 1)],
    compare: ['back', 1, 0], ...topoFilm.clock,
    fields: [['done', '已输出点数', 'Emitted', '', 0], ['order', '输出顺序', 'Output'], ['ready', '当前队列', 'Queue'], ['c', 'C 的剩余入度', 'C in-degree'],
        ['cycle', '环上的点', 'On cycle'], ['blocked', '环外受阻', 'Blocked outside cycle']],
    inline: ['order', 'ready', 'c'],
    data: (p, t, zh) => {
        const a = topoFilm.at(p, t).now, none = zh ? '无' : 'None', empty = zh ? '空' : 'Empty';
        return [a.out.length, a.out.join(' ') || empty, a.queue.join(' ') || empty, a.indegree.C,
            a.op === 'finish' ? a.cycle.join(' ') || none : '…', a.op === 'finish' ? a.blocked.join(' ') || none : '…'];
    },
    given: (p, zh) => zh ? `图有六个点，箭头指向后续任务。框内右侧是入度。只让零入度的点进队，首个是 ${p.first ? 'B' : 'A'}。` :
        `Six tasks. Arrows point to dependent tasks. The right number is the in-degree. Enqueue only at zero, starting with ${p.first ? 'B' : 'A'}.`,
    hint: ['点 E → C 接上或移除回边。点 A、B 选谁先出队，再比较能排出的点。', 'Toggle E → C. Tap A or B to choose the first task, then compare how many tasks can come out.'],
    assume: ['Kahn 算法用先进先出的队列。起始的两个零入度点可换序，出边按终点字母顺序处理。停下后另查剩余图中能沿有向边回到自身的点来标环。', 'Kahn’s algorithm with a FIFO queue. The first two ready vertices can swap order. Process neighbors alphabetically. After stopping, mark cycle members by testing directed return paths in the remaining graph.'],
    math: [tex `d(v)=\#\{u:(u,v)\in E_{\rm remaining}\}`],
    forecast: { at: 'end', direct: true, label: '最终能输出的点数', en: 'Total vertices emitted', unit: '',
        scale: () => ({ min: 0, max: 6, step: 1, start: 0 }), read: (p, t) => topoFilm.at(p, t).now.out.length, explain: topoFilm.clock.note },
    source: 'Sedgewick and Wayne · Algorithms, 4th ed. §4.2 · TopologicalX, queue-based ordering',
});
//# sourceMappingURL=structureslab-topo.js.map