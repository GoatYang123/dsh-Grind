import {renderToStaticMarkup} from 'react-dom/server'
import {describe,it,expect} from 'vitest'
import {models} from '../../src/model/lecture/labs/fieldlab.js'
import {views} from '../../src/client/lecture/labs/fieldlab.js'
import {Position} from '../../src/client/lecture/labs/paper.js'
import {renderToString} from 'katex'
import {lesson} from '../../tools/lessons/labs/cases.js'
import {checkSteps} from '../../src/model/lecture/check.js'
import {StepSchema} from '../../src/model/lecture/schema.js'
import {rulerFor} from '../../src/model/lecture/physics/controls.js'
import {comparePosition,predictionFits} from '../../src/model/lecture/physics/prediction.js'
import {settings,stopTime,checkModel,tuned} from '../../src/model/lecture/physics/registry.js'
import type {PhysicsAction,TuneAction} from '../../src/model/lecture/types.js'
import {examples} from '../../tools/lessons/labs/fieldlab.js'

describe('field lab lessons',()=>{
  const names=Object.keys(models) as (keyof typeof models)[]
  it('keeps the bilingual lesson, model and scene in sync',()=>{
    expect(Object.keys(views).sort()).toEqual([...names].sort())
    expect(Object.keys(examples).sort()).toEqual([...names].sort())
  })
  it('keeps the complete camera orbit reachable with the original local controls',()=>{
    for(const name of ['biotloop','crossdrift'] as const){
      for(const key of ['yaw','tilt']){
        const control=models[name].spec.controls.find(c=>c.key===key)!
        expect(rulerFor(control,control.initial)).toMatchObject({min:control.min,max:control.max})
      }
    }
  })
  for(const name of names){
    const {spec,study}=models[name],Scene=views[name],story=examples[name]!
    it(name+' · both titles match the local cue and all steps resolve',()=>{
      expect(spec.title).toMatch(models[name].cue)
      expect(spec.en).toMatch(models[name].cue)
      for(const math of study.tex)expect(renderToString(math,{throwOnError:true})).toContain('katex')
      for(const zh of [true,false]){
        const {steps}=lesson(name,zh)
        expect(steps.length).toBeLessThanOrEqual(9)
        for(const step of steps)StepSchema.parse(step)
        expect(checkSteps({steps,kind:'lesson',checkTex:()=>null,onBoard:new Map()})).toEqual([])
      }
      const params=(o:Record<string,number>)=>Object.entries(o).map(([key,value])=>({key,value}))
      let a:PhysicsAction={type:'physics',id:'main',model:name,guess:story.ask![0],focus:story.lecture[0]![3],params:params(story.p??{})}
      for(const [i,[cn,en,at,focus,change]] of story.lecture.entries()){
        expect(cn&&en).toBeTruthy()
        if(i){
          const b:TuneAction={type:'tune',target:'main',...(at!==undefined?{at}:{}),focus,params:params(change??{})}
          expect(checkModel(a,b)).toEqual([])
          a=tuned(a,b)
        }
        expect(checkModel(a)).toEqual([])
        const p=settings(spec,a),t=stopTime(a,p,spec)
        expect(t).toBeGreaterThanOrEqual(0)
        const s=spec.sample(p,t,true)
        expect(s.issue).toBeUndefined()
        expect(s.metrics.every(m=>typeof m.value==='string'||Number.isFinite(m.value))).toBe(true)
        expect(s.metrics).toHaveLength(spec.focuses!.length)
        expect(renderToStaticMarkup(<svg><Scene uid="check" name={name} p={p} t={t} zh compact={i%2===0} focus={focus}/></svg>)).not.toMatch(/NaN|Infinity|undefined/)
      }
    })
    it(name+' · comparison and predicted marks at the control bounds',()=>{
      for(const mode of ['min','initial','max'] as const){
        const p=Object.fromEntries(spec.controls.map(c=>[c.key,c[mode]]))
        const pair=study.compare!(p),end=spec.duration(p)
        expect(spec.controls.filter(c=>p[c.key]!==pair[c.key])).toHaveLength(1)
        const action:PhysicsAction={type:'physics',id:'a',model:name,guess:story.ask![0],
          params:Object.entries(p).map(([key,value])=>({key,value}))}
        expect(checkModel(action)).toEqual([])
        expect(checkModel({...action,params:Object.entries(pair).map(([key,value])=>({key,value}))})).toEqual([])
        const mark=study.forecast!,reading=mark.read(p,stopTime(action,p,spec))
        expect(predictionFits(action,[reading])).toBe(true)
        expect(comparePosition(action,[reading],'zh').close).toBe(true)
        for(const m of models[name].moments(p,end)){
          expect(m.t).toBeGreaterThanOrEqual(0)
          expect(m.t).toBeLessThanOrEqual(end)
          expect(spec.sample(p,m.t,false).metrics.every(b=>typeof b.value==='string'||Number.isFinite(b.value))).toBe(true)
        }
        const svg=renderToStaticMarkup(<svg><Scene uid="pair" name={name} p={p} t={end} zh={false} compact counterpart={pair}/></svg>)
        expect(svg).not.toMatch(/NaN|Infinity|undefined/)
      }
    })
    it(name+' · separate interactive prediction from the reveal',()=>{
      const p=Object.fromEntries(spec.controls.map(c=>[c.key,c.initial]))
      const mark=study.forecast!,axis={...mark.scale(p),unit:mark.unit}
      const t=models[name].moments(p,spec.duration(p)).find(k=>k.key===spec.predictAt)!.t
      expect(t).toBeGreaterThan(0)
      expect(mark.read(p,t)).toBeGreaterThanOrEqual(axis.min)
      expect(mark.read(p,t)).toBeLessThanOrEqual(axis.max)
      expect(spec.sample(p,t,true).metrics[0]!.value).toBe(mark.read(p,t))
      for(const compact of [true,false])for(const zh of [true,false]){
        const render=(phase:'place'|'done',time:number)=>renderToStaticMarkup(<svg>
          <Position.Provider value={{phase,axis,label:mark.label,timed:false,describe:String,set:()=>{}}}>
            <Scene uid="test" name={name} p={p} t={time} zh={zh} compact={compact}/>
          </Position.Provider>
        </svg>)
        const before=render('place',t)
        expect(before).toBe(render('place',0))
        expect(before).toContain('data-guess-axis')
        expect(before).not.toContain('data-answer')
        expect(render('done',t)).toContain('data-answer')
      }
    })
  }
})
