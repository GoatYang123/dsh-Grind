import { lab, pick } from './lab-kit.js';
import { film, completion } from './step-film.js';
import { literal } from './structureslab-trace.js';
export const trieCode = {
    start: ['x ← root', '从根出发', 'Start at root'],
    walk: ['for c: x ← x.next[c]', '沿字母找', 'Follow letter'],
    check: ['if !word(x): skip', '检查词尾', 'Word end?'],
    clear: ['end[x] ← false', '擦去词尾', 'Clear end'],
    trim: ['while bare(x): cut()', '检查空枝', 'Prune if bare'],
    query: ['y ← walk(prefix)', '再查前缀', 'Find prefix'],
    count: ['n ← countEnds(y)', '数子树词尾', 'Count ends'],
    finish: ['return word(y), n', '精确与前缀', 'Exact / prefix'],
};
export const deletions = ['AN', 'ANT', 'ANY', 'AT', 'IN', 'A', 'AM'];
export const prefixes = ['AN', 'A', 'I', 'AT', 'IN', 'ANT', 'ANY', 'AM'];
export const dictionary = (p) => p.longer ? ['AN', 'ANT', 'ANY', 'AT', 'IN'] : ['AN', 'AT', 'IN'];
const keys = (words) => words.map(w => [w, w]);
export function trieSteps(p) {
    const word = deletions[p.word], prefix = prefixes[p.prefix];
    const words = new Set(dictionary(p)), nodes = new Set(['']);
    for (const w of words)
        for (let i = 1; i <= w.length; i++)
            nodes.add(w.slice(0, i));
    const frames = [], found = [];
    let path = '', exact = null;
    const children = (v) => [...nodes].filter(n => n.length === v.length + 1 && n.startsWith(v));
    function take(op, detail, line, mark, removed = null) {
        frames.push({ op, detail, line, path, removed, exact, words: [...words], nodes: [...nodes], found: [...found], ...(mark ? { mark } : {}) });
    }
    take('start', [`删除 ${word}`, `Delete ${word}`], ['一条边读一个字母。双圈表示单词可以在这里结束。', 'Read one letter per edge. A double ring marks the end of a stored word.'], ['start', '原词典', 'Dictionary']);
    for (const c of word) {
        path += c;
        const exists = nodes.has(path);
        take('walk', literal(`${path.slice(0, -1) || 'ε'} → ${exists ? path : '×'}`), exists ?
            [`沿 ${c} 走到 ${path}。路径存在，接着检查剩下的字母和词尾。`, `Take ${c} to ${path}. The path exists. Check the remaining letters and the word end.`] :
            [`这里没有 ${c} 这条边，走不到 ${word}。`, `There is no ${c} edge here. We cannot reach ${word}.`]);
        if (!exists)
            break;
    }
    const stored = words.has(word);
    take('check', stored ? ['有词尾', 'Has end'] : nodes.has(path) ? ['无词尾', 'No end'] : ['缺少边', 'No edge'], stored ?
        [`${word} 的末尾有双圈，词典里确实有这个词。`, `The double ring at ${word} confirms a complete stored word.`] :
        nodes.has(path) ? [`${word} 只是一段前缀，没有词尾可以擦掉。`, `${word} is only a prefix. It has no end marker to erase.`] :
            [`没有存过 ${word}，这次删除不改变词典。`, `${word} was never stored. Leave the dictionary unchanged.`], ['check', '查词尾', 'Check end']);
    if (stored) {
        words.delete(word);
        take('clear', literal(`${word} → 0`), [`擦去 ${word} 的外圈。现在少了一个单词，暂时没有剪边。`,
            `Erase the outer ring at ${word}. One fewer word, with all edges still in place.`], ['clear', '擦去词尾', 'Erase end']);
        while (path && !words.has(path) && children(path).length === 0) {
            const cut = path;
            nodes.delete(cut);
            path = path.slice(0, -1);
            take('trim', [`剪掉 ${cut}`, `Cut ${cut}`], [`${cut} 既无词尾也无孩子，剪去它的入边，回到 ${path || '根'}。`,
                `${cut} has neither an end nor children. Cut its incoming edge and return to ${path || 'the root'}.`], undefined, cut);
        }
        take('trim', path ? [`保留 ${path}`, `Keep ${path}`] : ['保留根', 'Keep root'], !path ?
            ['保留空前缀的根。', 'Keep the root for the empty prefix.'] : words.has(path) ?
            [`${path} 自己还是单词。即使已经没有孩子，词尾也要留下。`, `${path} is still a word. Keep its end even if it has no children.`] :
            [`${path} 仍通往 ${children(path).join('、')}。剪掉这条路会让更长的词也消失。`,
                `${path} still leads to ${children(path).join(' and ')}. Cutting it would lose longer words.`], ['keep', '停止剪枝', 'Stop pruning']);
    }
    path = '';
    take('query', [`查 ${prefix}`, `Find ${prefix}`], [`回到根，按 ${prefix} 的字母重新查。`, `Return to the root and follow the letters of ${prefix}.`], ['query', '另查前缀', 'New search']);
    for (const c of prefix) {
        path += c;
        const exists = nodes.has(path);
        if (path === prefix)
            exact = words.has(prefix);
        take('query', literal(`${path.slice(0, -1) || 'ε'} → ${exists ? path : '×'}`), exists ?
            [`到达 ${path}，看这条路径上有没有词尾。`, `Prefix ${path} exists. Follow the next letter if there is one.`] :
            [`缺少 ${c} 边，找不到以 ${prefix} 开头的词。`, `The ${c} edge is missing. No words begin with ${prefix}.`]);
        if (!exists)
            break;
    }
    exact = words.has(prefix);
    function count(v) {
        path = v;
        if (words.has(v)) {
            found.push(v);
            take('count', literal(`${v}  +1`), [`数到 ${v} 的词尾。目前有 ${found.length} 个词以 ${prefix} 开头。`,
                `Count the end at ${v}. Words beginning with ${prefix} so far: ${found.length}.`]);
        }
        for (const next of children(v))
            count(next);
    }
    if (nodes.has(prefix)) {
        count(prefix);
        path = prefix;
    }
    else {
        take('count', literal('n = 0'), [`没有到达 ${prefix} 的路径，能数到的词尾为 0 个。`,
            `No path reaches ${prefix}, so there are zero word ends to count.`]);
    }
    const listed = found.join('、'), enList = found.join(', ');
    take('finish', [`${exact ? '有' : '无'} / ${found.length} 个`, `${exact ? 'Yes' : 'No'} / ${found.length}`], [`${prefix} ${exact ? '有' : '没有'}词尾。${found.length ? `以它开头的 ${found.length} 个词是 ${listed}。` : '也没有以它开头的单词。'}`,
        `${prefix} ${exact ? 'is' : 'is not'} a stored word. ${found.length ? `Prefix matches (${found.length}): ${enList}.` : 'No words have this prefix.'}`], completion('查完', 'Results'));
    return frames;
}
export const trieFilm = film(trieSteps);
export const trieword = lab({
    title: ['字典树的词尾', 'Trie word endings'],
    cue: /字典树|前缀树|单词查找树|\btrie\b|prefix tree/i,
    why: ['删掉 AN 后，走到 AN 的两条边还在吗？', 'After deleting AN, can we still follow its path?'],
    controls: [pick('word', '要删的词', 'Delete', keys(deletions)), pick('prefix', '再查前缀', 'Then find', keys(prefixes)),
        pick('longer', '长词', 'Long words', [['无', 'None'], ['ANT 和 ANY', 'ANT and ANY']], 1)],
    compare: ['longer', 1, 0], primary: 'word', ...trieFilm.clock,
    fields: [['count', '已找到的前缀词数', 'Prefix matches so far', '', 0], ['exact', '查的是完整词吗', 'Exact word?'], ['size', '词数', 'Stored words'], ['nodes', '节点数（含根）', 'Nodes incl. root'], ['words', '找到的词', 'Matches']],
    inline: ['count', 'exact', 'words'],
    data: (p, t, zh) => {
        const a = trieFilm.at(p, t).now;
        return [a.found.length, a.exact === null ? '…' : a.exact ? zh ? '是' : 'Yes' : zh ? '否' : 'No', a.words.length, a.nodes.length, a.found.join(' · ') || (a.op === 'finish' ? zh ? '无' : 'None' : '…')];
    },
    given: (p, zh) => zh ? `词典有 ${dictionary(p).join('、')}。先删 ${deletions[p.word]}，再查 ${prefixes[p.prefix]}。双圈是词尾。` :
        `Store ${dictionary(p).join(', ')}. Delete ${deletions[p.word]}, then look up ${prefixes[p.prefix]}. Double rings mark word ends.`,
    hint: ['点上排改变要删的词，点树上的节点改查询前缀。试试删一个只有路径、没有词尾的前缀。', 'Tap the top row to change the deletion, or a node to change the search prefix. Try deleting a path with no end marker.'],
    assume: ['字典树只存互异大写单词。删除时仅剪掉既无孩子、又非词尾的节点，根始终保留。查不到节点时完整词为否，计数为 0。计数包含前缀本身。', 'A set of distinct uppercase words. Prune only childless nodes without an end marker. Keep the root. A missing node gives false and zero. A prefix that is itself a word also counts.'],
    forecast: { at: 'end', direct: true, label: '仍有这个前缀的词数', en: 'Words with this prefix', unit: '',
        scale: () => ({ min: 0, max: 5, start: 0, step: 1 }), read: (p, t) => trieFilm.at(p, t).now.found.length, explain: trieFilm.clock.note },
    source: 'Sedgewick and Wayne · Algorithms, 4th ed. §5.2 · TrieST, delete and keysWithPrefix',
});
//# sourceMappingURL=structureslab-trie.js.map