/** 只认中文词后面的英文括注。公式和代码里的括号不碰。 */
const PIECES = /(\$\$[^$]*\$\$|\$[^$]*\$|`[^`]*`)/;
const NAME = /(?<=[㐀-鿿”」》])\s*[（(]\s*([A-Za-z][A-Za-z0-9 .,'’&\-–éö]{2,60}?)\s*[)）]/g;
function dropSeen(text, seen) {
    return text.split(PIECES).map((piece, i) => (i % 2 === 1 ? piece : piece.replace(NAME, (all, name) => {
        const key = name.toLowerCase();
        if (seen.has(key))
            return '';
        seen.add(key);
        return all;
    }))).join('');
}
export function namedOnce(one) {
    const seen = new Set();
    const question = dropSeen(one.question, seen);
    const options = one.options.map((option) => dropSeen(option, seen));
    const at = one.options.indexOf(one.answer);
    const why = dropSeen(one.why, seen);
    // 去掉以后两个选项变得一样，说明考的就是这个英文名：选项不动
    if (new Set(options).size !== new Set(one.options).size)
        return { ...one, question, why };
    return { ...one, question, options, answer: at < 0 ? one.answer : options[at], why };
}
//# sourceMappingURL=once.js.map