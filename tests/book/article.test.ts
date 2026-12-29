/** 读一篇论文：认得出是论文、找得到图表公式；同一篇，不同的人问法一样、教法不一样；剪一块上白板。走真的接口和真的工具。 */
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { COURSE_PREFIX } from '../../src/host/course/http.js'
import { API_PREFIX as LECTURE_PREFIX } from '../../src/host/lecture/http.js'
import { PART_ID } from '../../src/model/book/article.js'
import { between, dissect, sectionsOf } from '../../src/model/book/dissect.js'
import { READING, readerLines, readerOf } from '../../src/model/course/reading.js'
import type { Footing, Purpose, Room } from '../../src/model/course/reading.js'
import { lessonKey } from '../../src/model/course/types.js'
import type { CourseView } from '../../src/model/course/types.js'
import type { PageLine } from '../../src/model/book/types.js'
import type { Segment } from '../../src/model/lecture/types.js'
import { boot } from '../boot.js'
import { lesson, QUESTIONS } from '../course-flow.js'
import { ARTICLE, page, seedArticle, TITLE } from './article.js'
import { P2022, seedPapers } from './papers.js'
import { line, PAGES, seed } from './shelf.js'

/** 这个人对开头三道题怎么答。 */
const told = (purpose: Purpose, footing: Footing, room: Room, locale: 'zh' | 'en' = 'zh') => (['purpose', 'footing', 'room'] as const).map((one, i) => ({ question: READING[locale][one].question, answer: (READING[locale][one].options as Record<string, string>)[[purpose, footing, room][i]!]! }))
async function start(more: Record<string, unknown> = {}) {
  const it = await boot()
  const paper = await seedArticle(it.root)
  const book = await seed(it.root)
  const a = await it.agent('a')
  const post = async (path: string, body: Record<string, unknown> = {}) => { const { status, body: reply } = await it.call(`${COURSE_PREFIX}${path}`, { sessionId: 'a', ...body }); return { status, view: reply.view as CourseView } }
  const opened = await post('/start', { kind: 'paper', topic: `《${TITLE}》`, locale: 'zh', books: [{ id: paper.id, picks: [[1, 4]], article: true }], ...more })
  const asked = (): string => JSON.stringify([...a.followup.mock.calls, ...a.steer.mock.calls])
  return { ...it, a, paper, book, post, opened, asked }
}
async function teaching(answers = told('grasp', 'basics', 'days')) {
  const it = await start()
  await it.use(it.a, 'course_ask', QUESTIONS)
  const { view } = await it.post('/basics', { answers })
  if (view.asking) await it.post('/answers', { roundId: view.asking.id, answers: [null, null] })
  await it.use(it.a, 'course_plan', { note: '先讲比较', lessons: [lesson('注意力')] })
  await it.post('/plan/confirm', { rev: 1, today: '2026-12-26' })
  await it.post('/lesson', { lessonId: 'l1' })
  return it
}
const clip = (more: object) => ({ say: '看论文里的这一块。', do: { type: 'clip', id: 'piece', ...more } })
const teach = (...steps: object[]) => ({ kind: 'lesson', title: '比较这一步', covers: [1], steps, last: true })

/** 第 3 张的表换成一张回归表：系数下面一行是标准误，小数点前没有写 0。 */
const REGRESSION = ARTICLE.map((one, i) => (i !== 2 ? one : page(
  ...one.lines.filter(({ y, runs }) => runs[0]![0] > 0.5 || y < 0.455 || y > 0.52),
  ...[['Income', '.31', '.27'], ['', '(.014)', '(.012)'], ['Age', '.08', '.05']].map((cells, r): PageLine => ({ y: 0.46 + r * 0.02, h: 0.013, runs: cells.flatMap((text, c) => (text ? [[[0.1, 0.3, 0.44][c]!, 0.04, text]] : [])) as PageLine['runs'] })),
)))

describe('认论文', () => {
  it('回归表里的标准误「(.012)」不当成公式编号；附录的「(A.1)」照认', () => {
    const ids = dissect(REGRESSION).parts.map(({ id }) => id)
    expect(ids.sort()).toEqual(['e1', 'f1', 't1'])
    const appendix = ARTICLE.map((one, i) => (i !== 1 ? one : page(...one.lines.map((line) => (line.runs[1]?.[2] === '(1)' ? { ...line, runs: [line.runs[0]!, [0.44, 0.04, '(A.1)']] as PageLine['runs'] } : line)))))
    expect(dissect(appendix).parts.map(({ id }) => id)).toContain('eA1')
  })

  it('题目、章节、图、表、公式都找得到，编号和论文上印的一样', () => {
    const found = dissect(ARTICLE)
    expect(found).toMatchObject({ likely: true, title: TITLE })
    expect(found.parts.map(({ id, cuts }) => `${id}@${cuts[0]!.page}`).sort()).toEqual(['e1@2', 'f1@2', 't1@3'])
    expect(sectionsOf(ARTICLE).map(({ title, page }) => `${title}@${page}`)).toEqual(['Abstract@1', '1 Introduction@1', '2 The comparison step@2', '3 Results@3', '4 Conclusion@3', 'References@4'])
  })

  it('剪的是哪一块：图连着图注，不带下面的正文；表连着表题和每一行；都只占自己那一栏', () => {
    const [figure, table] = ['f1', 't1'].map((id) => dissect(ARTICLE).parts.find((part) => part.id === id)!.cuts[0]!)
    expect(figure!.x).toBeGreaterThan(0.45)
    expect(figure!.y).toBeLessThan(0.1)
    expect(figure!.y + figure!.h).toBeGreaterThan(0.313)
    expect(figure!.y + figure!.h).toBeLessThan(0.341)
    expect(table!.x + table!.w).toBeLessThan(0.55)
    expect(table!.y).toBeLessThan(0.43)
    expect(table!.y).toBeGreaterThan(0.39)
    expect(table!.y + table!.h).toBeGreaterThan(0.513)
    expect(table!.y + table!.h).toBeLessThan(0.551)
  })

  it('表题占两行、第二行很短，表头又挨得很近：表照样找得到，每一行都在里面', () => {
    const at = 0.337
    const cell = (y: number, name: string, value: string): PageLine[] => [{ y, h: 0.0136, runs: [[0.092, 0.09, name]] }, { y, h: 0.0136, runs: [[0.275, 0.026, value]] }]
    const others = ARTICLE[2]!.lines.filter(({ y, runs }) => runs[0]![0] > 0.5 || y < at - 0.03 || y > 0.55)
    const tight = page(...others, { y: at, h: 0.0136, runs: [[0.088, 0.38, 'Table 1: Questions answered correctly, in percent. Mean of three']] }, { y: 0.351, h: 0.0136, runs: [[0.088, 0.029, 'runs.']] }, ...cell(0.374, 'Model', 'Long'), ...cell(0.392, 'Reads in order', '62.0'), ...cell(0.41, 'Comparison step', '74.3'))
    const table = dissect(ARTICLE.map((one, i) => (i === 2 ? tight : one))).parts.find(({ id }) => id === 't1')
    expect(table?.text).toBe('Table 1: Questions answered correctly, in percent. Mean of three runs.')
    expect(table!.cuts[0]!.y + table!.cuts[0]!.h).toBeGreaterThan(0.4236)
  })

  it('IEEE 的表用罗马数字编号：「TABLE II」是表 2，不是附录 I 的表 1；附录的字母照认', () => {
    const found = (caption: string) => {
      const pages = ARTICLE.map((one, i) => (i !== 2 ? one : page(...one.lines.map((line) => (line.runs[0]![2].startsWith('Table 1') ? { ...line, runs: [[0.08, 0.36, caption]] as PageLine['runs'] } : line)))))
      const part = dissect(pages).parts.find(({ kind }) => kind === 'table')
      return part && `${part.id} ${part.no}`
    }
    expect(['I', 'II', 'III', 'IV', 'V', 'VI', 'IX', 'XI', 'XIV'].map((no) => found(`TABLE ${no}`))).toEqual(['t1 I', 't2 II', 't3 III', 't4 IV', 't5 V', 't6 VI', 't9 IX', 't11 XI', 't14 XIV'])
    expect(['Table A1: Data', 'Table A.II: Data', 'Table S3: Data', 'Table 2: Data'].map(found)).toEqual(['tA1 A.1', 'tA2 A.II', 'tS3 S.3', 't2 2'])
  })

  it('课本和往年卷子不当成论文；学习者说是，就照样拆', () => {
    expect([PAGES, P2022].map((pages) => dissect(pages).likely)).toEqual([false, false])
    expect(dissect(PAGES)).toEqual({ likely: false, parts: [] })
    expect(dissect(PAGES, true).parts.map(({ id }) => id)).toContain('f2.1')
  })

  it('无 Abstract/首页 arXiv 但有参考文献和完整学术章节的论文能认出；课程设计报告不当成论文', () => {
    const preprint = [
      page(line(0.1, 'Accelerating Decoding with Speculative Sampling', 0.03), line(0.25, '1 Introduction', 0.02), line(0.45, '2 Related Work', 0.02)),
      page(line(0.1, '3 Results', 0.02), line(0.4, '4 Conclusion', 0.02)),
      page(line(0.1, 'References', 0.02), line(0.15, '[1] Sample citation.', 0.015)),
    ]
    const courseReport = [
      page(line(0.1, '《课程》课程设计报告', 0.03), line(0.3, '摘要', 0.02), line(0.35, '这里是实验摘要。', 0.015)),
      page(line(0.1, '1 背景与目标', 0.02), line(0.2, '这里是正文内容。', 0.015)),
      page(line(0.1, '参考文献', 0.02), line(0.15, '[1] Sample citation.', 0.015)),
    ]
    expect(dissect(preprint).likely).toBe(true)
    expect(dissect(courseReport).likely).toBe(false)
    // 教材里也有这些节名，书末也有参考文献
    const textbook = Array.from({ length: 200 }, (_, i) => page(line(0.1, ({ 3: 'Introduction', 40: 'Methods', 90: 'Discussion', 195: 'References' } as Record<number, string>)[i] ?? `Text ${i}`, 0.02)))
    expect(dissect(textbook).likely).toBe(false)
  })

  it('按几个字剪一段；字不在这一页、跨了栏，说得清为什么', () => {
    expect(between(ARTICLE[1]!, 2, 'so that a word far away', 'grows with the square')).toMatchObject({ page: 2 })
    expect(between(ARTICLE[1]!, 2, '根本没有这句话')).toContain('is not on sheet 2')
    expect(between(ARTICLE[1]!, 2, '2 The comparison step', 'Figure 1')).toContain('different columns')
  })
})

describe('开课', () => {
  it('记下论文的名字、几节、几块；导师先读完再问，读论文的规矩给了，课本的规矩不给', async () => {
    const it = await start()
    const [own] = it.opened.view.course.books!
    expect(own!.article).toMatchObject({ title: TITLE })
    expect(own!.chapters.map(({ title }) => title)).toContain('2 The comparison step')
    expect(it.asked()).toContain('我想读懂一篇论文')
    const { text } = await it.sees(it.a)
    expect(text).toContain('# READING A PAPER')
    expect(text).not.toContain('# THE LEARNER\'S OWN MATERIAL')
    expect(text).toContain('Read the whole paper with book_read first')
    expect(text).toContain('f1 (Figure 1, sheet 2)')
    expect(text).toContain('e1 (Equation (1), sheet 2)')
  })

  it('选了读论文却没有论文，开不了课；带着课本一起来的，两份规矩都给', async () => {
    const it = await start()
    await it.agent('b')
    const open = (sessionId: string, books?: object[]) => it.call(`${COURSE_PREFIX}/start`, { sessionId, kind: 'paper', topic: '论文', locale: 'zh', ...(books ? { books } : {}) })
    expect((await open('b')).status).toBe(400)
    expect((await open('b', [{ id: it.book.id, picks: [[1, 14]] }])).status).toBe(400)
    const c = await it.agent('c')
    expect((await open('c', [{ id: it.paper.id, picks: [[1, 4]], article: true }, { id: it.book.id, picks: [[1, 14]] }])).status).toBe(200)
    const { text } = await it.sees(c)
    expect(text).toContain('# READING A PAPER')
    expect(text).toContain('# THE LEARNER\'S OWN MATERIAL')
  })
})

describe('重启以后', () => {
  const reopened = async (root: string) => {
    const it = await boot({ dir: root })
    await it.agent('a')
    return (await it.call(`${COURSE_PREFIX}/state?sessionId=a`)).body.view as CourseView | null
  }
  const open = async (it: Awaited<ReturnType<typeof boot>>, id: string) => {
    await it.agent('a')
    return (await it.call(`${COURSE_PREFIX}/start`, { sessionId: 'a', kind: 'paper', topic: `《${TITLE}》`, locale: 'zh', books: [{ id, picks: [[1, 4]], article: true }] })).status
  }
  it('照带回归表的论文开的课还在', async () => {
    const it = await boot()
    expect(await open(it, (await seedArticle(it.root, REGRESSION)).id)).toBe(200)
    await it.stop()
    expect((await reopened(it.root))?.course.books![0]!.article!.parts.every(({ id }) => PART_ID.test(id))).toBe(true)
  })

  it('书架上的论文是旧版拆的，已经记了「e.012」：开的课也还在', async () => {
    const it = await boot()
    const { id } = await seedArticle(it.root)
    const file = join(it.root, 'diagnostic-tutor', 'books', id, 'book.json')
    const book = JSON.parse(await readFile(file, 'utf8')) as { article: { parts: object[] } }
    book.article.parts.push({ id: 'e.012', kind: 'formula', no: '.012', text: '', cuts: [{ page: 3, x: 0.1, y: 0.4, w: 0.4, h: 0.1 }] })
    await writeFile(file, JSON.stringify(book))
    expect(await open(it, id)).toBe(200)
    await it.stop()
    expect((await reopened(it.root))?.course.topic).toBe(`《${TITLE}》`)
  })
})

describe('同一篇，照人来教', () => {
  const lines = (...one: Parameters<typeof told>): string => readerLines({ basics: told(...one), locale: one[3] ?? 'zh' }).join('\n')
  it('没接触过、只是好奇的，整篇换成一个好懂的故事，还是要学到真东西', () => {
    const text = lines('curious', 'never', 'quarter')
    expect(text).toContain('one easy story around one concrete example')
    expect(text).toContain('two or three real terms')
    expect(text).toContain('no more than 15')
    expect(text).not.toContain('pseudocode')
  })

  it('行家要看靠不靠得住的，不讲背景；要讲给别人听的，最后排练；要照着做的，说清论文没写的', () => {
    expect(lines('judge', 'field', 'hour')).toMatch(/comparison is fair[\s\S]*No background/)
    expect(lines('judge', 'field', 'hour')).not.toContain('easy story')
    expect(lines('present', 'heard', 'tomorrow')).toContain('the rehearsal')
    expect(lines('build', 'basics', 'days')).toContain('never say or suggest that you have')
  })

  it('没接触过、但是要弄懂要考试的，不换成故事，只补用得上的', () => {
    expect(lines('exam', 'never', 'days')).toContain('right before it is needed')
    expect(lines('exam', 'never', 'days')).not.toContain('easy story')
  })

  it('课堂讨论的帮他有自己的看法，要考的才要默写；明天就要的，离不了的都排在今天', () => {
    expect(lines('class', 'heard', 'tomorrow')).toMatch(/position of their own[\s\S]*day 1, about an hour in all/)
    expect(lines('class', 'heard', 'tomorrow')).not.toContain('without the paper')
    expect(lines('exam', 'heard', 'days')).toContain('write it down without the paper')
  })

  it('英文的答案也认得；自己写的认不出，就不替他猜', () => {
    expect(readerOf({ basics: told('present', 'field', 'hour', 'en'), locale: 'en' })).toEqual({ purpose: 'present', footing: 'field', room: 'hour' })
    expect(readerLines({ basics: [{ question: READING.zh.purpose.question, answer: '导师让我看的' }], locale: 'zh' })).toEqual([])
  })

  it('没接触过的人不拿论文里的东西考他：导师的题只留他答得上来的，直接排课', async () => {
    const it = await start()
    await it.use(it.a, 'course_ask', { questions: [{ ...QUESTIONS.questions[0]!, multi: undefined }, { question: '怎么会想看这篇？', options: ['朋友推荐', '新闻里看到'], newcomer: true }].map((one) => JSON.parse(JSON.stringify(one)) as object) })
    const { view } = await it.post('/basics', { answers: told('curious', 'never', 'quarter') })
    expect(view.asking!.questions.map(({ question }) => question)).toEqual(['怎么会想看这篇？'])
    expect((await it.sees(it.a)).text).toContain('About this learner, and so how to teach them this paper:')
  })
})

describe('排课', () => {
  const asked = async (room: Room) => {
    const it = await start()
    await it.use(it.a, 'course_ask', QUESTIONS)
    const { view } = await it.post('/basics', { answers: told('grasp', 'basics', room) })
    await it.post('/answers', { roundId: view.asking!.id, answers: [null, null] })
    return it
  }
  const plan = (...lessons: object[]) => ({ note: '先讲比较，训练细节不讲', lessons })
  it('说好十几分钟，排多了、排到明天就退回去一次；不用写每节照着哪几页', async () => {
    const it = await asked('quarter')
    await expect(it.use(it.a, 'course_plan', plan(lesson('注意力'), lesson('多头', 2)))).rejects.toThrow(/40 minutes together[\s\S]*is on day 2/)
    await it.use(it.a, 'course_plan', plan({ ...lesson('注意力'), minutes: 12 }))
    expect((await it.call(`${COURSE_PREFIX}/state?sessionId=a`)).body.view).toMatchObject({ phase: 'draft' })
  })

  it('不照论文的小标题排；写了哪几页的，要在论文里', async () => {
    const it = await asked('days')
    await expect(it.use(it.a, 'course_plan', plan(lesson('引言')))).rejects.toThrow('heading of the paper')
    await expect(it.use(it.a, 'course_plan', plan({ ...lesson('注意力'), pages: { book: it.paper.id, from: 3, to: 9 } }))).rejects.toThrow('not all among')
    await it.use(it.a, 'course_plan', plan({ ...lesson('注意力'), pages: { book: it.paper.id, from: 2, to: 2 } }))
  })
})

describe('剪一块上白板', () => {
  const boardOf = async (it: Awaited<ReturnType<typeof teaching>>) => (await it.call(`${LECTURE_PREFIX}/state?sessionId=${lessonKey('a', 'l1')}`)).body.view as { segments: Segment[] }
  it('说编号就行：剪哪里、写着是图几第几页，都由程序填；图注里的字能圈', async () => {
    const it = await teaching()
    await expect(it.use(it.a, 'whiteboard_teach', teach(clip({ part: 'f9' })))).rejects.toThrow(/no "f9" was found[\s\S]*available: /)
    await expect(it.use(it.a, 'whiteboard_teach', teach(clip({ part: 'f1' }), { say: '看这几个字。', do: { type: 'mark', target: 'piece', snippet: '不在图注里', style: 'circle' } }))).rejects.toThrow('is not in that piece')
    await it.use(it.a, 'whiteboard_teach', teach(clip({ part: 'f1' }), { say: '看这几个字。', do: { type: 'mark', target: 'piece', snippet: 'looks at all the others', style: 'circle' } }))
    expect((await boardOf(it)).segments[0]!.steps[0]!.do).toMatchObject({ type: 'clip', part: 'f1', book: it.paper.id, label: '图 1 · PDF 第 2 页', cuts: [{ page: 2 }] })
    // 备好不代表看到了。先验未播放，再让真实游标走到剪图这一步。
    const ready = (await it.sees(it.a)).text
    expect(ready).not.toContain('piece (clip: f1 cut from the paper')
    expect(ready).toContain('Reserved IDs outside the current playback (do not reuse): piece')
    const segmentId = (await boardOf(it)).segments[0]!.id
    expect((await it.call(`${LECTURE_PREFIX}/cursor`, { sessionId: lessonKey('a', 'l1'), cursor: { segmentId, step: 0 } })).status).toBe(200)
    expect((await it.sees(it.a)).text).toContain('piece (clip: f1 cut from the paper')
  })

  it('没编号的，说从哪几个字到哪几个字；抄错了、两样都没说，退回去说清楚', async () => {
    const it = await teaching()
    await expect(it.use(it.a, 'whiteboard_teach', teach(clip({ page: 2, from: 'no such words' })))).rejects.toThrow('is not on sheet 2')
    await expect(it.use(it.a, 'whiteboard_teach', teach(clip({})))).rejects.toThrow('say what to cut out')
    await it.use(it.a, 'whiteboard_teach', teach(clip({ page: 2, from: 'so that a word far away', to: 'square of the length' })))
    expect((await boardOf(it)).segments[0]!.steps[0]!.do).toMatchObject({ label: '原文 · PDF 第 2 页', cuts: [{ page: 2 }] })
  })
})

it('往年卷子和论文混着放，各归各的', async () => {
  const it = await boot()
  const [[exam], paper] = [await seedPapers(it.root), await seedArticle(it.root)]
  expect(exam!.article!.likely).toBe(false)
  expect(paper).toMatchObject({ article: { likely: true, title: TITLE } })
})
