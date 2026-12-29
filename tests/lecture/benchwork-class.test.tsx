// @vitest-environment jsdom
import {expect,it} from 'vitest'
import {renderToStaticMarkup} from 'react-dom/server'
import {renderToString} from 'katex'
import {Position} from '../../src/client/lecture/experiment/position.js'
import {views} from '../../src/client/lecture/labs/benchwork.js'
import {models} from '../../src/model/lecture/labs/benchwork.js'
import {TeachArgsSchema} from '../../src/model/lecture/schema.js'
import {checkSteps} from '../../src/model/lecture/check.js'
import {checkModel,settings,stopTime,tuned} from '../../src/model/lecture/physics/registry.js'
import {checkPrediction,comparePosition} from '../../src/model/lecture/physics/prediction.js'
import type {PhysicsAction} from '../../src/model/lecture/types.js'
import {lesson} from '../../tools/lessons/labs/cases.js'

for(const [name,m] of Object.entries(models)){
  const {spec,study}=m,Scene=views[name]!,q=study.forecast!
  it(`${name} 的中英文题设、先猜、讲稿与焦点读数可直接使用`,()=>{
    expect(m.cue.test(spec.title)&&m.cue.test(spec.en)).toBe(true)
    for(const tex of study.tex)expect(renderToString(tex,{throwOnError:true})).toContain('katex')
    for(const zh of [true,false]){
      const segment=lesson(name,zh)
      const {steps}=TeachArgsSchema.parse({title:segment.title,steps:segment.steps,kind:'lesson'})
      expect(steps.length).toBeLessThanOrEqual(9)
      expect(checkSteps({steps,kind:'lesson',checkTex:()=>null,onBoard:new Map()})).toEqual([])
      const [given,...moves]=steps.map(s=>s.do)
      expect(given?.type).toBe('write')
      let act=moves[0]! as PhysicsAction
      expect(act.guess).toBeTruthy()
      expect(checkPrediction(act)).toBeNull()
      for(const move of moves){
        if(move?.type==='tune')act=tuned(act,move)
        expect(checkModel(act)).toEqual([])
        const p=settings(spec,act),t=stopTime(act,p,spec)
        const metric=spec.sample(p,t,zh).metrics[spec.focuses!.indexOf(act.focus!)]!
        expect(metric.value).not.toBe('—')
        if(act.guess){
          expect(q.read(p,t)).toBe(metric.value)
          expect(comparePosition(act,[q.read(p,t)],zh?'zh':'en').close).toBe(true)
        }
      }
    }
  })
  it(`${name} 只改一项做对照，猜前遮住结果，揭晓保留同一标记`,()=>{
    for(const kind of ['min','initial','max'] as const){
      const p=Object.fromEntries(spec.controls.map(c=>[c.key,c[kind]])),end=spec.duration(p)
      const other=study.compare!(p),marks=m.moments(p,end)
      expect(Object.keys(p).filter(k=>p[k]!==other[k])).toHaveLength(1)
      expect(marks.every(({t},j)=>t>=0&&t<=end&&(!j||t>marks[j-1]!.t))).toBe(true)
      const time=marks.find(t=>t.key===spec.predictAt)!.t,scale=q.scale(p),actual=q.read(p,time)
      expect(actual).toBeGreaterThanOrEqual(scale.min)
      expect(actual).toBeLessThanOrEqual(scale.max)
      for(const zh of [true,false]){
        const screen=(phase:'place'|'done')=>{
          const root=document.createElement('div')
          root.innerHTML=renderToStaticMarkup(<Position.Provider value={{phase,axis:{...scale,unit:q.unit},timed:false,label:q.label,describe:String,value:scale.start}}>
            <svg><Scene p={p} name={name} uid={name} zh={zh} t={phase==='place'?0:time} compact={zh}/></svg>
          </Position.Provider>)
          expect(root.innerHTML).not.toMatch(/NaN|undefined|Infinity/)
          return root
        }
        const blind=screen('place'),answer=screen('done')
        expect(blind.querySelector('[data-answer],[data-spot=operating],[data-result]')).toBeNull()
        expect(blind.querySelector('[data-spot=output]')?.textContent).toContain('?')
        expect(blind.querySelector('[data-spot=output]')?.getAttribute('data-name')).toContain('?')
        expect(m.given!(p,zh)).not.toMatch(/undefined|NaN|Infinity/)
        expect(answer.querySelector('[data-answer]')).toBeTruthy()
        expect(answer.querySelector('[data-spot=operating]')).toBeTruthy()
        for(const k of ['cx','cy'])expect(blind.querySelector('[data-mark]')!.getAttribute(k)).toBe(answer.querySelector('[data-mark]')!.getAttribute(k))
      }
    }
  })
}
