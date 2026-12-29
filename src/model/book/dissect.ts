/**
 * 把一篇论文拆开：叫什么、有哪几节、图和表和公式印在哪一块。全是纯函数，只在宿主端用。
 *
 * - 只看字在哪，不看图。图注说「图 1」，图就在图注和它上面那段正文之间；表题下面到正文之前是表。
 * - 公式照右边的编号「(3)」认，上下到正文为止，分子、分母、上下标都在里面。
 * - 认不准的宁可多带一点空白，不把图切掉一半。没编号的公式、算法框，导师自己说从哪句剪到哪句（`between`）。
 */
import type { ArticlePart, FoundArticle, PartKind } from './article.js'
import type { Cut } from './exam.js'
import { findChars } from './find.js'
import type { Mark } from './outline.js'
import { rowsOf } from './split.js'
import type { Row } from './split.js'
import type { BookPage, PageLine } from './types.js'

/** 比这厚的不拆：多半是一本书。 */
export const MOST_PAGES = 260
const MOST_PARTS = 80
/** 公式和它的编号至少离这么开。 */
const GAP = 0.022

const squeeze = (text: string): string => text.replace(/\s+/g, ' ').trim()
const round = (value: number): number => Math.round(value * 1e4) / 1e4
const HAN = /[\u3400-\u9fff]/

/** `solid`：正文、标题、别的图注，图和公式到它为止。 */
interface Bit extends Row { readonly h: number; readonly gaps: number; solid: boolean; caption?: { readonly kind: PartKind; readonly id: string; readonly no: string; /** 只有编号，题目在下一行。 */ readonly bare: boolean } }

/** 一行里有几处隔得很开：超过一个字的宽。`tall`：这一页的高是宽的几倍。 */
const gapsOf = ({ h, runs }: PageLine, tall: number): number => {
  const own = runs.filter(([, , text]) => text.trim() !== '').sort((a, b) => a[0] - b[0])
  return own.slice(1).filter(([x], i) => x - (own[i]![0] + own[i]![1]) > Math.max(0.011, h * tall)).length
}

/* ------------------------------------------------------------- 图注 */

// 「TABLE II」整个是罗马数字，第一个 I 不当成附录的字母
const EN_CAPTION = /^\s*(extended data |supplementary |supp\. ?)?(fig(?:ure)?\.?|table|tab\.)\s*((?![IVX]{2})[A-Z])?[.\-–]?(\d{1,3}(?:[.\-–]\d{1,3})?|[IVX]{1,5}(?![a-z]))\s*(.*)$/i
const ZH_CAPTION = /^\s*(附)?([图表])\s*([A-Z])?[.\-–]?(\d{1,3}(?:[.\-–—]\d{1,3})?)\s*(.*)$/
/** 正文里也会用「图 3 所示」开头。 */
const SAYS = /^(?:所示|中[^国文]|给出|展示|显示|列出|可[以知见]|是|为[^什]|表示|说明|反映|描述|比较了|的|和|与|及|以及|、|，|,|。|）|\)|了|则|对应)/
const roman = (text: string): number => [...text.toUpperCase()].reduce((sum, ch, i, all) => { const of = (one: string | undefined): number => ({ I: 1, V: 5, X: 10 })[one ?? ''] ?? 0; return sum + (of(ch) < of(all[i + 1]) ? -of(ch) : of(ch)) }, 0)
/** 这一行是不是一条图注，有多像。 */
function captionOf(text: string): { readonly kind: PartKind; readonly id: string; readonly no: string; readonly sure: number } | undefined {
  const en = EN_CAPTION.exec(text)
  const zh = en ? null : ZH_CAPTION.exec(text)
  const [, extra, word = '', letter, given = '', rest = ''] = en ?? zh ?? []
  if (given === '') return undefined
  const kind: PartKind = /^(?:表|tab)/i.test(word) ? 'table' : 'figure'
  const no = given.replace(/[–—-]/g, '.')
  const mark = letter?.toUpperCase() ?? (extra ? (/^ext/i.test(extra) ? 'E' : 'S') : '')
  const digits = /^\d/.test(no) ? no : String(roman(no))
  const sure = /^[.:：．|｜—–]/.test(rest) ? 3 : rest === '' ? 2 : zh ? (SAYS.test(rest) || rest.length > 60 ? 0 : 1) : /^[A-Z(“"]/.test(rest) && !/^(?:We|It|The \w+ (?:shows|gives))\b/.test(rest) ? 1 : 0
  return sure === 0 ? undefined : { kind, id: `${kind === 'table' ? 't' : 'f'}${mark}${digits}`, no: `${mark}${mark && letter ? '.' : ''}${given}`, sure }
}

/* ------------------------------------------------------------- 哪些是正文 */

/** 正文的字有多高：字数最多的那个高度。论文的小标题常常只比正文大一点，要量细一些。 */
function bodyOf(pages: readonly BookPage[]): number {
  const count = new Map<number, number>()
  for (const { lines } of pages) for (const { h, runs } of lines) { const key = Math.round(h * 2500) / 2500; count.set(key, (count.get(key) ?? 0) + runs.reduce((sum, [, , text]) => sum + text.length, 0)) }
  return [...count].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0
}
/** 双栏的论文，第一页的题目和摘要横跨两栏，单看这一页会当成单栏。先看别的页从哪里分开，再照同一条缝分。 */
function rowsIn(pages: readonly BookPage[]): Row[] {
  const rows = rowsOf(pages)
  const seams = pages.flatMap((_, i) => {
    const boxes = [...new Map(rows.filter(({ page }) => page === i + 1).map(({ col, box }) => [col, box])).values()].sort((a, b) => a.from - b.from)
    return boxes.length === 2 ? [(boxes[0]!.to + boxes[1]!.from) / 2] : []
  }).sort((a, b) => a - b)
  return seams.length > 0 && seams.length < pages.length && seams.length >= (pages.length - 1) * 0.4 ? rowsOf(pages, true, seams[Math.floor(seams.length / 2)]) : rows
}

function bitsOf(pages: readonly BookPage[]): Bit[] {
  const body = bodyOf(pages)
  const bits = rowsIn(pages).map((row): Bit => {
    const page = pages[row.page - 1]!
    const line = page.lines[row.line]!
    const wide = (row.right - row.x) / Math.max(0.05, row.box.to - row.box.from)
    const gaps = gapsOf(line, page.h / page.w)
    const letters = row.text.replace(/[^A-Za-z\u3400-\u9fff]/g, '').length
    return { ...row, h: line.h, gaps, solid: !row.loose && gaps === 0 && wide >= 0.66 && letters >= row.text.replace(/\s/g, '').length * 0.6 && line.h > body * 0.72 && line.h < body * 1.35 }
  })
  // 一段的最后一行常常很短：紧跟着写满的一行，又从左边开始，也算正文。图注下面不算，那里挨着的是表头
  const full = new Set(bits.filter(({ solid }) => solid))
  const named = new Set<Bit>()
  bits.forEach((bit, i) => {
    const last = bits[i - 1]
    if (!bit.loose && (captionOf(bit.text) || (last && named.has(last) && sameColumn(last, bit) && bit.y - last.low < last.h * 0.5))) named.add(bit)
    if (!bit.solid && !bit.loose && last && full.has(last) && !named.has(last) && sameColumn(last, bit) && bit.gaps === 0 && bit.edge && bit.y - last.low < bit.h * 0.75 && Math.abs(bit.h - last.h) < bit.h * 0.2) bit.solid = true
  })
  return bits
}
const sameColumn = (a: Row, b: Row): boolean => a.page === b.page && a.col === b.col

/** 每个编号只有一条图注：最像的那一条，一样像就取前面的。 */
function markCaptions(bits: readonly Bit[]): Bit[] {
  const best = new Map<string, { bit: Bit; sure: number }>()
  for (const bit of bits) {
    if (bit.loose) continue
    const found = captionOf(bit.text)
    if (!found) continue
    const had = best.get(found.id)
    if (had && had.sure >= found.sure) continue
    if (had) delete had.bit.caption
    bit.caption = { kind: found.kind, id: found.id, no: found.no, bare: found.sure === 2 }
    best.set(found.id, { bit, sure: found.sure })
  }
  return bits.filter(({ caption }) => caption !== undefined)
}

/** 一块地方，左右从哪到哪。 */
interface Span { readonly from: number; readonly to: number }
const over = ({ x, right }: Row, { from, to }: Span): boolean => Math.min(right, to) - Math.max(x, from) > Math.min(right - x, to - from) * 0.2

/** 图注有几行。前一行写满了，下一行才是接着的。 */
function captionBlock(head: Bit, own: readonly Bit[], span: Span): Bit[] {
  const out = [head]
  for (const bit of own.filter(({ y }) => y > head.y + head.h * 0.5).sort((a, b) => a.y - b.y)) {
    const last = out.at(-1)!
    if (!over(bit, span)) continue
    if (bit.caption || bit.gaps > 0 || bit.y - last.low > last.h * 0.9 || Math.abs(bit.h - last.h) > last.h * 0.2) break
    // 「TABLE I」自己占一行，题目在下一行；窄的表，题目也窄，看上一行说完了没有
    const full = last.right > span.to - (span.to - span.from) * 0.16
    const going = !/[.。]\s*$/.test(last.text) && (Math.abs(bit.x - last.x) < 0.012 || Math.abs(bit.x + bit.right - last.x - last.right) < 0.02) && last.right - last.x > (span.to - span.from) * 0.45
    if (!full && !going && !(out.length === 1 && head.caption!.bare)) break
    out.push(bit)
  }
  return out
}

/** 图注管多宽：双栏的论文里，大图横跨两栏。 */
function spanOf(head: Bit, own: readonly Bit[]): Span {
  const boxes = [...new Map(own.map(({ col, box }) => [col, box])).values()].sort((a, b) => a.from - b.from)
  const all = { from: Math.min(...boxes.map(({ from }) => from)), to: Math.max(...boxes.map(({ to }) => to)) }
  if (boxes.length < 2) return all
  const middle = (boxes[0]!.to + boxes[1]!.from) / 2
  if (head.x < middle - 0.02 && head.right > middle + 0.02) return all
  // 图注短，又靠左：旁边那一栏在图注上面什么正文都没有，下面才有，图多半也横跨过去了
  const beside = own.filter(({ col, solid }) => col !== head.col && solid)
  const above = own.filter(({ col, solid, low }) => col === head.col && solid && low <= head.y)
  if (above.length === 0 && head.y > 0.16 && beside.length > 0 && beside.every(({ y }) => y >= head.y - head.h)) return all
  return head.box
}

function figureCut(head: Bit, own: readonly Bit[], frame: Span): Cut | undefined {
  const span = spanOf(head, own)
  const words = captionBlock(head, own, span)
  const [first, last] = [head.y, Math.max(...words.map(({ low }) => low))]
  const rest = own.filter((bit) => !words.includes(bit) && over(bit, span))
  const walls = rest.filter(({ solid, caption }) => solid || caption)
  const roof = Math.max(frame.from, ...walls.filter(({ low }) => low <= first + 0.004).map(({ low }) => low))
  const floor = Math.min(frame.to, ...walls.filter(({ y }) => y >= last - 0.004).map(({ y }) => y))
  let [top, end] = [first, last]
  if (head.caption!.kind === 'table') {
    // 表一行挨着一行。先看下面有没有，没有再看上面
    const run = (down: boolean): readonly Bit[] => {
      const list = rest.filter(({ y, low }) => (down ? y >= last - 0.004 && low <= floor + 0.002 : low <= first + 0.004 && y >= roof - 0.002)).sort((a, b) => (down ? a.y - b.y : b.y - a.y))
      const out: Bit[] = []
      let at = down ? last : first
      for (const bit of list) { if ((down ? bit.y - at : at - bit.low) > 0.05) break; out.push(bit); at = down ? Math.max(at, bit.low) : Math.min(at, bit.y) }
      return out
    }
    const [below, above] = [run(true), run(false)]
    const cells = below.length >= 2 || below.length >= above.length ? below : above
    if (cells.length === 0) { if (floor - last >= 0.04) end = floor; else if (first - roof >= 0.04) top = roof; else return undefined }
    else { top = Math.min(first, ...cells.map(({ y }) => y)); end = Math.max(last, ...cells.map(({ low }) => low)) }
  } else if (first - roof >= 0.045) top = roof
  else if (floor - last >= 0.045) end = floor
  else return undefined
  return cut(head.page, span, Math.max(top === first ? first - 0.006 : top, 0), end + 0.006)
}
const cut = (page: number, { from, to }: Span, top: number, end: number): Cut => ({ page, x: round(Math.max(0, from)), y: round(Math.max(0, top)), w: round(Math.min(1, to) - Math.max(0, from)), h: round(Math.min(1, end) - Math.max(0, top)) })

/* ------------------------------------------------------------- 公式 */

// 点前面要有字母：「(A.1)」是编号，「(.012)」是回归表里的标准误
const NUMBER = /[（(]\s*((?:[A-Z]\.?)?\d{1,3}(?:[.\-–]\d{1,3})?)[a-z]?\s*[)）]\s*$/
/** 这一行最右边有没有公式的编号。编号自己占一行，或者和前面隔得很开。 */
function numberOf(bit: Bit, line: PageLine): string | undefined {
  const no = NUMBER.exec(bit.text)?.[1]
  if (no === undefined || bit.loose || bit.right < bit.box.to - 0.04) return undefined
  const own = line.runs.filter(([, , text]) => text.trim() !== '').sort((a, b) => a[0] - b[0])
  const alone = squeeze(bit.text).length <= no.length + 4
  const tail = own.at(-1)!
  const before = own.at(-2)
  return alone ? (bit.x > (bit.box.from + bit.box.to) / 2 ? no : undefined) : bit.gaps > 0 && before && NUMBER.test(tail[2].trim()) && squeeze(tail[2]).length <= no.length + 4 && tail[0] - (before[0] + before[1]) > GAP ? no : undefined
}

function formulasOf(bits: readonly Bit[], pages: readonly BookPage[], body: number): ArticlePart[] {
  const out: ArticlePart[] = []
  const heads = bits.flatMap((bit) => { const no = numberOf(bit, pages[bit.page - 1]!.lines[bit.line]!); return no === undefined ? [] : [{ bit, no }] })
  let last = 0
  for (const [i, { bit, no }] of heads.entries()) {
    // 编号一个一个往上走；跳得太远的多半是别的括号
    const plain = /^\d+$/.test(no) ? Number(no) : undefined
    if (plain !== undefined && (plain <= last || plain > last + 4)) continue
    const id = `e${no.replace(/[–-]/g, '.').replace(/^([A-Z])\./, '$1')}`
    if (out.some((one) => one.id === id)) continue
    const near = bits.filter((one) => sameColumn(one, bit))
    /** 挨着的两条公式，从中间分开。 */
    const half = (other: Bit | undefined, down: boolean): number => (other && sameColumn(other, bit) ? (down ? (bit.low + other.y) / 2 : (other.low + bit.y) / 2) : down ? 1 : 0)
    const [ceiling, ground] = [half(heads[i - 1]?.bit, false), half(heads[i + 1]?.bit, true)]
    let [top, end] = [bit.y, bit.low]
    const taken = new Set<Bit>([bit])
    for (let grew = true; grew;) {
      grew = false
      for (const one of near) {
        if (taken.has(one) || one.solid || one.caption || one.y + one.h / 2 < ceiling || one.y + one.h / 2 > ground) continue
        if (one.y - end > body * 0.9 || top - one.low > body * 0.9 || Math.min(one.y, top) < bit.y - 0.1 || Math.max(one.low, end) > bit.low + 0.1) continue
        taken.add(one); [top, end] = [Math.min(top, one.y), Math.max(end, one.low)]; grew = true
      }
    }
    // 根号、大括号、分数线比字高一截，多留一点；留到正文为止
    const [roof, floor] = [Math.max(0, ...near.filter(({ solid, low }) => solid && low <= top + 0.002).map(({ low }) => low)), Math.min(1, ...near.filter(({ solid, y }) => solid && y >= end - 0.002).map(({ y }) => y))]
    const text = squeeze([...taken].sort((a, b) => a.y - b.y || a.x - b.x).map((one) => one.text).join(' ').replace(NUMBER, ''))
    if (plain !== undefined) last = plain
    out.push({ id, kind: 'formula', no, text: text.slice(0, 120), cuts: [cut(bit.page, bit.box, Math.max(Math.min(roof + body * 0.22, top - 0.002), top - body * 0.7), Math.min(Math.max(floor - body * 0.05, end + 0.002), end + body * 0.7))] })
  }
  return out
}

/* ------------------------------------------------------------- 论文叫什么，有哪几节 */

const ABSTRACT = /^\s*[【\[]?\s*(?:abstract|a\s?b\s?s\s?t\s?r\s?a\s?c\s?t|(?:内容|中文)?摘\s*要|提\s*要)\s*[】\]]?\s*(?:[:：.．—–-]|$|\s)/i
const REFERENCES = /^\s*[【\[]?\s*(?:\d{1,2}\.?\s+|[IVX]+\.\s+)?(?:references(?: and notes)?|bibliography|works cited|literature cited|参\s*考\s*文\s*献|引用文献|参考书目|主要参考文献)\s*[】\]]?\s*[:：]?\s*$/i
const PUBLISHED = /arxiv:\s*\d{4}\.\d{4,5}|\bdoi\b\s*[:：.]|doi\.org\/|\b(?:received|accepted|revised)\b.{0,16}\d{4}|收稿日期|中图分类号|基金项目|文献标[识志]码/i
const THESIS = /学位论文|(?:本科|硕士|博士|毕业)(?:生)?(?:毕业|学位)?(?:论文|设计)|\b(?:thesis|dissertation)\b/i
const REPORT = /(课程设计报告|实验报告|大作业报告|实习报告|实训报告|项目报告|course project report|lab report|experiment report)/i
const BOOKISH = /^\s*(?:第\s*[一二三四五六七八九十\d]+\s*章|chapter\s+(?:\d+|[ivx]+)\b)/i
const PAPER_SECTION = /^(?:\d+[.．]?\s*|[IVX]+\.\s*)?(introduction|related work|background|method(?:ology|s)?|experiments?|evaluation|results?|discussion|conclusions?|acknowledg(?:e)?ments?)\b/i

const NOT_TITLE = /arxiv|doi|https?:|journal of|proceedings|conference|transactions|preprint|published|copyright|©|^\s*vol\b|学报|期刊|第\s*\d+\s*[卷期]|^\s*(?:research )?(?:article|letter|review|paper)s?\s*$|^[^A-Za-z\u3400-\u9fff]*$/i
function titleOf(bits: readonly Bit[]): string | undefined {
  const first = bits.filter(({ page }) => page === 1)
  const stop = first.find(({ text }) => ABSTRACT.test(text))?.y ?? 0.5
  const top = first.filter(({ y, text }) => y < Math.min(stop, 0.6) && !NOT_TITLE.test(text)).sort((a, b) => a.y - b.y)
  const groups: Bit[][] = []
  for (const bit of top) { const last = groups.at(-1)?.at(-1); if (last && Math.abs(last.h - bit.h) < last.h * 0.12 && bit.y - last.low < last.h * 1.2) groups.at(-1)!.push(bit); else groups.push([bit]) }
  const named = groups.map((group) => ({ h: Math.max(...group.map(({ h }) => h)), text: joined(group.map(({ text }) => text)) })).filter(({ text }) => text.length <= 260 && text.length >= (HAN.test(text) ? 5 : 10))
  return named.sort((a, b) => b.h - a.h)[0]?.text
}
/** 几行接成一句：中文不加空格，断在行尾的英文单词接回去。末尾的脚注记号不要。 */
const joined = (lines: readonly string[]): string => squeeze(lines.map(squeeze).reduce((all, line) => (all === '' ? line : /[a-z]-$/.test(all) && /^[a-z]/.test(line) ? all.slice(0, -1) + line : HAN.test(all.at(-1)!) && HAN.test(line[0] ?? '') ? all + line : `${all} ${line}`), '')).replace(/[\s∗*†‡§¶⋆\d,]*[∗*†‡§¶⋆][\s∗*†‡§¶⋆\d,]*$/, '')

const NAMED = /^(?:abstract|introduction|background|related works?|literature review|preliminaries|theoretical framework|(?:materials and )?methods?(?: and materials)?|methodology|approach|our approach|(?:the )?model|data(?: and methods?)?|experiments?|experimental (?:setup|results)|evaluation|(?:main )?results?(?: and discussion)?|findings|discussion(?: and conclusions?)?|analysis|limitations|conclusions?(?: and .{3,30})?|concluding remarks|acknowledge?ments?|references(?: and notes)?|bibliography|appendi(?:x|ces)\b.{0,60}|supplementary .{3,40}|(?:内容|中文)?摘\s*要|引\s*言|绪\s*论|前\s*言|导\s*论|问题的提出|文献(?:综述|回顾)|相关(?:工作|研究)|研究(?:方法|设计|假设|结果)|(?:材料|资料|对象|数据)(?:与|和)方法|方\s*法|实\s*验|结\s*果(?:与(?:分析|讨论))?|讨\s*论|结\s*论|结\s*语|余\s*论|致\s*谢|参\s*考\s*文\s*献|附\s*录.{0,30})$/i
const DOTTED = /^(\d{1,2})(?:[.．](\d{1,2}))?[.．、]?\s*(?![.．\d%])(\S.*)$/
const LETTERED = /^([IVX]{1,5}|[A-H])[.．]\s+([A-Z].*)$/
const ZH_BIG = /^([一二三四五六七八九十]{1,3})\s*[、.．]\s*(\S.*)$/
const ZH_SMALL = /^[（(]\s*([一二三四五六七八九十]{1,3})\s*[)）]\s*(\S.*)$/
const zhNumber = (text: string): number => { const at = text.indexOf('十'); const of = (ch: string | undefined): number => '一二三四五六七八九'.indexOf(ch ?? ' ') + 1; return at < 0 ? of(text) : (at === 0 ? 1 : of(text[0])) * 10 + of(text[at + 1]) }

/** 论文里的一节节。编号要一个接一个：1 后面找 2，3 里面找 3.1、3.2，正文里列的几条不算。 */
export function sectionsOf(pages: readonly BookPage[]): Mark[] {
  return headings(bitsOf(pages), bodyOf(pages)).map(({ title, bit, level }) => ({ title, page: bit.page, level }))
}
function headings(bits: readonly Bit[], body: number): { readonly title: string; readonly bit: Bit; readonly level: number }[] {
  const out: { title: string; bit: Bit; level: number }[] = []
  // 不同的编法各记各的数，只要用得最多的那一种
  const styles = new Map<string, { title: string; bit: Bit; level: number }[]>()
  const at = new Map<string, [big: number, small: number]>()
  const add = (style: string, big: number | undefined, small: number | undefined, bit: Bit, title: string): void => {
    const [had, inner] = at.get(style) ?? [0, 0]
    const level = small === undefined ? 1 : 2
    if (level === 1 ? big! < had + 1 || big! > had + 2 : (big !== undefined && big !== had) || small! < inner + 1 || small! > inner + 2) return
    at.set(style, level === 1 ? [big!, 0] : [had, small!])
    styles.set(style, [...styles.get(style) ?? [], { title, bit, level }])
  }
  bits.forEach((bit, i) => {
    const text = squeeze(bit.text)
    if (bit.loose || bit.caption || bit.gaps > 1 || text.length < 2 || text.length > 90 || /[;；,，。]$/.test(text) || bit.h < body * 0.95) return
    const plain = text.replace(/[【】\[\]:：.．]/g, '').trim()
    // 标题自己占一行，上面空出一截，不然就是正文里的一句
    const last = bits[i - 1]
    const apart = !last || !sameColumn(last, bit) || bit.y - last.low > bit.h * 0.4 || bit.h > body * 1.08
    const wide = (bit.right - bit.x) / Math.max(0.05, bit.box.to - bit.box.from)
    if (!apart || (wide > 0.9 && bit.h < body * 1.08)) return
    // 表头里也有「Model」「结果」：同一行旁边还有别的字，就不是小标题
    if ([last, bits[i + 1]].some((one) => one && sameColumn(one, bit) && Math.min(one.low, bit.low) - Math.max(one.y, bit.y) > bit.h * 0.5)) return
    if (NAMED.test(plain)) { out.push({ title: text, bit, level: 1 }); return }
    const dotted = DOTTED.exec(text)
    if (dotted && /^[A-Z\u3400-\u9fff“"]/.test(dotted[3]!) && !/[a-z][.]$/.test(text)) { add('dotted', Number(dotted[1]), dotted[2] === undefined ? undefined : Number(dotted[2]), bit, text); return }
    const lettered = LETTERED.exec(text)
    if (lettered) { const [, mark = ''] = lettered; const small = /^[A-H]$/.test(mark) && (at.get('roman')?.[0] ?? 0) > 0; add('roman', small ? undefined : roman(mark), small ? mark.charCodeAt(0) - 64 : undefined, bit, text); return }
    const big = ZH_BIG.exec(text)
    if (big) { add('han', zhNumber(big[1]!), undefined, bit, text); return }
    const small = ZH_SMALL.exec(text)
    if (small) add('han', undefined, zhNumber(small[1]!), bit, text)
  })
  const main = [...styles.values()].filter((list) => list.filter(({ level }) => level === 1).length >= 2).sort((a, b) => b.length - a.length)[0] ?? []
  const all = [...out, ...main].sort((a, b) => bits.indexOf(a.bit) - bits.indexOf(b.bit))
  // 每页顶上重复印的不算
  const seen = new Set<string>()
  return all.filter(({ title }) => { const key = title.toLowerCase().replace(/\s/g, ''); if (seen.has(key)) return false; seen.add(key); return true })
}

/** 拆开一篇。`sure`：学习者说了这是论文，看着不像也照拆。 */
export function dissect(pages: readonly BookPage[], sure = false): FoundArticle {
  if (pages.length === 0 || pages.length > MOST_PAGES) return { likely: false, parts: [] }
  const front = pages.slice(0, 12).flatMap(({ lines }, i) => lines.map((line) => ({ page: i + 1, text: line.runs.map(([, , text]) => text).join('') })))
  const early = front.filter(({ page }) => page <= 3)
  const abstract = front.some(({ text }) => ABSTRACT.test(text))
  const listed = pages.some(({ lines }, i) => i >= Math.floor(pages.length * 0.3) - 1 && lines.some((line) => REFERENCES.test(line.runs.map(([, , text]) => text).join(''))))
  const published = early.some(({ text }) => PUBLISHED.test(text))
  const isReport = pages[0] ? REPORT.test(pages[0].lines.slice(0, 6).map((line) => line.runs.map(([, , text]) => text).join('')).join('\n')) : false
  const isThesis = early.some(({ text }) => THESIS.test(text))
  const bookish = pages.reduce((sum, { lines }) => sum + (lines.some((line) => BOOKISH.test(line.runs.map(([, , text]) => text).join(''))) ? 1 : 0), 0) >= 3
  const paperSections = new Set(pages.flatMap(({ lines }) => lines.flatMap((line) => { const m = PAPER_SECTION.exec(line.runs.map(([, , text]) => text).join('').trim()); return m ? [m[1]!.toLowerCase().slice(0, 5)] : [] }))).size
  // 教材里也有「Introduction」「Methods」，书末也有参考文献：只凭节名时，太长的不算
  const sections = paperSections >= 3 && (pages.length <= 60 || isThesis)
  const likely = !isReport && (!bookish || isThesis) && ((listed && (abstract || published || sections)) || (abstract && published))
  if (!likely && !sure) return { likely, parts: [] }
  const bits = bitsOf(pages)
  const body = bodyOf(pages)
  const captions = markCaptions(bits)
  for (const { bit } of headings(bits, body)) bit.solid = true
  const frame = { from: Math.max(0, Math.min(1, ...bits.map(({ y }) => y)) - 0.012), to: Math.min(1, Math.max(0, ...bits.map(({ low }) => low)) + 0.012) }
  const parts = captions.flatMap((head): ArticlePart[] => {
    const own = bits.filter(({ page }) => page === head.page)
    const found = figureCut(head, own, frame)
    const words = captionBlock(head, own, spanOf(head, own))
    return found ? [{ id: head.caption!.id, kind: head.caption!.kind, no: head.caption!.no, text: joined(words.map(({ text }) => text)).slice(0, 300), cuts: [found] }] : []
  })
  const all = [...parts, ...formulasOf(bits, pages, body)].filter(({ id }, i, list) => list.findIndex((one) => one.id === id) === i)
  const title = titleOf(bits)
  return { likely, ...(title === undefined ? {} : { title }), parts: all.sort((a, b) => a.cuts[0]!.page - b.cuts[0]!.page).slice(0, MOST_PARTS) }
}

/** 导师自己说从哪句剪到哪句：没编号的公式、算法框、摘要里的一句话。说不通就写清原因。 */
export function between(page: BookPage, no: number, from: string, to = from): Cut | string {
  const [start, end] = [findChars(page, from), findChars(page, to)]
  if (!start) return `"from" ${JSON.stringify(from)} is not on sheet ${no}; copy a few words exactly as book_read gives them`
  if (!end) return `"to" ${JSON.stringify(to)} is not on sheet ${no}; copy a few words exactly as book_read gives them`
  const rows = rowsOf([page], false)
  const [a, b] = [rows.findIndex(({ line }) => line === start[0]!.line), rows.findIndex(({ line }) => line === end.at(-1)!.line)]
  if (a < 0 || b < 0 || rows[a]!.loose || rows[b]!.loose) return `the position of those words on sheet ${no} is not known, because the sheet is a scan; use a "page" action instead`
  if (b < a) return '"to" comes before "from" on that sheet'
  if (rows[a]!.col !== rows[b]!.col) return '"from" and "to" are in different columns; clip them one at a time'
  const own = rows.slice(a, b + 1).filter(({ loose }) => !loose)
  const [top, low] = [Math.min(...own.map(({ y }) => y)), Math.max(...own.map((row) => row.low))]
  if (low - top > 0.6) return 'that is most of the sheet; clip only the lines you are going to talk about'
  const span = { from: Math.min(rows[a]!.box.from, ...own.map(({ x }) => x - 0.01)), to: Math.max(rows[a]!.box.to, ...own.map(({ right }) => right + 0.01)) }
  return cut(no, span, top - 0.006, low + 0.007)
}
/** 剪下来的一块里印着哪几行字。 */
export const linesIn = ({ lines }: Pick<BookPage, 'lines'>, { x, y, w, h, low }: Cut): PageLine[] => lines.filter((line) => { const [middle, runs] = [line.y + line.h / 2, line.runs]; const at = Math.min(...runs.map(([left]) => left)); return !line.loose && middle >= y && middle <= (low ?? y + h) && at >= x - 0.01 && at <= x + w })
