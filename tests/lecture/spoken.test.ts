/** 说话像不像人、学生听不听得进去：念稿的句子要提醒导师，但不为这个退回；中文课才给中文对照；一道题里英文名只带一次。 */
import { describe, expect, it } from 'vitest'

import { LECTURE_PROTOCOL } from '../../src/host/lecture/protocol.js'
import { expected, toSpec } from '../../src/host/lecture/tool-spec.js'
import { VOICE_ZH, voiceFor } from '../../src/host/lecture/voice.js'
import { namedOnce } from '../../src/model/course/once.js'
import { TeachArgsSchema } from '../../src/model/lecture/schema.js'
import { crowded, spokenAdvice } from '../../src/model/lecture/spoken.js'
import { pacing, stillTheirs } from '../../src/model/lecture/turns.js'
import type { LessonCard, Segment, Step } from '../../src/model/lecture/types.js'

const derive: Step['do'] = { type: 'derive', id: 'd', lines: [{ tex: 'x^2+6x+9=16', why: '两边加 9' }, { tex: '(x+3)^2=16', why: '写成平方' }, { tex: 'x+3=\\pm4', why: '开方' }] }

describe('嘴上说的', () => {
  it('照着推导念、一句塞太多，都认得出；对照里「讲」的那几句一句也不冤枉', () => {
    expect(crowded({ say: '两边加 9 得 $x^2+6x+9=16$，也就是 $(x+3)^2=16$，开方得 $x+3=\\pm4$。', do: derive })).toMatch(/reads the derivation out/)
    expect(crowded({ say: '左边 $a$、$b$、$c$ 加起来，等于 $d$ 减 $e$。' })).toMatch(/5 formulas/)
    expect(crowded({ say: '充分性保证它能算；完备性保证它唯一；公式保证它最小。' })).toMatch(/semicolons/)
    const spoken = VOICE_ZH.split('\n').filter((line) => line.startsWith('- 讲')).flatMap((line) => [...line.matchAll(/「([^」]+)」/g)].map(([, say]) => say!))
    expect(spoken.length).toBeGreaterThan(5)
    for (const say of spoken) expect(crowded({ say, do: derive }), say).toBeUndefined()
  })
  it('英文的示范课自己也不念稿；提醒里点得出是第几步', () => {
    const steps = TeachArgsSchema.parse(JSON.parse(/## Example call\n.*\n([\s\S]*?)\n\n## /.exec(LECTURE_PROTOCOL)![1]!)).steps
    expect(spokenAdvice(steps)).toBeUndefined()
    expect(spokenAdvice([{ say: '好。' }, { say: '甲对；乙对；丙也对。' }])).toMatch(/step 2 strings .*From the next part on/)
  })
  it('中文课才带中文对照', () => { expect(voiceFor('zh')).toBe(VOICE_ZH); expect(voiceFor('en')).toBe('') })
  it('「要让学生看见什么」写成必填，漏了照样收', () => {
    const spec = JSON.stringify(expected(toSpec(TeachArgsSchema), 'card', 'see'))
    expect(spec).toMatch(/"see":\{.*?"required":true/)
    expect(TeachArgsSchema.safeParse({ kind: 'lesson', title: 'x', steps: [{ say: 'x' }], card: { want: 'a', stuck: 'b', because: 'c', words: [], try: 'd' } }).success).toBe(true)
  })
})

describe('让学生自己从头做一遍', () => {
  const part = (action?: Step['do']): Segment => ({ kind: 'lesson', steps: [{ say: '好。', ...(action ? { do: action } : {}) }] }) as unknown as Segment
  const pick: Step['do'] = { type: 'ask', question: '哪个？', options: ['甲', '乙'], answer: '甲', replies: ['a', 'b', 'c'] }
  const card = { kind: 'solve' } as unknown as LessonCard
  it('到第三段还只选过选项，就提醒；留过一道自己写的，或者板上留着空，就不提醒', () => {
    expect(stillTheirs(card, [part(pick)], [{ say: '好。' }])).toBeUndefined()
    expect(stillTheirs(card, [part(pick), part()], [{ say: '好。', do: pick }])).toMatch(/has not done the whole thing once/)
    expect(stillTheirs(card, [part({ type: 'ask', question: '算出来。' }), part()], [{ say: '好。' }])).toBeUndefined()
    expect(stillTheirs(card, [part({ type: 'write', id: 'w', text: '答案：……?' }), part()], [{ say: '好。' }])).toBeUndefined()
  })
  it('讲历史的课不提醒', () => { expect(stillTheirs({ kind: 'past' } as unknown as LessonCard, [part(), part(), part()], [{ say: '好。' }])).toBeUndefined() })
})

describe('讲够了没有', () => {
  const plan = { minutes: 8, goal: '能自己写出二分查找' }
  const say = (count: number): Step[] => Array.from({ length: count }, () => ({ say: '中间这个数比要找的小，左边这一半就都不用看了。' }))
  const part = (steps: Step[]): Segment => ({ v: 1, id: 's', sessionId: 'x', seq: 1, kind: 'lesson', title: '', steps, createdAt: '' })
  it('按真正说的话算用了几分钟，说出下课前要做完什么；快到时间了就不说，不催着凑长', () => {
    expect(pacing(plan, [part(say(12))], say(12))).toMatch(/^About 2 of the planned 8 minutes.*能自己写出二分查找/)
    expect(pacing(plan, [part(say(50)), part(say(50))], say(12))).toBeUndefined()
    expect(pacing(undefined, [], say(1))).toBeUndefined()
  })
})

describe('一道题里，英文名只带头一回', () => {
  it('题目、选项、解析合起来只留一处；答案跟着选项一起改；代码和公式不碰', () => {
    const one = namedOnce({ question: '充分统计量（sufficient statistic）保证什么？', options: ['充分统计量（sufficient statistic）唯一', '`f(name)` 与充分统计量（sufficient statistic）无关'], answer: '充分统计量（sufficient statistic）唯一', why: '充分统计量（Sufficient statistic）留住信息，完备性（completeness）才保证唯一。' })
    expect(one).toEqual({ question: '充分统计量（sufficient statistic）保证什么？', options: ['充分统计量唯一', '`f(name)` 与充分统计量无关'], answer: '充分统计量唯一', why: '充分统计量留住信息，完备性（completeness）才保证唯一。' })
  })
  it('考的就是英文名时，选项不动', () => {
    const same = { question: '栈（stack）是哪个？', options: ['栈（stack）', '栈'], answer: '栈（stack）', why: '……' }
    expect(namedOnce(same).options).toEqual(same.options)
  })
})
