import {expect,it} from 'vitest'
import {pulseFrame,rabi,stateAt} from '../../src/model/lecture/labs/lightlab-rabi.js'
import {exposure} from '../../src/model/lecture/labs/lightlab-series.js'

const p={drive:1,detune:0,pulse:.5,seed:17}
it('共振 π/2、π、2π 与相邻非零概率，测前演化守恒',()=>{
  expect(stateAt(p,.25).excited).toBeCloseTo(.5,14)
  expect(stateAt(p,.5)).toMatchObject({excited:1,ground:0,e:-1})
  expect(stateAt(p,1)).toMatchObject({excited:0,ground:1,gr:-1})
  expect(stateAt(p,1-1e-12).excited).toBeGreaterThan(0)
  expect(stateAt(p,1+1e-12).excited).toBeGreaterThan(0)
  expect(stateAt({...p,drive:0,detune:.53},.3).ground).toBe(1)
  expect(stateAt({...p,drive:0},2)).toMatchObject({ground:1,excited:0,frequency:0})
  for(const drive of [0,.1,1,2])for(const detune of [-2,-.255,0,1.3,2])for(const u of [0,.1,.5,1,1.81,2]){
    const q=stateAt({...p,drive,detune},u)
    expect(q.ground+q.excited).toBeCloseTo(1,14)
    expect(q.excited).toBeLessThanOrEqual(q.ceiling+1e-15)
  }
})
it('失谐加快振荡却降低上限，反号只翻转基态振幅的虚部',()=>{
  const u=.5/Math.SQRT2
  const a=stateAt({...p,detune:1},u),b=stateAt({...p,detune:-1},u)
  expect(a.frequency).toBeCloseTo(Math.SQRT2,14)
  expect(a.ceiling).toBeCloseTo(.5,14)
  expect(a.excited).toBeCloseTo(.5,14)
  expect(a.excited).toBe(b.excited)
  expect(a.gi).toBe(-b.gi)
})
it('先驱动，再在每个新制备副本上测一次，任意倒回只截取前缀',()=>{
  const q={...p,pulse:.25},t=pulseFrame+exposure(1)
  expect(rabi(p,pulseFrame/2).u).toBe(.25)
  expect(rabi(p,pulseFrame)).toMatchObject({excited:1,k:0,last:undefined})
  expect(rabi(q,t-1e-12).k).toBe(0)
  expect(rabi(q,t)).toMatchObject({k:1,u:.25})
  const a=rabi(q,10)
  expect(a.record.slice(0,8)).toEqual(rabi(q,pulseFrame+exposure(8)).record)
  expect(a.record.filter(s=>s==='e').length).toBe(a.hits)
  expect(rabi(p,10).hits).toBe(512)
  expect(rabi({...p,pulse:1},10).hits).toBe(0)
})
