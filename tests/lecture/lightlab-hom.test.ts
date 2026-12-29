import {expect,it} from 'vitest'
import {envelope,hom,splitter} from '../../src/model/lecture/labs/lightlab-hom.js'
import {exposure} from '../../src/model/lecture/labs/lightlab-series.js'

const p={delay:0,sigma:1,angle:0,reflect:50,seed:17}
it('HOM 与正交偏振、失衡、完全反射和极小延时边界',()=>{
  expect(splitter(p)).toMatchObject({split:0,together:.5,overlap:1,visibility:1})
  expect(splitter({...p,angle:90})).toMatchObject({split:.5,together:.25,overlap:0,visibility:0})
  expect(splitter({...p,angle:45}).split).toBeCloseTo(.25,14)
  const b=splitter({...p,reflect:70})
  expect(b.split).toBeCloseTo(.16,14)
  expect(b.baseline).toBeCloseTo(.58,14)
  expect(b.visibility).toBeCloseTo(.42/.58,14)
  expect(splitter({...p,delay:1e-10}).split).toBeCloseTo(1.25e-21,29)
  for(const reflect of [0,1,37,50,70,100])for(const angle of [0,25,80,90])for(const delay of [0,1,2,6]){
    const {split,together,baseline}=splitter({...p,reflect,angle,delay})
    expect(2*together+split).toBeCloseTo(1,14)
    expect(split).toBeLessThanOrEqual(baseline+1e-14)
    if(!reflect||reflect===100)expect(split).toBe(1)
  }
})
it('直接积分两强度包络平方根，再平方还原模重叠，延时按强度 RMS 定标',()=>{
  for(const [sigma,delay] of [[1,2],[2,-4],[.5,1.5],[1.5,.2]] as const){
    const dt=.005
    let integral=0
    for(let i=-5000;i<5000;i++){
      const t=i*dt
      integral+=Math.sqrt(envelope(t,sigma)*envelope(t-delay,sigma))*dt
    }
    const a=splitter({...p,sigma,delay})
    expect(a.overlap).toBeCloseTo(integral**2/(2*Math.PI*sigma**2),11)
    expect(a.at(-delay).split).toBe(a.split)
  }
  expect(splitter({...p,delay:2}).split).toBeCloseTo((1-Math.exp(-1))/2,13)
})
it('测量给出一对端口计数，单次和完整记录的概率含义不同',()=>{
  const all=hom(p,exposure(512))
  expect(all.counts[1]).toBe(0)
  expect(all.counts[0]!+all.counts[2]!).toBe(512)
  expect(all.counts[0]!).toBeGreaterThan(0)
  expect(all.counts[2]!).toBeGreaterThan(0)
  expect(hom(p,0).last).toBeUndefined()
  expect(hom({...p,reflect:100},exposure(512)).counts).toEqual([0,512,0])
  const q={...p,delay:2}
  expect(hom(q,exposure(128)).counts).toEqual(hom({...q},exposure(128)).counts)
  expect(hom(q,exposure(1)).rate).not.toBe(hom(q,exposure(1)).split)
})
