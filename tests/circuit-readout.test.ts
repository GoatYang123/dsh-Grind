import { afterEach, expect, it, vi } from 'vitest'
import { planned, heard, start } from './course-flow.js'
import { STUDY_PREFIX } from '../src/host/http-study.js'
import { QuizArgsSchema } from '../src/model/course/schema.js'
import { readoutProblems, saveFigure } from '../src/model/circuit/readout.js'
import { notesOf } from '../src/model/course/notes.js'
import { labLine } from '../src/model/circuit/plan.js'
import { branch } from '../tools/lessons/circuit/plans.js'

const lab = {model: 'bjtload' as const, params: [{key:'vcc',value:5}, {key:'ib',value:80}]}
const bjt = {lab, question:'如图，基极电流升到 80 μA，集电极的电流是多少？',
  answer:'4.8 mA', options:['8 mA','4.8 mA','5 mA'], why:'进入饱和后，1 kΩ 的电阻上只有 4.8 V。', point:1}
const old = {question:'电流的国际单位是什么？',options:['安培','伏特'],answer:'安培',why:'安培，符号是 A。',point:1}
const dc = {question:'图里 R3 的电流是多少？',circuit:branch(),options:['0.75 A','0.5 A'],answer:'0.5 A',why:'并联端有 3 V。',point:1}
afterEach(()=>vi.useRealTimers())

it('有源器件小测用白板的读数核算，单位等价、饱和和重复项都要识别',()=>{
  expect(readoutProblems(bjt)).toEqual([])
  expect(readoutProblems({...bjt,answer:'8 mA'}).join()).toContain('4.8 mA')
  expect(readoutProblems({...bjt,answer:'4800 μA',options:['8 mA','4800 μA']})).toEqual([])
  for (const answer of ['4800 微安', '$4800\\,\\mu \\mathrm{A}$','4.8 毫安']) {
    expect(readoutProblems({...bjt,answer,options:[answer,'8 mA']})).toEqual([])
  }
  expect(readoutProblems({...bjt,options:['4.8 mA','4800 µA']})).toHaveLength(1)
  expect(readoutProblems({...bjt,options:['4.8 mA','8 mV']})).toHaveLength(1)
  expect(readoutProblems({...bjt,circuit:branch()})).toHaveLength(1)
  expect(readoutProblems({...bjt,lab:{...lab,params:[{key:'rc',value:-1},{key:'a',value:0}]}})).toHaveLength(2)
  for(const bad of [{...lab,answer:'4.8 mA'}, {model:'buoyancy'}, {...lab,params:[{key:'ib',value:Infinity}]}])
    expect(QuizArgsSchema.safeParse({lesson:'l1',questions:[{...bjt,lab:bad},old,dc]}).success).toBe(false)
})

it('同一轮里混合实验图、直流图和旧题，答错后重开，回顾按原题设置重新解',async()=>{
  vi.useFakeTimers({toFake:['Date']})
  vi.setSystemTime(new Date('2026-12-29T10:00'))
  const app=await planned()
  await heard(app,'l1')
  const id={lessonId:'l1'}
  await app.use(app.a,'course_quiz',{lesson:'l1',questions:[bjt,dc,old]})
  const quiz=(await app.post('/lesson',id)).view.lessons[0]!.quiz!
  const saved=saveFigure(lab)
  expect(labLine(saved)).toBe('bjtload beta=100 ib=80 rc=1 vcc=5')
  expect(quiz.items[0]!.lab).toEqual(saved)
  expect(quiz.items[0]!).not.toHaveProperty('right')
  expect(quiz.items[0]!).not.toHaveProperty('why')
  quiz.items[0]!.lab!.params![0]!.value=0
  for(const [index,pick] of ['8 mA','0.5 A','安培'].entries()){
    const {view}=await app.post('/quiz/answer',{...id,no:1,index,choice:quiz.items[index]!.options.indexOf(pick)})
    expect(view.lessons[0]!.quiz!.items[0]).toMatchObject({lab:saved,why:bjt.why})
  }
  await app.stop()
  vi.setSystemTime(new Date('2026-12-30T10:00'))
  const next=await start('review',app.root), recall=STUDY_PREFIX+'/recall'
  const restored=(await next.post('/lesson',id)).view
  expect(restored.lessons[0]!.marks[0]!.slips?.[0]?.lab).toEqual(saved)
  expect(notesOf(restored,()=>undefined)[0]?.missed[0]?.lab).toEqual(saved)
  const cards=(await next.call(recall)).body.cards as {id:string;options:string[];lab:unknown}[]
  expect(cards).toHaveLength(1)
  expect(cards[0]!.lab).toEqual(saved)
  expect(cards[0]).not.toHaveProperty('why')
  expect(cards[0]).not.toHaveProperty('right')
  const {body}=await next.call(recall,{id:cards[0]!.id,choice:cards[0]!.options.indexOf('4.8 mA')})
  expect(body).toMatchObject({correct:true,lab:saved,why:bjt.why})
})
