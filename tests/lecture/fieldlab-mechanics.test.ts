import {describe,expect,it} from 'vitest'
import {recoilwedge,wedgeAt} from '../../src/model/lecture/labs/fieldlab-wedge.js'
import {spoolAt,spoolpull,throughFoot} from '../../src/model/lecture/labs/fieldlab-spool.js'
import {strikeAt,strikeClock,percussion,strikepivot} from '../../src/model/lecture/labs/fieldlab-percussion.js'

describe('free wedge and latched wedge',()=>{
  const p=Object.fromEntries(recoilwedge.spec.controls.map(c=>[c.key,c.initial]))
  it('ties the two lab-frame motions to relative travel and the normal reaction',()=>{
    const T=recoilwedge.spec.duration(p),a=wedgeAt(p,T)
    expect(a.normal).toBeCloseTo(4,12)
    expect(a.dx).toBeCloseTo(-.5,12)
    expect(a.x).toBeCloseTo(1.5,12)
    expect(wedgeAt(p,T/2).relative).toBeCloseTo(1,12)
    expect(wedgeAt(p,T/Math.SQRT2).relative).toBeCloseTo(2,12)
    const fixed=wedgeAt({...p,lock:1},T*1.2)
    expect(fixed.normal).toBeCloseTo(5,12)
    expect(fixed.x).toBeCloseTo(2,12)
    expect(fixed.cm).toBeCloseTo(.5,12)
    expect(fixed.dx).toBeCloseTo(0,12)
    expect(fixed.time).toBe(fixed.end)
  })
  it('preserves energy and balances the two horizontal impulses, including the latch',()=>{
    for(const angle of [15,30,45,60,75])for(const lock of [0,1])for(const mass of [.5,1,5]){
      const q={...p,mass,angle,lock},T=recoilwedge.spec.duration(q)
      for(const f of [0,.45,1]){
        const a=wedgeAt(q,f*T)
        expect(a.energy).toBeCloseTo(a.m*a.g*a.fall,10)
        expect(a.M*a.V*a.V/2).toBeCloseTo(a.work,10)
        expect(a.px).toBeCloseTo(a.normal*a.s*a.time,10)
        expect(a.px+a.pw).toBeCloseTo(a.total,10)
        expect(a.m*a.x+a.M*a.dx).toBeCloseTo((a.m+a.M)*a.cm,10)
        expect(a.x-a.dx).toBeCloseTo(a.relative*a.c,10)
      }
    }
  })
})

describe('underhand pull',()=>{
  const p=Object.fromEntries(spoolpull.spec.controls.map(c=>[c.key,c.initial]))
  it('distinguishes a zero moment from the friction needed for rolling',()=>{
    expect(spoolAt(p,1).ax).toBeCloseTo(-.48236191,7)
    expect(spoolAt({...p,angle:0},1).ax).toBeCloseTo(1)
    expect(spoolAt({...p,angle:90},1).ax).toBeCloseTo(-1)
    const a=spoolAt({...p,angle:60},1)
    expect(a.ax).toBe(0)
    expect(a.need).toBeCloseTo(3)
    expect(spoolAt({...p,angle:60,mu:a.need/a.N},1).rolls).toBe(true)
    expect(spoolAt({...p,angle:60,mu:.1},1).ax).toBeCloseTo(.75980762,7)
    for(const ratio of [.2,.5,.8]){
      const angle=throughFoot({...p,ratio})
      expect(spoolAt({...p,ratio,angle},1).ax).toBe(0)
      expect(spoolAt({...p,ratio,angle:angle-1e-8},1).ax).toBeGreaterThan(0)
      expect(spoolAt({...p,ratio,angle:angle+1e-8},1).ax).toBeLessThan(0)
    }
  })
  it('matches force, torque and the work lost to slip for every regime',()=>{
    for(const angle of [0,20,60,75,90])for(const mu of [0,.1,.5,1])for(const mass of [1,4])for(const pull of [0,8]){
      const a=spoolAt({...p,angle,mu,mass,pull},.91)
      expect(a.m*a.ax).toBeCloseTo(a.F*a.c+a.friction,11)
      expect(a.I*a.alpha).toBeCloseTo(a.F*a.r+a.friction*a.R,11)
      expect(a.slip).toBeCloseTo(a.dx+a.R*a.phi,11)
      expect(a.work).toBeCloseTo(a.energy+a.heat,10)
      expect(a.heat).toBeGreaterThanOrEqual(0)
      if(a.rolls)expect(a.slip).toBe(0)
      else expect(a.slip).toBeGreaterThan(0)
    }
  })
})

describe('a signed transverse impulse on a pivoted rod',()=>{
  const p=Object.fromEntries(strikepivot.spec.controls.map(c=>[c.key,c.initial]))
  it('separates the impact from the later radial force',()=>{
    const before=strikeAt(p,0),a=strikeAt(p,strikeClock)
    expect(before.J).toBe(0)
    expect(before.bearing).toBe(0)
    expect(a.I).toBeCloseTo(1.44,12)
    expect(a.px).toBeCloseTo(1.5,12)
    expect(a.reaction).toBeCloseTo(-.5,12)
    expect(a.rate).toBeCloseTo(5/6,12)
    const b=strikeAt({...p,hit:80},.46)
    expect(b.reaction).toBe(0)
    expect(b.bearing).toBeCloseTo(20/9,12)
    expect(b.theta).toBeCloseTo(4/9,12)
    expect(b.sweet).toBeCloseTo(80,12)
    expect(strikeAt({...p,hit:120},.46).reaction).toBeCloseTo(1,12)
    expect(strikeAt({...p,hit:80,tip:1.5},.46).reaction).toBeCloseTo(-.4,12)
    expect(strikeAt({...p,hit:100,tip:1.5},.46).reaction).toBe(0)
  })
  it('satisfies angular and linear impulse balances including a reversal and a strike on the pivot',()=>{
    for(const mass of [1,1.3,6])for(const tip of [0,.7,3])for(const kick of [-3,0,1.1]){
      const q={...p,mass,tip,kick},point=percussion(q).sweet
      for(const hit of [0,point-1e-8,point,point+1e-8,120]){
        const a=strikeAt({...q,hit},.86)
        expect(a.rate*a.I).toBeCloseTo(kick*hit/100,13)
        expect(a.reaction+kick).toBeCloseTo((mass+tip)*a.rate*a.cm,12)
        expect([a.x,a.y].every(Number.isFinite)).toBe(true)
        expect(Math.hypot(a.x,a.y)).toBeCloseTo(a.cm,12)
        if(hit===point||kick===0)expect(a.reaction).toBe(0)
        else expect(Math.sign(a.reaction)).toBe(Math.sign(kick*(hit-point)))
      }
    }
  })
})
