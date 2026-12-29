import { ctl, lab, pick } from './lab-kit.js';
import { film, ints, completion } from './step-film.js';
import { literal } from './structureslab-trace.js';
export const undoCode = {
    start: ['S ← []', '清空记录栈', 'Empty stack'],
    save: ['k ← |S|', '记下栈高', 'Save height'],
    roots: ['a,b ← roots(u,v)', '找两个根', 'Find roots'],
    check: ['if a = b: skip', '是否同根', 'Same root?'],
    push: ['S.push(b,a,size[a])', '记下旧大小', 'Log old size'],
    link: ['link(b → a)', '小树接大树', 'Link roots'],
    undo: ['while |S|>k: undo()', '还原到快照', 'Roll back'],
    test: ['return same(1,3)', '检查连通性', 'Connected?'],
};
const route = (parent, n) => {
    const path = [n];
    while (parent[n] !== n)
        path.push(n = parent[n]);
    return path;
};
export const sameSet = (parent) => route(parent, 1).at(-1) === route(parent, 3).at(-1);
// 预先连好的三对在快照之前。只给成功的合并记账，不压缩路径，pop 可逆。
export function undoSteps(p) {
    const parent = [0, 0, 2, 2, 4, 4], sizes = [2, 1, 2, 1, 2, 1], stack = [], frames = [];
    let saved = null, round = 0, paths = [], restored = 0;
    const take = (op, detail, line, mark, removed = null) => {
        frames.push({ op, detail, line, round, paths, parent: [...parent], sizes: [...sizes], stack: [...stack], saved, restored, removed, ...(mark ? { mark } : {}) });
    };
    take('start', literal('|S| = 0'), ['初始三组各有两个点。已有的三条边不进记录栈。', 'Start with three pairs. Their original edges are outside the undo stack.'], ['start', '三组', 'Three sets']);
    function save() {
        saved = stack.length;
        take('save', literal(`k = ${saved}`), [`快照只记当前栈高 ${saved}。回滚时，留下底下的 ${saved} 条记录。`,
            `Save stack height ${saved}. Rollback will keep ${saved} entries at the bottom.`], ['save', '记快照', 'Checkpoint']);
    }
    function join(u, v) {
        round++;
        const first = round === 1;
        paths = [route(parent, u), route(parent, v)];
        let a = paths[0].at(-1), b = paths[1].at(-1);
        if (sizes[a] < sizes[b])
            [a, b] = [b, a];
        take('roots', literal(`${u}↦${a}   ${v}↦${b}`), [`沿箭头找根，${u} 的根是 ${a}，${v} 的根是 ${b}。查找保留每条父指针。`,
            `Follow the arrows. ${u} leads to ${a}, ${v} to ${b}. Finding roots changes no parents.`], first ? undefined : ['roots', '第二次找根', 'Find again']);
        const mark = first ? ['first', '第一次合并', 'First union'] : ['second', '第二次尝试', 'Second attempt'];
        if (a === b) {
            take('check', literal(`${a} = ${b}`), [`两边都到 ${a}。连通关系没变，栈里仍是 ${stack.length} 条记录。`,
                `Both reach ${a}. No link changes, so the stack still holds ${stack.length} entry.`], mark);
            return;
        }
        take('check', literal(`${a} ≠ ${b}`), [`两个根不同。把 ${b} 接到 ${a} 之前，先记下要恢复什么。`,
            `The roots differ. Before linking ${b} to ${a}, decide what an undo must restore.`]);
        stack.push({ child: b, root: a, size: sizes[a] });
        take('push', literal(`(${b}, ${a}, ${sizes[a]})`), [`记录子根 ${b}、接收它的根 ${a} 和原大小 ${sizes[a]}。这时树还没变。`,
            `Save child root ${b}, parent root ${a} and old size ${sizes[a]}. The forest has not changed yet.`], first ? ['push', '先入栈', 'Log first'] : undefined);
        parent[b] = a;
        sizes[a] = sizes[a] + sizes[b];
        take('link', literal(`p[${b}] ← ${a}`), [`${b} 指向 ${a}。根 ${a} 的大小增至 ${sizes[a]}，栈中有 ${stack.length} 条记录。`,
            `Point ${b} to ${a}. Root ${a} now holds ${sizes[a]} nodes. Stack height is ${stack.length}.`], mark);
    }
    if (!p.keep)
        save();
    join(1, 3);
    if (p.keep)
        save();
    join(3, p.target);
    paths = [];
    round = 0;
    if (stack.length === saved) {
        take('undo', literal('|S| = k'), ['栈高正好等于快照。没有新合并需要撤销。', 'The stack is at the checkpoint already. Nothing to undo.'], ['undo', '检查栈高', 'Check height']);
    }
    while (stack.length > saved) {
        const entry = stack.pop(), { child, root, size } = entry;
        parent[child] = child;
        sizes[root] = size;
        restored++;
        take('undo', literal(`p[${child}] ← ${child}`), [`弹出栈顶。${child} 再次成为根，${root} 的大小恢复到 ${size}。${stack.length === saved ? '到快照了。' : '继续回滚。'}`,
            `Pop the top. ${child} becomes a root again. Restore the size of ${root} to ${size}. ${stack.length === saved ? 'Checkpoint reached.' : 'Keep going.'}`], restored === 1 ? ['undo', '弹出栈顶', 'Pop top'] : undefined, entry);
    }
    paths = [route(parent, 1), route(parent, 3)];
    const together = sameSet(parent);
    take('test', together ? ['1、3 同组', '1 and 3 linked'] : ['1、3 分开', '1 and 3 apart'], together ?
        ['快照记在第一次合并之后。1 和 3 仍能走到同一个根 0。', 'The checkpoint came after the first union. Both 1 and 3 still reach root 0.'] :
        ['快照记在两次尝试之前。1 到根 0，3 到根 2，三组都恢复了。', 'The checkpoint came before both attempts. Node 1 reaches 0 and node 3 reaches 2. All three original sets are back.'], completion('再查 1、3', 'Test 1 and 3'));
    return frames;
}
export const undoFilm = film(undoSteps);
export const ufundo = lab({
    title: ['可回滚并查集', 'Rollback union–find'],
    cue: /可?(?:撤销|回滚|撤回)(?:的)?并查集|并查集.{0,9}(?:回滚|快照|撤销)|离线动态连通|rollback[ -](?:DSU|union[ –-]find)|(?:DSU|union[ –-]find).{0,12}(?:rollback|undo)/i,
    why: ['试了两次合并，为什么只弹出一条记录就能回到原图？', 'Why can one pop undo two union attempts?'],
    controls: [ctl('target', '第二次把 3 连到', 'Link 3 to', 0, 5, 1, 1, '', true),
        pick('keep', '拍快照', 'Checkpoint', [['第一次前', 'Before first'], ['第一次后', 'After first']])],
    ...undoFilm.clock, compare: ['keep', 0, 1], primary: 'target',
    fields: [['height', '栈高', 'Stack height', '', 0], ['sets', '集合数', 'Sets'], ['size', '根 0 的大小', 'Size of root 0'], ['connected', '1 与 3', 'Nodes 1 and 3'], ['popped', '已撤销合并', 'Undone unions']],
    inline: ['height', 'size', 'connected'],
    data: (p, t, zh) => {
        const a = undoFilm.at(p, t).now;
        return [a.stack.length, ints(6).filter(i => a.parent[i] === i).length, a.sizes[0], sameSet(a.parent) ? zh ? '同组' : 'Linked' : zh ? '分开' : 'Apart', a.restored];
    },
    given: (p, zh) => zh ? `初始为 0–1、2–3、4–5 三组。先连 1 和 3，再连 3 和 ${p.target}。第一次合并${p.keep ? '后' : '前'}拍快照，只记录成功合并。` :
        `Start with 0–1, 2–3 and 4–5. Join 1 to 3, then 3 to ${p.target}. Save ${p.keep ? 'after' : 'before'} the first union. Log successful unions only.`,
    hint: ['点节点改第二次的另一端，再点上方的 union。用左右箭头看哪一步改了指针。', 'Tap a new endpoint, then a union above. Step through the code to see which parent changes.'],
    assume: ['按大小合并，同大时右根接左根。只读查找，不做路径压缩。每次成功合并记录子根、父根和父根旧大小。回滚按后进先出恢复这两处。', 'Union by size, right root under left on ties. Read-only find without path compression. A successful union records the child root, parent root and old parent size. Undo restores parent and size in reverse order.'],
    forecast: { at: 'second', direct: true, label: '第二次尝试后的栈高', en: 'Stack height after attempt 2', unit: '',
        scale: () => ({ min: 0, max: 3, start: 0, step: 1 }), read: (p, t) => undoFilm.at(p, t).now.stack.length, explain: undoFilm.clock.note },
    source: 'VisuAlgo · Union-Find Disjoint Sets · USACO Guide, Offline Deletion, DSU With Rollback',
});
//# sourceMappingURL=structureslab-undo.js.map