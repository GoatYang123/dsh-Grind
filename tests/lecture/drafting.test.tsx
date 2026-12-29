import {renderToStaticMarkup} from 'react-dom/server'
import {describe,expect,it} from 'vitest'
import {examples} from '../../tools/lessons/labs/drafting.js'
import {models} from '../../src/model/lecture/labs/drafting.js'
import {bracket} from '../../src/model/lecture/labs/drafting-angle.js'
import type {Point} from '../../src/model/lecture/labs/drafting-solid.js'
import {views} from '../../src/client/lecture/labs/drafting.js'
import {fit,front,hitAt,iso,left,look,project,rotate,top,tour} from '../../src/client/lecture/labs/drafting-camera.js'
import {emptyHit,tracer} from '../../src/client/lecture/labs/drafting-depth.js'
import {Position} from '../../src/client/lecture/labs/paper.js'

describe('同一实体的三面投影、深度与孔',()=>{
  const p={front:18,edge:56,dia:16,feature:0},b=bracket(p)
  const {solid}=b
  function hit(eye:Point,origin:Point){
    const h=emptyHit()
    tracer(solid,eye)(...origin,h)
    return h
  }
  it('主、俯、左三个方向固定。后移底孔只改变俯视和左视，图上前缘在右',()=>{
    const origin:Point=[p.edge,p.front,0],frontEdge:Point=[p.edge,0,0]
    const a=fit(solid,left,320,180),side=project(a,origin)[0]
    expect((project(a,frontEdge)[0]-side)/a.scale).toBeCloseTo(18,12)
    expect((side-project(a,[0,60,0])[0])/a.scale).toBeCloseTo(42,12)
    expect(b.side).toBe(42)
    expect(bracket({...p,front:42}).side).toBe(18)
    const f=fit(solid,front,220,200)
    expect(project(f,origin)).toEqual(project(f,[p.edge,42,0]))
    for(const [i,c] of [iso,front,top,left,iso].entries())expect(tour(i)).toEqual(c)
  })
  it('正对两孔看得穿，换到侧面则只击中前表面。孔内斜视击中远壁',()=>{
    expect(hit(top.eye,[56,18,0]).id).toBe(-1)
    expect(hit(front.eye,[21,0,36]).id).toBe(-1)
    expect(hit(front.eye,[56,0,8])).toMatchObject({id:2,ny:-1})
    expect(hit(left.eye,[0,18,8])).toMatchObject({id:2,nx:-1})
    const c=look(0,45),wall=hit(c.eye,[56,34,0])
    expect(wall).toMatchObject({id:0,surface:'wall'})
    expect(wall.depth*c.eye[2]).toBeCloseTo(8,10)
    expect(wall.ny).toBeCloseTo(-1,10)
    const f=fit(solid,top,240,160)
    expect(hitAt(solid,f,...project(f,[56,18,0]))).toBe(0)
  })
  it('连续拖转不剪切坐标，背面和俯视的前后关系会反转',()=>{
    let c=iso
    for(let j=0;j<300;j++)c=rotate(c,11,j%7,3-j%11)
    for(const v of [c.eye,c.up,c.right])expect(Math.hypot(...v)).toBeCloseTo(1,12)
    expect(c.eye.reduce((a,n,i)=>a+n*c.right[i]!,0)).toBeCloseTo(0,12)
    expect(hit(rotate(top,180,1,0).eye,[74,28,0]).nz).toBe(-1)
    expect(hit(top.eye,[74,28,0]).nz).toBe(1)
  })
})

describe('真实课堂的猜题与揭晓',()=>{
  for(const name of Object.keys(models) as (keyof typeof models)[])it(name+' 的双语初态独立于揭晓时刻',()=>{
    const lab=models[name],Scene=views[name],q=lab.study.forecast!
    const p=Object.fromEntries(lab.spec.controls.map(c=>[c.key,c.initial]))
    const axis={...q.scale(p),unit:q.unit}
    const sample=examples[name]!
    expect(lab.study.whyEn.length).toBeLessThanOrEqual(60)
    expect(sample.lecture.length+1).toBeLessThanOrEqual(9)
    for(const ask of sample.ask!)expect(ask.length).toBeLessThanOrEqual(90)
    const inputs={...p,...sample.p}
    for(const [,,at,focus,change] of sample.lecture){
      Object.assign(inputs,change)
      const duration=lab.spec.duration(inputs),marks=lab.moments(inputs,duration)
      const key=at??lab.spec.predictAt
      const time=typeof key==='number'?key:marks.find(m=>m.key===key)!.t
      const i=lab.spec.focuses!.indexOf(focus!)
      for(const language of [true,false])expect(lab.spec.sample(inputs,time,language).metrics[i]?.value).toBeDefined()
    }
    const at=lab.moments(p,lab.spec.duration(p)).find(m=>m.key===lab.spec.predictAt)!.t
    expect(q.read(p,at)).toBeGreaterThanOrEqual(axis.min)
    expect(q.read(p,at)).toBeLessThanOrEqual(axis.max)
    expect(lab.cue.test(lab.spec.en)&&lab.cue.test(lab.spec.title)).toBe(true)
    for(const zh of [true,false])for(const compact of [true,false]){
      const draw=(phase:'place'|'done',t:number)=>renderToStaticMarkup(<svg>
        <Position.Provider value={{phase,axis,label:q.en,timed:false,describe:String,set:()=>{}}}>
          <Scene uid="drawing" name={name} t={t} compact={compact} zh={zh} p={p}/>
        </Position.Provider></svg>)
      const before=draw('place',0),after=draw('done',at)
      expect(before).toBe(draw('place',at))
      expect(before).toContain('data-guess-axis')
      expect(before).not.toContain('data-answer')
      expect(after).toContain('data-answer')
      expect(after).toContain('data-solid="orthographic"')
      expect(before+after).not.toMatch(/NaN|Infinity|undefined/)
    }
  })
})
