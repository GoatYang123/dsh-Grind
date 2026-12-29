/**
 * 选择题的选项：导师写的「正确答案」对得上哪一项，和题里有没有拿字母、第几项来指选项。小测和白板上的提问都用它。
 *
 * 选项打乱以后，解析里的「选 B 错在……」就指到别的选项上去了。改写解析会改错变量名，所以提到了位置的题不打乱，照导师给的顺序放。
 */
const LETTERS = 'ABCDEF'
/** 公式和代码里的字母是变量，不是选项。 */
const wordsOf = (text: string): string => text.replace(/\$\$[^$]*\$\$|\$[^$]*\$|`[^`]*`/g, ' ')
const half = (text: string): string => text.replace(/[\uff01-\uff5e]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0)).replace(/\u3000/g, ' ')
/** 开头自己带的「B.」「（B）」「选项 B：」。 */
const TAG = /^\s*(?:(?:选项|选|答案|option|choice|answer)\s*)?[(（[【]?\s*([A-Fa-f])\s*(?:[)）\]】]\s*[.．、:：]?|[.．](?![\p{ID_Continue}$])|[、:：])\s*(?=\S)/iu
/** 单位和代码区分大小写。句号、排版用的空格和数学分隔符仍可宽容。 */
const plain = (text: string): string => half(text).replace(/[$\s\u200b]/g, '').replace(/\\(?:left|right|displaystyle|[,;:! ])/g, '').replace(/[.。;；,，!！]+$/, '')

/** 导师给每个选项都自己标了 A、B、C：界面上会再标一次，去掉。标得不全、不按顺序的不动，那可能就是内容。 */
export function bareOptions(options: readonly string[]): string[] {
  const tags = options.map((option) => TAG.exec(option))
  const bare = options.map((option, i) => option.slice(tags[i]?.[0].length ?? 0).trim())
  return options.length > 1 && tags.every((tag, i) => tag?.[1]!.toUpperCase() === LETTERS[i]) && new Set(bare).size === bare.length ? bare : [...options]
}

/** 「正确答案」是选项里的哪一项。差个空格、句号、`$`，带着「B.」，或者只写了一个字母，都认得；认不准就是 undefined。 */
export function optionOf(options: readonly string[], answer: string): string | undefined {
  if (options.includes(answer)) return answer
  const only = (test: (option: string) => boolean): string | undefined => { const found = options.filter(test); return found.length === 1 ? found[0] : undefined }
  const same = only((option) => plain(option) === plain(answer))
  if (same !== undefined) return same
  const tag = TAG.exec(answer)
  const named = tag && options[LETTERS.indexOf(tag[1]!.toUpperCase())]
  // 字母和后面的字说的是同一项才算
  if (tag) { const rest = plain(answer.slice(tag[0].length)); const found = only((option) => plain(option) === rest || plain(option.replace(TAG, '')) === rest); return found !== undefined && named === found ? found : undefined }
  const letter = /^\s*(?:选项|选|答案[是为:：]?|option|choice|answer)?\s*[(（]?\s*([A-Fa-f])\s*[)）]?\s*[.。]?\s*$/i.exec(answer)
  return letter ? options[LETTERS.indexOf(letter[1]!.toUpperCase())] : undefined
}

/** 把一道题的选项和答案理顺：答案换成选项的原文。认不出是哪一项的，答案原样留着。 */
export function tidied({ options, answer }: { readonly options: readonly string[]; readonly answer: string }): { options: string[]; answer: string } {
  const bare = bareOptions(options)
  const found = optionOf(options, answer)
  return { options: bare, answer: (found === undefined ? optionOf(bare, answer) : bare[options.indexOf(found)]) ?? answer }
}

/** 英文里句首的 A 多半是冠词；后面跟着动词的，才是在说选项 A。 */
const ARTICLE = /^\s+(?!(?:is|was|and|or|has|does|would|could|can|gives|says|uses|forgets|ignores|mixes|adds|only|also|treats|assumes|confuses|fails|works|looks|comes|leaves|swaps)\b)[a-z]/
const NTH = /(?:选项?|答案(?:是|为)?|第)\s*[(（]?[a-f](?![a-z0-9_])|第\s*[一二三四五六1-6]\s*(?:个\s*)?(?:选项|答案|项|个)(?!人|月|年|星期|例子|步|数|坐标|分量|方程|式|字|词|行|列|格|条件|因子|样本)|(?:最后|前|后|上述|以上|上面|下面)\s*[一二两三四]\s*(?:个\s*)?(?:选项|答案|项)|\b(?:first|second|third|fourth|fifth|last)\s+(?:option|choice|answer|one)\b|\b(?:option|choice|answer)\s*[(（]?(?:[A-F]|[1-6])\b/i
/** 解析里有没有用字母或者「第几项」来指选项。宁可多认：认错了，这一题只是不打乱。 */
export function pointsByPlace(text: string, count: number): boolean {
  const words = half(wordsOf(text))
  if (NTH.test(words)) return true
  const mine = LETTERS.slice(0, count)
  for (const { 0: letter, index } of words.matchAll(/(?<![A-Za-z0-9'\-]|维生素|矩阵|事件|集合|向量|点|角|物质|血型|染色体|变量|随机变量|基因)[A-F](?![A-Za-z0-9'\-])/g)) {
    if (mine.includes(letter) && !(letter === 'A' && ARTICLE.test(words.slice(index + 1)))) return true
  }
  return false
}

const TOGETHER = /^(?:以上|上述|上面)|(?:以上|上述|上面)(?:都|全|皆|均|各|几|两|三|四|选项|说法|答案)|\b(?:all|none|both|neither|any)\s+of\s+(?:the\s+)?(?:above|these|them)\b|\bthe above\b|^(?:both\s+|only\s+|只有\s*|仅\s*)?[A-F](?:\s*(?:、|,|\/|和|与|及|and|&|or)\s*[A-F])+\s*(?:都|均|全|皆)?\s*(?:对|正确|不对|错|are\s+(?:right|correct|true|wrong))?$/i
/** 这几个选项只能照原来的顺序放：选项里说「以上都对」「A 和 C」，或者题干、解析里点着位置说话。 */
export const keepsOrder = ({ question, options, why }: { readonly question: string; readonly options: readonly string[]; readonly why: string }): boolean =>
  options.some((option) => TOGETHER.test(half(wordsOf(option)).trim())) || pointsByPlace(question, options.length) || pointsByPlace(why, options.length)
