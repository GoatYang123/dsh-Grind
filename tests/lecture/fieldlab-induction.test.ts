import {describe,it,expect} from 'vitest'
import {crossdrift,driftAt,driftScale,orbitTime,guideSpeed} from '../../src/model/lecture/labs/fieldlab-drift.js'
import {lenzbrake,rodAt,rodTime,startX} from '../../src/model/lecture/labs/fieldlab-brake.js'

describe('guiding center drift and gyro-orbit',()=>{
  const p=Object.fromEntries(crossdrift.spec.controls.map(c=>[c.key,c.initial]))
  it('distinguishes the constant drift from the instantaneous speed',()=>{
    const T=orbitTime(p)
    expect(T*1e6).toBeCloseTo(10*Math.PI,12)
    expect(crossdrift.spec.sharedEnd).toBe(true)
    const q=driftAt(p,T/4),half=driftAt(p,T/2),end=driftAt(p,T)
    expect(q.vx).toBe(10)
    expect(q.vy).toBe(-10)
    expect(q.Fy).toBeCloseTo(0,12)
    expect(q.Fbx).toBeCloseTo(3.2,12)
    expect(half.vx).toBe(20)
    expect(half.y).toBeCloseTo(-10,12)
    expect(half.work).toBeCloseTo(.32,12)
    expect(end.vx).toBe(0)
    expect(end.x).toBeCloseTo(10*Math.PI,12)
    expect(end.z).toBeCloseTo(4*Math.PI,12)
    const twice=driftAt({...p,factor:2},2*T),sameTime=driftAt(p,2*T)
    expect(twice.x).toBeCloseTo(sameTime.x,12)
    expect(sameTime.z).toBeCloseTo(2*end.z,12)
    expect(sameTime.turns).toBe(2)
    expect(twice.radius).toBeCloseTo(2*q.radius,12)
  })
  it('obeys the vector Lorentz force, kinetic work, reversals and velocity selection',()=>{
    for(const pole of [0,1])for(const charge of [0,1])for(const electric of [-40,0,17])for(const field of [1,3.25,5]){
      const q={...p,pole,charge,electric,field},u=guideSpeed(q),T=orbitTime(q)
      for(const vx of [-40,u,0,34])for(const f of [0,.25,.5,1,1.722,10]){
        const setup={...q,vx},a=driftAt(setup,f*T),b=driftAt({...setup,charge:1-charge},f*T)
        expect(Math.hypot(a.x-a.gx,a.y-a.gy)).toBeCloseTo(a.radius,10)
        expect(a.x).toBeCloseTo(b.x,10)
        expect(a.y).toBeCloseTo(-b.y,10)
        expect(a.Fbx*a.vx+a.Fby*a.vy).toBeCloseTo(0,9)
        expect(a.kinetic-driftAt(setup,0).kinetic).toBeCloseTo(a.work,10)
        expect(a.Fy).toBeCloseTo(a.Fe+a.Fby,12)
        expect(Math.abs(a.vx)).toBeLessThanOrEqual(driftScale(setup).max+1e-10)
        if(vx===u){
          expect(a.force).toBe(0)
          expect(a.radius).toBe(0)
          expect(a.x).toBeCloseTo(a.gx,12)
        }
      }
    }
  })
})

describe('free magnetic braking with a resistor',()=>{
  const p=Object.fromEntries(lenzbrake.spec.controls.map(c=>[c.key,c.initial]))
  it('reverses current but not drag and leaves an open-circuit emf',()=>{
    const a=rodAt(p,1),b=rodAt({...p,field:-1000},1)
    expect(a.I).toBeCloseTo(-1/Math.E,12)
    expect(a.F).toBeCloseTo(-1/Math.E,12)
    expect(a.heat).toBeCloseTo(1-Math.exp(-2),12)
    expect(a.I).toBe(-b.I)
    expect(a.F).toBe(b.F)
    expect(a.emf).toBe(-b.emf)
    const open=rodAt({...p,open:1},1)
    expect(open.emf).toBe(-2)
    expect(open.I).toBe(0)
    expect(open.v).toBe(2)
    expect(open.heat).toBeCloseTo(0,12)
    expect(rodAt({...p,field:0},1).v).toBe(2)
  })
  it('conserves energy, obeys Faraday’s law and maps position back to time',()=>{
    for(const field of [0,.00004,-500,1000])for(const speed of [0,3])for(const open of [0,1])for(const mass of [.25,1]){
      const q={...p,field,speed,open,mass,length:1.5,resistance:1}
      for(const t of [0,.01,.25,1,2]){
        const a=rodAt(q,t),h=1e-5
        expect(a.initial).toBeCloseTo(a.kinetic+a.heat,12)
        expect(a.power).toBeCloseTo(-a.F*a.v,11)
        expect(a.I*a.emf).toBeCloseTo(a.power,12)
        if(t>0&&t<2)expect((rodAt(q,t+h).flux-rodAt(q,t-h).flux)/(2*h)).toBeCloseTo(-a.emf,7)
        if(speed)expect(rodTime(q,a.x)).toBeCloseTo(t,9)
        else expect(a.x).toBe(startX)
      }
    }
  })
})
