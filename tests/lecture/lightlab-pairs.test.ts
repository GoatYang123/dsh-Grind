import {expect,it} from 'vitest'
import {correlation,hbt} from '../../src/model/lecture/labs/lightlab-pairs.js'
import {exposure} from '../../src/model/lecture/labs/lightlab-series.js'

it('光子聚束和反聚束在时间窗中被平均，背景稀释为两路信号占比的乘积',()=>{
  expect(correlation(0,1,100,0)).toBe(0)
  expect(correlation(0,1,80,0)).toBeCloseTo(.36,14)
  expect(correlation(0,1,100,0,2)).toBeCloseTo(Math.exp(-1),14)
  expect(correlation(0,1,100,0,1e-12)).toBeCloseTo(2.5e-13,22)
  expect(correlation(2,1,100,0)).toBe(2)
  expect(correlation(2,1,100,0,2)).toBeCloseTo(2-Math.exp(-1),14)
  for(const t of [-4,-1,0,.5,1.2,4])for(const w of [0,.01,1,4]){
    expect(correlation(1,1,100,t,w)).toBe(1)
    expect(correlation(0,1,0,t,w)).toBe(1)
    expect(correlation(2,1,0,t,w)).toBe(1)
  }
})
it('跨零窗、边缘触零和单边窄窗分别与独立积分一致',()=>{
  const n=4096
  for(const d of [0,.3,.5,.99,1,1.01,3.6])for(const w of [.001,1,2,4]){
    const tau=.8
    let q=0
    for(let i=0;i<n;i++)q+=Math.exp(-Math.abs(d+w*((i+.5)/n-.5))/tau)/n
    const a=correlation(0,tau,73,d,w)
    expect(a).toBeCloseTo(1-.73**2*q,6)
    expect(correlation(0,tau,73,-d,w)).toBe(a)
    expect(correlation(2,tau,73,d,w)).toBeCloseTo(2-a,14)
  }
})
it('离散计数是独立采集块的泊松近似，零宽度下无可估计的计数比',()=>{
  const p={gate:2,mode:0,tau:1,signal:100,delay:0,seed:17},a=hbt(p,exposure(128))
  expect(a.baseline).toBe(32)
  expect(a.expected).toBeCloseTo(32/Math.E,12)
  expect(a.counts%1).toBe(0)
  expect(a.observed).toBe(a.counts/32)
  expect(hbt(p,exposure(512)).counts).toBeGreaterThanOrEqual(a.counts)
  expect(hbt(p,exposure(128)).counts).toBe(a.counts)
  expect(hbt({...p,gate:0},exposure(512))).toMatchObject({counts:0,baseline:0,observed:undefined})
  expect(hbt({...p,gate:4,mode:2},exposure(512)).observed).toBeGreaterThan(1)
})
