import { lab, pick, tex } from './lab-kit.js';
import { film, completion, ints } from './step-film.js';
import { literal } from './structureslab-trace.js';
export const prefixCode = {
    start: ['π[0] ← 0', '第一个字符', 'First letter'],
    seed: ['for i: j ← π[i−1]', '沿用上一格', 'Read prior π'],
    test: [' compare P[i], P[j]', '比两个字符', 'Compare'],
    grow: ['  = : j ← j + 1', '成功延长', 'Extend'],
    zero: ['  ≠, j=0: keep 0', '没有匹配', 'No match'],
    fall: ['  ≠,j>0: j←π[j−1] ↺', '回跳再试', 'Fall back'],
    save: [' π[i] ← j', '写入这一格', 'Write cell'],
    finish: ['return π', '末格长度', 'Last length'],
};
const initial = 'ABABAA';
export const alphabet = 'ABC';
export const patternOf = (p) => ints(initial.length).map(i => alphabet[p['c' + i]]).join('');
// i 一列里只重试更短的边界。table 只含已经写过的格，动画不能从完整结果预填下一格。
export function prefixSteps(p) {
    const pattern = patternOf(p), last = pattern.length - 1, frames = [], table = [0];
    let i = 0, j = 0, checks = 0, chain = [];
    const take = (op, detail, line, mark, read = null) => {
        frames.push({ op, detail, line, read, i, j, checks, chain: [...chain], table: [...table], ...(mark ? { mark } : {}) });
    };
    take('start', literal('π[0] = 0'), ['一个字符不能把自己当作真前缀，第一格为 0。', 'A single letter cannot be its own proper prefix. Start at zero.'], ['start', '首格', 'First cell']);
    for (i = 1; i <= last; i++) {
        j = table[i - 1];
        chain = [j];
        take('seed', literal(`π[${i - 1}] = ${j}`), [
            `上一格 π[${i - 1}] 是 ${j}。先把长 ${j} 的前缀对齐到已读部分的末尾，再试下一字母。`,
            `The previous entry is ${j}. Align that prefix under the processed suffix and try the next letter.`
        ], i === last ? ['last', '末格候选', 'Last candidate'] : undefined, i - 1);
        while (true) {
            const a = pattern[i], b = pattern[j];
            checks++;
            take('test', literal(`${a} ${a === b ? '=' : '≠'} ${b}`), [`在 i = ${i} 读到 ${a}，和 P[${j}] 的 ${b} 比。${a === b ? '能延长一位。' : j ? '还有更短的候选。' : '长度为 0 时也不匹配。'}`,
                `Compare P[${i}] = ${a} with P[${j}] = ${b}. ${a === b ? 'Extend by one.' : j ? 'Try a shorter candidate.' : 'Even the first letter fails.'}`]);
            if (a === b) {
                j++;
                take('grow', literal(`j ← ${j}`), [`首尾的 ${pattern.slice(0, j)} 相同，候选长度增至 ${j}。还没有写表。`,
                    `Both ends now read ${pattern.slice(0, j)}. Increase the length to ${j} before writing the table.`]);
                break;
            }
            if (j === 0) {
                take('zero', literal('j = 0'), ['连第一个字符也没对上，保留 0，不再回跳。', 'The first letter does not match. Keep zero and stop retrying.']);
                break;
            }
            const read = j - 1;
            j = table[read];
            chain.push(j);
            take('fall', literal(`π[${read}] = ${j}`), [
                `只查已匹配部分的末格 π[${read}]。候选缩到 ${j}，i 仍是 ${i}。用同一个 ${a} 再试。`,
                `Read π[${read}], the last cell of the matched prefix. Shorten to ${j}. At i = ${i}, retry the same ${a}.`
            ], i === last && chain.length <= 3 ? (chain.length === 2 ? ['fall', '第一次回跳', 'First fallback'] : ['again', '第二次回跳', 'Second fallback']) : undefined, read);
        }
        table.push(j);
        take('save', literal(`π[${i}] ← ${j}`), [`只看 ${pattern.slice(0, i + 1)}。${j ? '首尾最长相同部分是 ' + pattern.slice(0, j) + '。' : '没有非空真前缀与后缀相同。'}写入 ${j}。`,
            `Read ${pattern.slice(0, i + 1)}. ${j ? 'Longest matching ends: ' + pattern.slice(0, j) + '.' : 'There is no nonempty proper border.'} Write ${j}.`], i === last - 1 ? ['prior', '倒数第二格', 'Penultimate cell'] : undefined);
    }
    i = last;
    const ends = pattern.slice(0, j);
    take('finish', literal(`π[${last}] = ${j}`), j ?
        [`${pattern} 的最长相同真前缀与后缀是 ${ends}，长度 ${j}。前后两段允许重叠。`,
            `The longest proper prefix of ${pattern} that ends the string is ${ends}, length ${j}. The two spans may overlap.`] :
        [`${pattern} 没有与后缀相同的非空真前缀，末格为 0。`,
            `No nonempty proper prefix of ${pattern} is also a suffix. The final cell is zero.`], completion('填完', 'Table complete'));
    return frames;
}
export const prefixFilm = film(prefixSteps);
export const kmptable = lab({
    title: ['KMP 前缀表', 'KMP prefix table'],
    cue: /KMP.{0,13}(?:建表|构造|生成|前缀表|前缀函数|失配表|next|prefix table|prefix function|failure table|preprocess)|(?:构造|求|计算).{0,7}(?:前缀函数|失配表)|(?:build|construct|compute).{0,14}(?:prefix function|prefix table|failure table)/i,
    why: ['末尾失配了两次，为什么表里还可以填 1？', 'How can the last entry be one after two mismatches?'],
    controls: [...initial].map((c, i) => pick('c' + i, '下标 ' + i + ' 的字符', 'Letter at ' + i, [['A', 'A'], ['B', 'B'], ['C', 'C']], alphabet.indexOf(c))),
    compare: ['c5', 0, 1], ...prefixFilm.clock,
    fields: [['last', '末格 π[5]', 'Final π[5]', '', 0], ['i', '当前下标 i', 'Current index i'], ['j', '候选长度 j', 'Candidate j'],
        ['checks', '字符比较次数', 'Letter comparisons'], ['table', '已填的表', 'Written cells']],
    inline: ['last', 'i', 'j', 'table'],
    data: (p, t) => {
        const a = prefixFilm.at(p, t).now;
        return [a.table[5] ?? '…', a.i, a.j, a.checks, a.table.join(' ')];
    },
    given: (p, zh) => zh ? `模式串 ${patternOf(p)}，下标从 0 起。π[i] 是到 i 为止，同时也是后缀的最长真前缀长度。不计整串。` :
        `Pattern ${patternOf(p)}, indexed from 0. At i, π[i] is the longest proper prefix length that also ends the part through i. Exclude the whole part.`,
    hint: ['点上排字母在 A、B、C 间切换，点 π 的任一格跳到写入时刻。回跳只动 j。', 'Tap a letter to cycle A, B, C. Tap any π cell to jump to its write. Watch i stay fixed on a fallback.'],
    assume: ['只构造模式串的前缀函数，不搜索原文。下标从 0 起，π 存长度，真前缀不能是整段。↺ 表示保持 i，重新比较。只统计字符比较。', 'Prefix-function construction only. Zero-based indices. Entries are lengths and exclude the entire substring. The loop arrow means retry without changing i. Count character comparisons only.'],
    math: [tex `0\leq\pi[i]\leq i`, tex `j>0,\ P[i]\ne P[j]\quad\Rightarrow\quad j\gets\pi[j-1]`],
    forecast: { at: 'end', direct: true, label: '末格的前缀长度', en: 'Final prefix length', unit: '',
        scale: () => ({ min: 0, max: 6, start: 0, step: 1 }), read: (p, t) => prefixFilm.at(p, t).now.table[5] ?? 0, explain: prefixFilm.clock.note },
    source: 'CP-Algorithms · Prefix function, Knuth–Morris–Pratt · Second optimization and final algorithm',
});
//# sourceMappingURL=structureslab-prefix.js.map