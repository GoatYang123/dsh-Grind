import {expect,it} from 'vitest'
import {lightcount,numberLaw,photonCount,tail} from '../../src/model/lecture/labs/lightlab-count.js'
import {batch,exposure,shots} from '../../src/model/lecture/labs/lightlab-series.js'

it('相同光子数均值下的四种分布，含压缩真空奇偶性、归一和完备矩',()=>{
  for(const mean of [0,1,2,4,6])for(const state of [0,1,2,3]){
    const {probs,masses,variance,g2,fano}=numberLaw(state,mean)
    const moment=(order:number)=>masses.reduce((s,v,i)=>s+v*i**order,0)
    expect(moment(0)).toBeCloseTo(1,12)
    expect(moment(1)).toBeCloseTo(mean,11)
    expect(moment(2)-mean**2).toBeCloseTo(variance,10)
    expect(probs[tail]).toBeCloseTo(masses.slice(tail).reduce((s,w)=>s+w,0),13)
    if(state===3)expect(masses.every((w,i)=>i%2===0||w===0)).toBe(true)
    if(mean){
      expect(g2).toBeCloseTo((moment(2)-mean)/(mean*mean),11)
      expect(fano).toBeCloseTo(variance/mean,13)
    }else{
      expect(g2).toBeUndefined()
      expect(fano).toBeUndefined()
    }
  }
  expect(numberLaw(0,2).probs[2]).toBeCloseTo(2*Math.exp(-2),14)
  expect(numberLaw(1,2).probs[2]).toBe(1)
  expect(numberLaw(2,2).probs[0]).toBeCloseTo(1/3,14)
  expect(numberLaw(3,2).probs[2]).toBeCloseTo(1/(3*Math.sqrt(3)),14)
})
it('任意时刻重播同一串完整计数，尾部不压成 10，空脉冲参与次数统计',()=>{
  const p={seed:17,mean:6,state:3,bin:tail},end=exposure(batch),a=photonCount(p,end)
  expect(a.record.some(n=>n>tail)).toBe(true)
  expect(a.record.every(n=>n%2===0)).toBe(true)
  expect(a.hits).toBe(a.record.filter(n=>n>=tail).length)
  expect(a.average).toBe(a.record.reduce((s,n)=>s+n,0)/batch)
  expect(photonCount({...p,bin:0},end).hits).toBe(a.record.filter(n=>!n).length)
  for(const k of [128,3,1,0,253,512]){
    const b=photonCount(p,exposure(k))
    expect(b.record).toEqual(a.record.slice(0,k))
    expect(b.tally.reduce((s,v)=>s+v,0)).toBe(k)
  }
  expect(photonCount({...p,seed:18},end).record).not.toEqual(a.record)
  expect(photonCount({...p,state:1},end).record.every(n=>n===6)).toBe(true)
  expect(photonCount({...p,mean:0},end)).toMatchObject({average:0,last:0,rate:0})
  expect(photonCount(p,0)).toMatchObject({last:undefined,rate:undefined,k:0})
  for(let k=1;k<=batch;k++) {
    expect(shots(exposure(k)-1e-12)).toBe(k-1)
    expect(shots(exposure(k))).toBe(k)
  }
})

it('弱脉冲均值可以不是整数，数态拒绝半个光子，尾概率不靠 1 减累计量',()=>{
  const p={state:0,mean:.1,bin:1,seed:17},a=photonCount(p,exposure(512))
  expect(a.chance).toBeCloseTo(.1*Math.exp(-.1),14)
  // Poisson(0.1) 的尾质量小于 Number.EPSILON。
  expect(a.probs[tail]).toBeCloseTo(2.51634780677032e-17,29)
  expect(numberLaw(2,.1).probs[tail]).toBeCloseTo((1/11)**10,22)
  expect(numberLaw(3,.1).g2).toBe(13)
  const fock={...p,state:1}
  expect(lightcount.constraints!(fock)).toHaveLength(1)
  expect(lightcount.spec.sample(fock,0,true).issue).toContain('整数')
  expect(lightcount.study.compare!(p)).toEqual({...p,state:2})
  expect(lightcount.constraints!(lightcount.study.compare!(p))).toEqual([])
})
