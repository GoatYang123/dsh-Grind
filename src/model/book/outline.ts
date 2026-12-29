/** 从一本书的字里认出目录、每章到第几张为止，和印的页码。书里带着书签就用书签的。全是纯函数，只在宿主端用。 */
import { lineText } from './types.js'
import type { BookKind, BookPage, Chapter } from './types.js'

export interface Mark { readonly title: string; readonly page: number; readonly level: number }

const squeeze = (text: string): string => text.replace(/\s+/g, ' ').trim()
const bare = (text: string): string => text.replace(/\s+/g, '').toLowerCase()
const NUM = '[一二三四五六七八九十百零〇两\\d]+'
const BIG = new RegExp(`^(第\\s*${NUM}\\s*[章讲课篇]|第\\s*${NUM}\\s*(单元|部分)|(chapter|unit|part|lesson|lecture|module)\\s+(\\d+|[ivx]+)\\b)`, 'i')
const SMALL = new RegExp(`^(第\\s*${NUM}\\s*节|§\\s*\\d|\\d{1,2}[.．]\\d{1,2}(?![.．\\d])\\s*[^\\d\\s.,%])`, 'i')
/** 目录里的一行：标题，一串点，页码。 */
const TOC_LINE = /^(.*?\D)[\s.．…·•_—-]*?(\d{1,4})$/
/** 不用学的那几页。 */
const SKIP = /^(目\s*录|封面|封底|版权页?|书名页|扉页|contents|table of contents|outline|cover|title page|copyright|copyright page)$/i
const SLIDE_PLACEHOLDER = /^(?:slide|幻灯片(?:\s*编号)?)\s*\d+$/i
const SLIDE_PREFIX = /^slide\s+\d+\s*[:：\-—]\s*/i
// `\b` 只认英文字母，中文后面不能用它
const PART_WRAP = /^(?:part\b|第\s*[一二三四五六七八九十\d]+\s*部分)/i
const CHAPTER_HEAD = /^(?:ch(?:apter)?\s*\d+\b|第\s*[一二三四五六七八九十\d]+\s*章)/i
const ZH_SECTION = /^[一二三四五六七八九十]{1,3}\s*[、.．]\s*\S/

/** 一页里正文的字有多高：字数最多的那个高度。 */
export function bodyHeight(pages: readonly BookPage[]): number {
  const count = new Map<number, number>()
  for (const { lines } of pages) for (const line of lines) { const h = Math.round(line.h * 500) / 500; count.set(h, (count.get(h) ?? 0) + lineText(line).length) }
  return [...count].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0
}
/** 目录页上的一行行：标题和页码隔得很开，读出来是两截，照高低拼回去。不是目录页就是空的。 */
function tocOf({ lines }: BookPage): { title: string; no: number }[] {
  const rows: { y: number; h: number; text: string }[] = []
  for (const line of lines) {
    const row = rows.find(({ y, h }) => Math.abs(y - line.y) < h * 0.5)
    if (row) row.text += ` ${lineText(line)}`
    else rows.push({ y: line.y, h: line.h, text: lineText(line) })
  }
  const found = rows.flatMap(({ text }) => { const [, title = '', no] = TOC_LINE.exec(squeeze(text)) ?? []; const plain = title.replace(/[\s.．…·•_—-]+$/, ''); return no !== undefined && plain.length >= 2 && plain.length <= 60 ? [{ title: plain, no: Number(no) }] : [] })
  const rising = found.filter(({ no }, i) => i === 0 || no >= found[i - 1]!.no).length
  return found.length >= 4 && found.length >= rows.length * 0.5 && rising >= found.length * 0.9 ? found : []
}

/** 照书自己的目录来。印的页码对不上第几张时用不了。 */
function fromToc(pages: readonly BookPage[], shift: number | undefined, total: number): Mark[] {
  if (shift === undefined) return []
  const rows = pages.slice(0, 40).flatMap(tocOf)
  const known = rows.filter(({ title }) => BIG.test(title) || SMALL.test(title))
  return (known.length >= 2 ? known : rows).map(({ title, no }) => ({ title, page: no + shift, level: known.length >= 2 && !BIG.test(title) ? 2 : 1 })).filter(({ page }) => page <= total)
}

function fromText(pages: readonly BookPage[]): Mark[] {
  const body = bodyHeight(pages)
  const found: Mark[] = []
  pages.forEach((page, i) => {
    if (tocOf(page).length > 0) return
    for (const line of page.lines) {
      const title = squeeze(lineText(line))
      if (title.length < 2 || title.length > 44 || /[。；;，,]$/.test(title)) continue
      const level = BIG.test(title) ? 1 : SMALL.test(title) ? 2 : 0
      // 正文里也会写「第三章讲过」，所以要比正文大，或者自己占一行又很短
      if (level === 0 || (line.h < body * 1.12 && (title.length > 24 || line.h < body * 0.98))) continue
      found.push({ title, page: i + 1, level })
    }
  })
  // 每页顶上重复印的章名不算新的一章
  const seen = new Set<string>()
  const main = found.filter(({ title }) => { const key = bare(title); if (seen.has(key)) return false; seen.add(key); return true })
  if (main.length >= 2) return main
  // 无「第X章」的中文复习笔记/讲义，回退识别顶层「一、二、三」标题
  const zh: Mark[] = []
  pages.forEach((page, i) => {
    if (tocOf(page).length > 0) return
    for (const line of page.lines) {
      const title = squeeze(lineText(line))
      if (title.length < 3 || title.length > 40 || /[。；;，,]$/.test(title) || !ZH_SECTION.test(title)) continue
      if (line.h < body * 0.98) continue
      zh.push({ title, page: i + 1, level: 1 })
    }
  })
  const zhSeen = new Set<string>()
  const zhDedup = zh.filter(({ title }) => { const key = bare(title); if (zhSeen.has(key)) return false; zhSeen.add(key); return true })
  return zhDedup.length > main.length ? zhDedup : main
}

/** 幻灯片：每张最大的那行字就是题目。 */
function fromSlides(pages: readonly BookPage[]): Mark[] {
  return pages.flatMap(({ lines }, i) => {
    const top = lines.filter(({ y }) => y < 0.55)
    const big = Math.max(0, ...top.map(({ h }) => h))
    const title = squeeze(top.filter(({ h }) => h > big * 0.92).slice(0, 2).map(lineText).join(' '))
    return title.length >= 2 && !SKIP.test(title) ? [{ title: title.slice(0, 60), page: i + 1, level: 1 }] : []
  }).filter(({ title }, i, all) => bare(title) !== bare(all[i - 1]?.title ?? ''))
}

/** 若顶层有 Part 包装层且下面含 Chapter 与三级小节，仅在 Part 子树内解包降级，保留各章小节。 */
function unwrapParts(marks: readonly Mark[]): Mark[] {
  const hasWrap = marks.some((mark) => mark.level === 1 && PART_WRAP.test(mark.title))
    && marks.some((mark) => mark.level === 2 && CHAPTER_HEAD.test(mark.title))
    && marks.some((mark) => mark.level >= 3)
  if (!hasWrap) return [...marks]
  let inPart = false
  return marks.flatMap((mark): Mark[] => {
    if (mark.level === 1) {
      inPart = PART_WRAP.test(mark.title)
      return inPart ? [] : [mark]
    }
    return [inPart ? { ...mark, level: Math.max(1, mark.level - 1) } : mark]
  })
}

/** 只有一条最上面的（多半是书名），就把它拆开，用下面一层。 */
function lift(marks: readonly Mark[]): Mark[] {
  let list = [...marks]
  for (let i = 0; i < 3; i += 1) {
    const top = Math.min(...list.map(({ level }) => level))
    if (list.filter(({ level }) => level === top).length > 1 || !list.some(({ level }) => level > top)) break
    list = list.filter(({ level }) => level > top)
  }
  const top = Math.min(...list.map(({ level }) => level))
  return list.map((mark) => ({ ...mark, level: mark.level - top + 1 })).filter(({ level }) => level <= 2)
}

/** 这个标题是不是在那一页的开头。不是的话，前一章的结尾也在这一页上。 */
function atTop(page: BookPage | undefined, title: string): boolean {
  const lines = (page?.lines ?? []).filter(({ y }) => y > 0.05)
  const at = lines.findIndex((line) => { const text = bare(lineText(line)); return text.length > 1 && (bare(title).startsWith(text) || text.startsWith(bare(title))) })
  return at < 0 || at <= 1
}

export const MAX_CHAPTERS = 300
/** 没有书签和目录时，分批取标题。文件末尾还没读过，就不能断言预览里的最后一章覆盖余下的页。 */
export const headingsOf = (pages: readonly BookPage[], kind: BookKind): Mark[] => kind === 'slides' ? fromSlides(pages) : fromText(pages)

export function chaptersOf(pages: readonly BookPage[], bookmarks: readonly Mark[], kind: BookKind, shift?: number, total = pages.length): Chapter[] {
  const usable = bookmarks.map((mark) => ({ ...mark, title: squeeze(mark.title).slice(0, 80) })).filter(({ title, page }) => title !== '' && !SKIP.test(title) && page >= 1 && page <= total)
  const ratio = pages[0] ? pages[0].w / pages[0].h : 0
  const placeholders = usable.filter(({ title }) => SLIDE_PLACEHOLDER.test(title)).length
  const prefixed = usable.filter(({ title }) => SLIDE_PREFIX.test(title)).length
  // 导出的 PPT PDF 常带「Slide N / 幻灯片编号 N」占位书签，改按每页最大标题提取
  const slideKind = kind === 'slides' || (usable.length >= 3 && placeholders >= usable.length * 0.5)
  const cleaned = !slideKind && ratio >= 1.25 && usable.length >= 3 && prefixed >= usable.length * 0.5
    ? usable.map((mark) => ({ ...mark, title: mark.title.replace(SLIDE_PREFIX, '').trim() })).filter(({ title }) => title !== '' && !SKIP.test(title))
    : usable
  // 幻灯片的书签会把重名的写成「（2）」，不如看每张最大的那行字
  let marks = slideKind && pages.length === total ? fromSlides(pages) : lift(unwrapParts(cleaned))
  if (marks.length < 2 && !slideKind) marks = lift(fromToc(pages, shift, total))
  if (marks.length < 2 && pages.length === total) marks = lift(slideKind ? cleaned : fromText(pages))
  if (marks.length < 2) return []
  marks = [...marks].sort((a, b) => a.page - b.page).slice(0, MAX_CHAPTERS)
  const all = marks.map(({ title, page, level }, i): Chapter => {
    const next = marks.slice(i + 1).find((other) => other.level <= level)
    const to = next === undefined ? total : atTop(pages[next.page - 1], next.title) ? next.page - 1 : next.page
    return { title, level: level === 1 ? 1 : 2, from: page, to: Math.max(page, to) }
  })
  // 正文第 1 页之前的封面、书名，不当成一章
  const body = all.filter(({ to }) => to > (shift ?? 0))
  return body.length >= 2 ? body : all
}

const EDGE = 0.12
/** 每页最上面、最下面单独的一个数，多半是印的页码。大多数页都差同一个数才信。 */
export function shiftOf(pages: readonly BookPage[], labels?: readonly string[] | null): number | undefined {
  const votes = new Map<number, number>()
  let voters = 0
  const vote = (page: number, texts: readonly string[]): void => {
    const shifts = new Set(texts.flatMap((text) => { const no = /^[-–—·•\s]*(?:第\s*)?(\d{1,4})(?:\s*页)?[-–—·•\s]*$/.exec(text)?.[1]; return no === undefined ? [] : [page - Number(no)] }).filter((shift) => shift >= 0))
    if (shifts.size > 0) voters += 1
    for (const shift of shifts) votes.set(shift, (votes.get(shift) ?? 0) + 1)
  }
  pages.forEach(({ lines }, i) => {
    vote(i + 1, lines.filter(({ y, h }) => y < EDGE || y + h > 1 - EDGE).flatMap((line) => [squeeze(lineText(line)), ...line.runs.map(([, , text]) => squeeze(text))]))
  })
  if (voters < 3 && labels) { votes.clear(); voters = 0; labels.forEach((label, i) => vote(i + 1, [label])) }
  const [shift, count] = [...votes].sort((a, b) => b[1] - a[1])[0] ?? []
  if (shift === undefined || count! < 3 || count! < voters * 0.6) return undefined
  // 顺序打乱过的 PDF，第 1 张上会印着「13」：印的页码比张数还大，这时不信。前言、目录自己从 1 编起的，印的页码不会比张数大，不算
  const earlierArabic = pages.slice(0, shift).filter(({ lines }, i) => lines.some(({ y, h, runs }) => {
    if (y >= EDGE && y + h <= 1 - EDGE) return false
    const texts = [squeeze(lineText({ y, h, runs })), ...runs.map(([, , text]) => squeeze(text))]
    return texts.some((text) => { const no = /^[-–—·•\s]*(?:第\s*)?(\d{1,4})(?:\s*页)?[-–—·•\s]*$/.exec(text)?.[1]; return no !== undefined && Number(no) > i + 1 })
  })).length
  return shift > 0 && earlierArabic >= 2 ? undefined : shift
}

/** 没有书签的横版 PDF，多半是幻灯片导出来的，拿每张的题目当目录。两页拼一张扫的书也是横的，字要多得多，不算。 */
export function isDeck(pages: readonly BookPage[]): boolean {
  const words = pages.map(({ lines }) => lines.reduce((sum, line) => sum + lineText(line).replace(/\s/g, '').length, 0)).sort((a, b) => a - b)
  return pages[0] !== undefined && pages[0].w / pages[0].h >= 1.25 && words[words.length >> 1]! <= 700
}

/** 没有几个能读的字的页。 */
export const blankOf = (pages: readonly BookPage[]): number[] => pages.flatMap(({ lines }, i) => {
  const text = lines.map(lineText).join('').replace(/\s/g, '')
  return text.replace(/[\ufffd\ue000-\uf8ff]/g, '').length < Math.max(6, text.length * 0.5) ? [i + 1] : []
})
