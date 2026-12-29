/** 速通复习：有几小时怎么算、时间里先过哪几块、没学过的人也能走；从开头走到考前那一页。 */
import { describe, expect, it } from 'vitest'

import { firstSteps, minutesOf, nextBlock, placed, wantsGauge } from '../src/model/course/gauge.js'
import type { Block } from '../src/model/course/gauge.js'
import { isSprint, minutesSaid, sprintMinutes } from '../src/model/course/sprint.js'
import type { Course, Told } from '../src/model/course/types.js'
import { heard, lesson, start } from './course-flow.js'

const told = (hours: string | null = '大约 1 小时', feel = '学过，大部分忘光了'): Told[] => [
  { question: '这次怎么复习？', answer: '速通复习' }, { question: '什么时候考？', answer: '明天' }, { question: '一共能拿出几小时？', answer: hours },
  { question: '现在是什么感觉？', answer: feel }, { question: '想考到什么程度？', answer: '及格就行' },
]
const block = (id: string, marks: number, more: Partial<Block> = {}): Block => ({ id, name: `第 ${id} 块`, question: '第一步做什么？', options: ['对', '错'], right: 0, why: '因为这样', marks, ...more })
const course = (blocks: Block[], more: Partial<Course> = {}): Course => ({ v: 1, sessionId: 'a', kind: 'review', topic: '高数', locale: 'zh', createdAt: '2026-12-29T01:00:00.000Z', rounds: [], lastLesson: 0, basics: told(), gauge: { blocks }, ...more })
const now = (one: Course): string[] => placed(one).filter(({ heap, later }) => heap !== 'out' && !later).map(({ block: { id } }) => id)
const later = (one: Course): string[] => placed(one).filter((own) => own.later).map(({ block: { id } }) => id)

describe('哪一种复习、有几小时', () => {
  it('选了速通才是；没选、选了普通、交给导师的都不是', () => {
    expect(isSprint(course([]))).toBe(true)
    for (const answer of ['普通复习', null, '慢慢来']) expect(isSprint(course([], { basics: [{ question: '这次怎么复习？', answer }] })), String(answer)).toBe(false)
    expect(isSprint(course([], { basics: [{ question: '这次怎么复习？', answer: '时间不够了，挑重点' }] }))).toBe(true)
    expect(isSprint(course([], { kind: 'long' }))).toBe(false)
  })
  it('汉字写的时长和阿拉伯数字一样，一段的照少的算', () => {
    const said = { '三十分钟': 30, '十二小时': 720, '四十五到六十分钟': 45, '二三十分钟': 20, '一百二十分钟': 120, '二百零三分钟': 203, '三四十 分钟': 30 }
    for (const [text, minutes] of Object.entries(said)) expect(minutesSaid(text), text).toBe(minutes)
  })
  it.each([
    ['1到两三 小时', 60], ['1到两三晚', 240], ['一到两三 h', 60], ['一两到三小时', 60],
  ] as const)('时间段里也能写约数，照少的算：%s', (text, minutes) => {
    expect(minutesSaid(text)).toBe(minutes)
  })
  it.each([
    ['一百五', 150], ['一百零五', 105], ['一千五', 1500], ['一千零五', 1005],
    ['一千二百三', 1230], ['一千二百零三', 1203], ['一两百', 100], ['一两千', 1000],
  ] as const)('分清省了末位单位和写了零的时长：%s分钟', (words, minutes) => {
    expect(minutesSaid(words + '分钟')).toBe(minutes)
  })
  it('前文的百不并入后面的时长', () => {
    expect(minutesSaid('百分之百两小时')).toBe(120)
    expect(minutesSaid('百分之百一百五分钟')).toBe(150)
    expect(minutesSaid('百分之百一千零五分钟')).toBe(1005)
  })
  it('自己写的时间也认；一段的照少的算；看不懂、说每天多少的，当没说', () => {
    const said = { '3 小时': 180, '3 到 5 小时': 180, '两三个小时': 120, '一个半小时': 90, '半小时': 30, 'half an hour': 30, '一晚上': 240, '两天': 720, '90 分钟': 90, '5 hours': 300, '十几个小时': 600 }
    for (const [text, minutes] of Object.entries(said)) expect(minutesSaid(text), text).toBe(minutes)
    for (const text of ['每天 2 小时', '不知道', '看情况']) expect(minutesSaid(text), text).toBeUndefined()
    expect(sprintMinutes(course([]))).toBe(60)
    expect(sprintMinutes(course([], { basics: told(null) }))).toBeUndefined()
  })
})

describe('先过哪几块', () => {
  it('分多又补得快的在前；装不下的先放下；加起来不超过留给上课的时间', () => {
    // 1 小时里 48 分钟用来上课
    const one = course([block('b1', 5, { said: null }), block('b2', 20, { said: 1 }), block('b3', 30, { said: null }), block('b4', 10, { said: 0 }), block('b5', 20, { said: null }), block('b6', 15, { said: null })])
    expect(now(one)).toEqual(['b2', 'b3', 'b5', 'b4', 'b6'])
    expect(later(one)).toEqual(['b1'])
    expect(minutesOf(placed(one))).toBe(44)
  })
  it('要靠的那块跟着排在前面；还记得的不用先过', () => {
    const lean = course([block('b1', 2, { said: null }), block('b2', 40, { said: 1, needs: ['b1'] }), block('b3', 10, { said: 1 })])
    expect(now(lean)).toEqual(['b1', 'b2', 'b3'])
    const known = course([block('b1', 2, { said: 0 }), block('b2', 40, { said: 1, needs: ['b1'] })])
    expect(now(known)).toEqual(['b2', 'b1'])
  })
  it('自己说这次要过的一定过，说先放下的一定放下；不考的不算在里面', () => {
    const blocks = [block('b1', 1, { said: null, put: 'in' }), block('b2', 40, { said: 1, put: 'later' }), block('b3', 10, { moved: 'out' }), block('b4', 30, { said: 1 })]
    expect([now(course(blocks)), later(course(blocks))]).toEqual([['b4', 'b1'], ['b2']])
  })
  it('没说有几小时，全都照先后排着；时间再少也留一块；没有分数也排得出来', () => {
    const blocks = [block('b1', 5, { said: null }), block('b2', 50, { said: null })]
    expect(now(course(blocks, { basics: told(null) }))).toEqual(['b2', 'b1'])
    expect(now(course(blocks, { basics: told('10 分钟') }))).toEqual(['b2'])
    expect(now(course(blocks.map(({ marks: _, ...own }) => own)))).toEqual(['b1', 'b2'])
  })
  it('放了往年卷子的，分数照卷子上印的算', () => {
    const question = (id: string, marks: number) => ({ id, no: id, text: '题', marks, spots: [] })
    const exam = { files: [], picked: ['t1', 't2'], topics: [{ id: 't1', name: '极限', questions: ['a1', 'b1'] }, { id: 't2', name: '积分', questions: ['a2'] }], papers: [{ key: 'a', book: 'x', name: '23', from: 1, to: 1, questions: [question('a1', 10), question('a2', 40)] }, { key: 'b', book: 'x', name: '24', from: 1, to: 1, questions: [question('b1', 20)] }] }
    const list = placed(course([block('b1', 99, { topic: 't1' }), block('b2', 1, { topic: 't2' })], { exam: exam as never }))
    expect(list.map(({ block: { id }, marks }) => [id, marks])).toEqual([['b2', 20], ['b1', 15]])
  })
  it('没学过的人：一道都不问，每块都从头讲，时间多留些', () => {
    const fresh = course([block('b1', 10), block('b2', 30), block('b3', 20)], { basics: told('大约 1 小时', '没学过，第一次接触') })
    expect(wantsGauge(fresh)).toBe(true)
    expect(nextBlock(fresh)).toBeUndefined()
    expect(placed(fresh).map(({ block: { id }, heap, minutes, later: off, guessed }) => [id, heap, minutes, off, guessed])).toEqual([['b2', 'lost', 18, false, false], ['b3', 'lost', 18, false, false], ['b1', 'lost', 18, true, false]])
    // 没学过、又不赶时间的，照旧从头教
    expect(wantsGauge({ ...fresh, basics: [{ question: '这次怎么复习？', answer: '普通复习' }, { question: '现在是什么感觉？', answer: '没学过，第一次接触' }] })).toBe(false)
  })
})

const ask = (name: string, marks: number, needs?: number[]) => ({ name, question: `${name}：第一步做什么？`, options: ['找等价的', '直接代'], answer: '找等价的', why: '直接代是 0/0。', marks, ...(needs ? { needs } : {}) })
const GAUGE = { blocks: [ask('极限', 10), ask('求导', 30), ask('积分', 40), ask('级数', 20)] }
const walk = (title: string, blocks: string[], minutes = 18) => ({ ...lesson(title), depth: 'lost', blocks, minutes })

describe('走一遍', () => {
  it('自己写四十五分钟，只排得下两块，导师也按这段时间排课', async () => {
    const it = await start('review', undefined, '高数')
    await it.use(it.a, 'course_gauge', GAUGE)
    const { view } = await it.post('/basics', { answers: told('四十五分钟', '没学过，第一次接触') })
    expect([now(view.course), later(view.course)]).toEqual([['b3', 'b2'], ['b1', 'b4']])
    await it.post('/gauge/settle')
    expect((await it.sees(it.a)).text).toContain('They have about 45 minutes in all, about 36 of them for lessons.')
  })

  it('没学过、只有 1 小时：先看单子、自己换一块、照着排课，先放下的写在考前那一页最后', async () => {
    const it = await start('review', undefined, '高数')
    await it.use(it.a, 'course_gauge', GAUGE)
    let { view } = await it.post('/basics', { answers: told('大约 1 小时', '没学过，第一次接触') })
    expect(view.phase).toBe('gauging')
    expect([now(view.course), later(view.course)]).toEqual([['b3', 'b2'], ['b1', 'b4']])
    view = (await it.post('/gauge/move', { block: 'b2', to: 'later' })).view
    expect([now(view.course), later(view.course)]).toEqual([['b3', 'b4'], ['b1', 'b2']])
    view = (await it.post('/gauge/settle')).view
    expect(view.phase).toBe('planning')
    expect(it.asked().at(-1)).toContain('这次按先后过：「积分」「级数」，大约 36 分钟。先放下：「极限」「求导」。')
    // 定下来就写死，不再重算
    expect(view.course.gauge!.blocks.map(({ put }) => put)).toEqual(['later', 'later', 'in', 'in'])
    const seen = (await it.sees(it.a)).text
    expect(seen).toContain('Kind of review: sprint (see A SPRINT). They have about 60 minutes in all, about 48 of them for lessons.')
    expect(seen).toContain('- b3 "积分": lost (never learned it); about 18 minutes, about 40 marks')
    expect(seen).toContain('Set aside for lack of time: b1 "极限" (lost), b2 "求导" (lost)')
    expect(seen).not.toContain('independent question before any test')

    await expect(it.use(it.a, 'course_plan', { note: '排', lessons: [walk('积分', ['b3']), walk('极限', ['b1'], 60)] })).rejects.toThrow(/b4 \(级数\)[\s\S]*b1 \(极限\) aside for lack of time[\s\S]*add up to 78 minutes/)
    await it.use(it.a, 'course_plan', { note: '先过分多的。', lessons: [walk('积分', ['b3']), walk('级数', ['b4'])] })
    view = (await it.post('/plan/confirm', { rev: 1, today: '2026-12-29' })).view
    expect(view.lessons.map(({ depth }) => depth)).toEqual(['lost', 'lost'])
    expect((await it.sees(it.a)).text).toContain('Set aside for lack of time')
    await heard(it, 'l1')
    view = (await it.post('/way', { way: 'plain' })).view
    // 听完就算过完，不用做小测
    expect(view.lessons[0]!.done).toBe(true)
    expect(firstSteps(view).map(({ name, later: off }) => [name, off])).toEqual([['积分', undefined], ['极限', true], ['求导', true]])
  })

  it('学过的先答题；不想答的，照样看一眼先过哪几块；普通复习里没有「先放下」', async () => {
    const it = await start('review', undefined, '高数')
    await it.use(it.a, 'course_gauge', GAUGE)
    expect(nextBlock((await it.post('/basics', { answers: told() })).view.course)!.id).toBe('b1')
    const { view } = await it.post('/gauge/skip')
    expect(view.phase).toBe('gauging')
    expect(now(view.course)).toEqual(['b3', 'b2', 'b4', 'b1'])

    const full = await start('review', undefined, '高数')
    await full.use(full.a, 'course_gauge', GAUGE)
    await full.post('/basics', { answers: [{ question: '这次怎么复习？', answer: '普通复习' }] })
    expect((await full.post('/gauge/move', { block: 'b2', to: 'later' })).status).toBe(400)
    expect((await full.sees(full.a)).text).toContain('Kind of review: full')
    expect((await full.post('/gauge/skip')).view.phase).toBe('planning')
  })
})
