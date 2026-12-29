/** U02、U03。使用离线测试宿主，原题的错误输出由这里显式给定。 */
import { describe, expect, it } from 'vitest'
import { bareOptions, keepsOrder, optionOf, pointsByPlace, tidied } from '../src/model/options.js'
import { judged, rightOf } from '../src/model/lecture/ask.js'
import { instantAnswer } from '../src/model/lecture/instant.js'
import type { AskAction, LectureView, Segment } from '../src/model/lecture/types.js'
import { lessonKey } from '../src/model/course/types.js'
import { API_PREFIX } from '../src/host/lecture/http.js'
import { mendAction } from '../src/host/lecture/mend.js'
import { planned, quiz, TEACH } from './course-flow.js'

const bytes: AskAction = { type: 'ask', point: 1, question: '一字节是多少比特？', options: ['1 bit', '8 bit', '10 bit'], answer: '8 bit',
  replies: ['每组有八个。', '对，每个字节含八个比特。', '不对，应选八个。', '每字节八个比特。'] }
const play = (ask: AskAction, reply: string | null, locale: 'zh' | 'en' = 'zh') => {
  const s: Segment = { v: 1, sessionId: 'test', seq: 1, id: 's1', title: '位与字节', kind: 'lesson', steps: [{ say: ask.question, do: ask }], createdAt: '' }
  return instantAnswer(s, reply, 2, locale)?.steps.map(step => step.say)
}
describe('U02　选项原文、答案、顺序', () => {
  it.each([['a.name', 'b.id', 'c.size'], ['a.left', 'b.width', 'c.height'], ['A.name', 'B.id', 'C.size']])('01-002 保留成员访问 %s', (a,b,c) => {
    const options = [a,b,c]
    expect(bareOptions(options)).toEqual(options)
    expect(tidied({ options, answer: b })).toEqual({ options, answer: b })
    expect(mendAction({ type: 'ask', options, answer: c, question: '读取属性' })).toMatchObject({ options, answer: c })
  })
  it('01-007 允许明确编号与标点，拒绝单位大小写、编号和内容冲突', () => {
    expect(optionOf(['8 b','64 bit','80 bit'], '8 B')).toBeUndefined()
    expect(optionOf(['8 b','8 B','64 bit'], '8 B。')).toBe('8 B')
    expect(tidied({ options: ['A. went','B. gone','C. go'], answer: 'A. gone' }).answer).not.toBe('gone')
    expect(tidied({ options: ['A. went','B. gone','C. go'], answer: 'B. gone' })).toEqual({ options: ['went','gone','go'], answer: 'gone' })
    expect(bareOptions(['A、增大','B、减小'])).toEqual(['增大','减小'])
    expect(optionOf(['3 mol','3  mol'], '3mol')).toBeUndefined()
  })
  it('01-007 小写位置、题干和旧解析，保留普通变量的原义', () => {
    const options = ['go','gone','went']
    for (const why of ['选 c。过去发生。','正确答案是（ｃ）。','Option c is in the past tense.','第三项正确']) {
      expect(pointsByPlace(why, 3)).toBe(true)
      expect(keepsOrder({ question: 'Yesterday I ___ there.', options, why })).toBe(true)
    }
    expect(keepsOrder({ question: '比较选 a 和选 b 的意义', options, why: '过去式' })).toBe(true)
    expect(pointsByPlace('The variable $c$ is in '+String.fromCharCode(96)+'a.x'+String.fromCharCode(96)+'.',3)).toBe(false)
  })
  it('01-002、007 注册工具、隐藏键、答后理由和错次一致', async () => {
    const f = await planned()
    const send = (questions: unknown[]) => f.use(f.a,'course_quiz',{ lesson:'l3', questions })
    const bad = { question:'8 B 对应多少 bit？',options:['8 b','64 bit','80 bit'],answer:'8 B',why:'$8\\times8=64$。' }
    await expect(send([bad, quiz('l3').questions[1]])).rejects.toThrow(/answer/)
    const code = {question:'读取 b 的 id。',options:['a.name','b.id','c.size'],answer:'b.id',why:'先找到对象 b。'}
    const english = {question:'Yesterday I ___ there.',options:['go','gone','went'],answer:'went',why:'选 c。用过去式。'}
    await send([code,english,{...bad,answer:'64 bit'}])
    const before = (await f.post('/lesson',{lessonId:'l3'})).view.lessons[2]!.quiz!.items
    expect(before[0]!.options).toContain('b.id')
    expect(before[1]!.options).toEqual(english.options)
    for(const [index,text] of ['b.id','went','64 bit'].entries()){
      expect(before[index]).not.toHaveProperty('right')
      expect(before[index]).not.toHaveProperty('why')
      const choice=before[index]!.options.indexOf(text)
      const {view}=await f.post('/quiz/answer',{lessonId:'l3',no:1,index,choice})
      expect(view.lessons[2]!.quiz!.items[index]).toMatchObject({chosen:choice,right:choice})
    }
  })
})

describe('U03　课堂判词与选项', () => {
  const both=['对，就是一个比特。','对，一个字节含八个比特。','不对。','选八个比特。']
  const neither=['不对，应选八个比特。','不对，一个字节只有一个比特。','不对。','选八个比特。']
  it.each([both,neither,['对，就是一个比特。','这是八个比特。','不对。','选八个比特。']])('01-004 重投不放行矛盾反馈 %s',async (...replies) => {
    const f=await planned()
    await f.post('/lesson',{lessonId:'l1'})
    const send=(q:AskAction)=>f.use(f.a,'whiteboard_teach',{...TEACH,lesson:'l1',steps:[TEACH.steps[0],{say:'你会选哪一个？',do:q}]})
    for(let i=0;i<3;i++) await expect(send({...bytes,replies})).rejects.toThrow(/reply|answer/)
    await expect(send(bytes)).resolves.toMatchObject({ok:true,part:'s1'})
  })
  it('01-004 旧课不念反话，正确理由与部分肯定保留',()=>{
    expect(play({...bytes,replies:both},'1 bit')?.join('')).not.toContain('对，就是一个比特')
    expect(play({...bytes,replies:neither},'8 bit')?.join('')).not.toContain('不对')
    expect(play(bytes,'8 bit')).toEqual(['对，每个字节含八个比特。'])
    expect(play({...bytes,replies:['对了一半，还要乘八。',...both.slice(1)]},'1 bit')?.join('')).toContain('还要乘八')
  })
  it('01-006 偏好词 none 不记错，填空仍可判 none 为对',()=>{
    const pref:AskAction={type:'ask',options:['some','any','none'],question:'你打算先练哪个词？没有对错。',answer:'none',replies:['先练 some。','先练 any。','先练 none。','都可以。']}
    expect(judged(pref,'some')).toBeUndefined()
    expect(judged(pref,'none')).toBeUndefined()
    expect(rightOf({...pref,question:'Which word would you like to practise first? No right or wrong.'})).toBeUndefined()
    const fill={...pref,question:'All three pens are broken. ___ of them works.',replies:['No.','No.','Right. All are broken.','None of them works.']}
    expect(judged(fill,'none')).toBe(true)
    expect(judged(fill,'some')).toBe(false)
  })
  it('01-011 缺一条跳过说明时仍有正确解释。超长回复不丢判词或原句',()=>{
    expect(play({...bytes,replies:bytes.replies!.slice(0,3)},null)?.join('')).toContain('八个比特')
    const line='x'.repeat(400)
    for(const locale of ['en','zh'] as const){
      const out=play({...bytes,replies:[line,...bytes.replies!.slice(1)]},'1 bit',locale)!
      expect(out.every(s=>s.length<=400)).toBe(true)
      expect(out.join('')).toContain(line)
      expect(out[0]).toMatch(locale==='zh'?/^不对/:/^Not this one/)
    }
  })
})

describe('01-011、F5、R5、Z06　三选项题跳过', () => {
  it.each([2, 3, 4])('注册入口收到 %i 条备答，保留逐项校验，跳过不记错', async count => {
    const f = await planned()
    const sessionId = lessonKey('a', 'l1')
    await f.post('/lesson', { lessonId: 'l1' })
    const action = { ...bytes, replies: bytes.replies!.slice(0, count) }
    const send = () => f.use(f.a, 'whiteboard_teach', { ...TEACH, lesson: 'l1', steps: [TEACH.steps[0], { say: '你会选哪一个？', do: action }] })
    if (count === 2) {
      for (let i = 0; i < 2; i++) await expect(send()).rejects.toThrow(/"replies" needs 3 lines/)
    }
    const { part } = await send()
    expect((await f.call(API_PREFIX + '/cursor', { sessionId, cursor: { segmentId: part, step: 1 } })).status).toBe(200)
    const { body, status } = await f.call(API_PREFIX + '/reply', { sessionId, segmentId: part, text: null })
    expect(status).toBe(200)
    const { segments } = body.view as unknown as LectureView
    const question = segments.find(s => s.id === part)!
    expect(question.reply).toBeNull()
    expect(question.owed).not.toBe(true)
    const actual = question.steps.at(-1)?.do as AskAction
    expect(actual.answer).toBe('8 bit')
    // 选项打乱过，备答要跟着自己的选项走，给跳过的那句还在最后
    expect(actual.replies).toEqual(count === 2 ? undefined : [...actual.options!.map(one => action.replies[bytes.options!.indexOf(one)]!), ...action.replies.slice(bytes.options!.length)])
    const spoken = segments.find(s => s.instant)?.steps.map(s => s.say).join('')
    if (count === 2) expect(spoken).toBeUndefined()
    else expect(spoken).toBe(count === 3 ? '这道题的答案是8 bit。每个字节含八个比特。' : bytes.replies![3])
    const { view } = await f.post('/lesson', { lessonId: 'l1' })
    expect(view.lessons[0]!.marks[0]!.slips ?? []).toHaveLength(0)
  })
  it.each(['答对了！', '选对了。', '不对，', '你答错了。', '是的，', '对，你答对了。'])('跳过不能把“%s”当成学生的判词', verdict => {
    const skipped = [...bytes.replies!.slice(0, 3), verdict + '每个字节含八个比特。']
    const said = play({ ...bytes, replies: skipped }, null)!.join('')
    expect(said).not.toContain(verdict)
    expect(said).toContain('每个字节含八个比特。')
  })
  it.each(['答对了！', '选对了。', '是的，', 'Correct! ', "That's right. ", 'You got it right! '])('少一句时去掉正解中的判词 %s', verdict => {
    const replies = bytes.replies!.slice(0, 3)
    replies[1] = verdict + '每个字节含八个比特。'
    expect(play({ ...bytes, replies }, null)).toEqual(['这道题的答案是8 bit。', '每个字节含八个比特。'])
  })
})

it.each(['对', '你选对了！', "You're right!", 'You got it right.', 'Yes'])('01-004 明确判词“%s”不与旧题答案反向', verdict => {
  const replies = [verdict, ...bytes.replies!.slice(1)]
  expect(play({ ...bytes, replies }, '1 bit')).toEqual(['不对。这道题的答案是8 bit。'])
})
it.each(['错', '你选错了。', 'You are wrong!', 'You got it wrong.', 'No'])('01-004 明确否定“%s”不与旧题答案反向', verdict => {
  const replies = [bytes.replies![0]!, verdict, ...bytes.replies!.slice(2)]
  expect(play({ ...bytes, replies }, '8 bit')).toEqual(['对。这道题的答案是8 bit。'])
})

it('01-011 跳过只有答案时补上理由，选右边与量的说明不当判词', () => {
  for (const answer of ['8 bit', '答案是8 bit。', 'The answer is 8 bit.']) {
    expect(play({ ...bytes, replies: [...bytes.replies!.slice(0, 3), answer] }, null)).toEqual(['这道题的答案是8 bit。', '每个字节含八个比特。'])
  }
  for (const reason of ['对这个量，先看单位。', 'Right now, the unit is bits.']) {
    expect(play({ ...bytes, replies: ['不对。', reason, '不对。'] }, null)?.at(-1)).toBe(reason)
  }
})
it('01-006 旧偏好题少了标志也不从鼓励话猜正解，跳过不丢中性说明', () => {
  const pref: AskAction = { type: 'ask', options: ['some', 'any', 'none'], question: '先学哪个词？没有对错。', replies: ['Yes! Let’s try some.', '练 any。', '先练 none。', 'Yes. You can decide later.'] }
  expect(rightOf(pref)).toBeUndefined()
  expect(judged(pref, 'none')).toBeUndefined()
  expect(play({ ...pref, answer: 'none' }, null)).toEqual(['You can decide later.'])
})
