import {describe,expect,it} from 'vitest'
import {gasAt,gasScale,heatpaths,sameTemp} from '../../src/model/lecture/labs/fieldlab-gas.js'

describe('boundary work and state changes',()=>{
  const p=Object.fromEntries(heatpaths.spec.controls.map(c=>[c.key,c.initial]))
  it('distinguishes work, heat and internal energy for identical endpoints',()=>{
    const W=[1000,2000,1500,1476.28098571417]
    for(const path of [0,1,2,3]){
      const a=gasAt({...p,path},4)
      expect(a.work).toBeCloseTo(W[path]!,9)
      expect(a.U).toBe(6000)
      expect(a.Q).toBeCloseTo(6000+W[path]!,9)
    }
    expect(gasAt(p,2).work).toBe(1000)
    expect(gasAt(p,3).work).toBe(1000)
    expect(gasAt(p,2).U).toBe(1500)
    expect(gasAt({...p,path:1},2).work).toBe(0)
  })
  it('handles compression and the equal-temperature limit without division by zero',()=>{
    const q={...p,path:3,finalv:40,finalp:50}
    const r={...q,finalv:20,finalp:100,initialp:50,initialv:40}
    for(const t of [0,.5,2,3.71,4]){
      const a=gasAt(q,t),b=gasAt(r,t)
      expect(a.work).toBeCloseTo(2000*Math.log(2)*t/4,10)
      expect(b.work).toBeCloseTo(-a.work,10)
      expect(a.U).toBe(0)
      expect(a.Q).toBe(a.work)
    }
    const near=gasAt({...q,finalp:50+1e-9},4)
    expect(near.U).toBeGreaterThan(0)
    expect(near.work).toBeCloseTo(2000*Math.log(2),6)
    const same=sameTemp(p)
    expect(gasAt({...p,path:3,finalv:same.V,finalp:same.P},4).U).toBe(0)
  })
  it('matches p dV along partial paths, including degenerate stages and fixed states',()=>{
    for(const finalv of [5,20,40])for(const finalp of [50,100,250])for(const path of [0,1,2,3]){
      const q={...p,finalv,finalp,path}
      for(const t of [.7,1.91,2.1,3.51]){
        const a=gasAt(q,t),b=gasAt(q,t-.00001),c=gasAt(q,t+.00001)
        expect(c.work-b.work).toBeCloseTo(a.P*(c.V-b.V),9)
        expect(a.U).toBeCloseTo(1.5*(a.P*a.V-2000),9)
        expect(a.Q-a.work).toBeCloseTo(a.U,9)
        expect(Math.abs(a.work)).toBeLessThanOrEqual(gasScale(q).max+1e-9)
      }
    }
  })
})
