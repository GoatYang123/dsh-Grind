import { ctl, lab, pick, tex } from './lab-kit.js';
import { film, completion, ints } from './step-film.js';
import { literal } from './structureslab-trace.js';
export const bagCode = (repeat) => ({
    start: ['d[0..W] ← 0', '初始全为零', 'Start at zero'],
    item: ['for (w,v) in items:', '换一种物品', 'Next item'],
    skip: [' if w>W: skip', '超出容量', 'Too heavy'],
    scan: [repeat ? ' for c = w ↑ W:' : ' for c = W ↓ w:', repeat ? '从小到大' : '从大到小', repeat ? 'Ascending' : 'Descending'],
    read: ['  t ← d[c−w] + v', '试着装入', 'Try taking'],
    write: ['  d[c] ← max(d[c],t)', '保留较大值', 'Keep best'],
    finish: ['return d[W]', '最大价值', 'Best value'],
});
export const items = (p) => [
    { key: 'A', w: 2, v: p.va }, { key: 'B', w: 3, v: p.vb }, { key: 'C', w: 4, v: p.vc },
];
// 每格的见证组合与数值一起替换。回看不能拿后来改写的来源格去拼当时的方案。
export function bagSteps(p) {
    const W = p.capacity, list = items(p), frames = [];
    const row = ints(W + 1).map(() => ({ score: 0, bag: '' }));
    let before = row.slice(), item = -1, c = -1, done = [], proposal = null;
    function take(op, detail, line, mark) {
        frames.push({ op, detail, line, item, c, row: row.slice(), before, done: [...done], proposal, ...(mark ? { mark } : {}) });
    }
    take('start', literal(`W = ${W}`), ['允许留空。每格存重量不超过该容量时，当前能装出的最大价值。', 'Unused capacity is allowed. Store the best value at or below each weight limit.'], ['start', '空背包', 'Empty bag']);
    for (item = 0; item < list.length; item++) {
        const { key, w, v } = list[item];
        before = row.slice();
        done = [];
        proposal = null;
        c = -1;
        const mark = ['after' + key, `算完 ${key}`, `After ${key}`];
        take('item', literal(`${key} (${w}, ${v})`), [`${key} 重 ${w}，价值 ${v}。上一行留作对照，实际只改 d 这一行。`,
            `${key} weighs ${w} and is worth ${v}. The upper copy is a reference. Only d is updated.`]);
        if (w > W) {
            take('skip', literal(`${w} > ${W}`), [`${key} 太重，所有容量都装不下，整行不改。`, `${key} is too heavy for every capacity. Leave d alone.`], mark);
            continue;
        }
        const order = ints(W - w + 1, w);
        if (!p.repeat)
            order.reverse();
        for (const col of order) {
            c = col;
            const source = c - w, base = row[source], old = row[c], fresh = done.includes(source);
            proposal = null;
            take('scan', literal(`c = ${c}`), [`现在看容量 ${c}。如果装 ${key}，还剩 ${c} − ${w} = ${source}。`,
                `At capacity ${c}, adding ${key} leaves ${c} − ${w} = ${source}.`]);
            const score = base.score + v;
            proposal = { source, base: base.score, old: old.score, score, fresh };
            take('read', literal(`${base.score} + ${v} = ${score}`), [
                `读 d[${source}] = ${base.score}，${fresh ? '这格本轮已处理过' : '这格仍是上轮值'}。再装一个 ${key}，候选价值为 ${score}。`,
                `Read d[${source}] = ${base.score}. ${fresh ? 'This pass already visited it.' : 'It still holds the previous value.'} Adding ${key} gives ${score}.`
            ], item === 0 && c === 4 ? ['readA', 'A 读容量 2', 'A reads d[2]'] : item === 2 && c === W ? ['readC', '试装 C', 'Try C'] : undefined);
            if (score > old.score)
                row[c] = { score, bag: base.bag + key };
            done.push(c);
            const kept = row[c];
            take('write', literal(`d[${c}] ← ${kept.score}`), [
                `候选 ${score}，原值 ${old.score}。${score > old.score ? '改为 ' + score : score === old.score ? '相同，保留原方案' : '保留原值'}，这一格装 ${kept.bag.split('').join('、')}。`,
                `Compare ${score} with ${old.score}. ${score > old.score ? 'Write ' + score : score === old.score ? 'Tie, keep the old choice' : 'Keep the old value'}. This cell holds ${kept.bag.split('').join(' + ')}.`
            ], c === order.at(-1) ? mark : undefined);
        }
    }
    item = -1;
    c = W;
    done = [];
    proposal = null;
    const best = row[W];
    const packed = best.bag.split('').join(' + ');
    const weight = [...best.bag].reduce((sum, k) => sum + list.find(v => v.key === k).w, 0);
    take('finish', literal(`d[${W}] = ${best.score}`), best.bag ?
        [`容量 ${W}，装 ${packed}，共重 ${weight}，总价值 ${best.score}。${p.repeat ? '小容量先更新，同种可再用。' : '大容量先更新，同一件最多用一次。'}`,
            `At capacity ${W}, ${packed} weighs ${weight} and yields ${best.score}. ${p.repeat ? 'Ascending updates allow reuse.' : 'Descending updates prevent reuse.'}`] :
        ['连最轻的物品也放不下，空背包的价值为 0。', 'Even the lightest item is too heavy. An empty bag is worth zero.'], completion('最优方案', 'Best choice'));
    return frames;
}
export const bagFilm = film(bagSteps);
export const bagdp = lab({
    title: ['背包动态规划', 'Knapsack DP'],
    cue: /背包(?:问题|动态规划|算法|DP)|(?:0[\s/–-]?1|完全|零一)\s*背包|\bknapsack\b/i,
    why: ['同一条递推式，为什么倒着填每种至多拿一件，正着填却能反复拿？', 'How can reversing the loop let us reuse an item?'],
    controls: [pick('repeat', '每种可取', 'Copies per type', [['至多一件', 'At most one'], ['可重复', 'Unlimited']]),
        ctl('capacity', '容量 W', 'Capacity W', 0, 8, 6, 1, '', true), ctl('va', 'A 的价值', 'Value of A', 1, 5, 3, 1, '', true),
        ctl('vb', 'B 的价值', 'Value of B', 1, 8, 4, 1, '', true), ctl('vc', 'C 的价值', 'Value of C', 1, 9, 5, 1, '', true)],
    compare: ['repeat', 0, 1], ...bagFilm.clock,
    fields: [['best', '容量 W 当前价值', 'Value at W', '', 0], ['picked', '容量 W 的方案', 'Selection at W'], ['item', '正在处理', 'Item'], ['c', '正在写的容量', 'Current capacity'], ['from', '来源容量', 'Source capacity'], ['trial', '装入候选值', 'Take value']],
    inline: ['best', 'picked', 'item', 'c'],
    data: (p, t, zh) => {
        const a = bagFilm.at(p, t).now, v = a.row[p.capacity];
        return [v.score, v.bag.split('').join(' + ') || (zh ? '空' : 'Empty'), items(p)[a.item]?.key ?? '—', a.c >= 0 && a.item >= 0 ? a.c : '—', a.proposal?.source ?? '—', a.proposal?.score ?? '—'];
    },
    given: (p, zh) => zh ? `容量 ${p.capacity}，${p.repeat ? '同种物品不限件数' : '每种至多取一件'}。A、B、C 依次重 2、3、4，价值分别是 ${p.va}、${p.vb}、${p.vc}。可以不装满。` :
        `Capacity ${p.capacity}. ${p.repeat ? 'Unlimited copies.' : 'At most one of each item.'} A, B, C weigh 2, 3, 4 and are worth ${p.va}, ${p.vb}, ${p.vc}. Unused space is allowed.`,
    hint: ['点 A、B、C 看处理完它时的表。切换取用规则，再看容量 4 读的是哪一个 2 号格。', 'Tap A, B or C to inspect that pass. Switch the copy rule, then see which version of d[2] is read for capacity 4.'],
    assume: ['一维背包，重量和容量取非负整数，三个物品的重量固定且为正。允许留空，同值保留原方案。旧行仅供观察。每种至多一件时容量降序，完全背包时升序。', 'One-dimensional knapsack with nonnegative integer capacity and fixed positive weights. Unused space is allowed. Keep the old choice on ties. The previous row is shown for reference. Descend for 0/1, ascend for unbounded.'],
    math: [tex `d[c]\gets\max\bigl(d[c],d[c-w]+v\bigr)\qquad(c\ge w)`],
    forecast: { at: 'end', direct: true, label: '背包的最大价值', en: 'Maximum pack value', unit: '',
        scale: () => ({ min: 0, max: 24, start: 0, step: 1 }), read: (p, t) => bagFilm.at(p, t).now.row[p.capacity].score, explain: bagFilm.clock.note },
    source: 'CP-Algorithms · Knapsack Problem · 0-1 Knapsack and Complete Knapsack',
});
//# sourceMappingURL=structureslab-bag.js.map