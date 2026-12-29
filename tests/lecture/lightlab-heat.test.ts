import {expect,it} from 'vitest'
import {canonical,fluctuations,peakTemp,perSite} from '../../src/model/lecture/labs/lightlab-heat.js'
import {exposure} from '../../src/model/lecture/labs/lightlab-series.js'

const p={sites:12,temp:.5,bin:2,seed:17}
it('多单元正则分布包含全部可区分微观态，匹配独立枚举的配分、平均能和涨落',()=>{
  const a=canonical(p)
  let z=0,sum=0,sum2=0,ways=0
  for(let m=0;m<2**p.sites;m++){
    let n=0
    for(let j=0;j<p.sites;j++)n+=(m>>j)&1
    if(n===p.bin)ways++
    const weight=Math.exp(-n/p.temp)
    z+=weight
    sum+=n*weight
    sum2+=n*n*weight
  }
  expect(ways).toBe(66)
  expect(a.ways).toBe(ways)
  expect(a.z).toBeCloseTo(z,10)
  expect(a.mean).toBeCloseTo(sum/z,10)
  expect(a.variance).toBeCloseTo(sum2/z-(sum/z)**2,10)
  expect(a.probs.reduce((x,y)=>x+y)).toBeCloseTo(1,14)
  expect(a.variance/(a.n*a.temp**2)).toBeCloseTo(a.c,13)
  expect(a.one!*ways).toBeCloseTo(a.chance,13)
  expect(canonical({...p,sites:1})).toMatchObject({ways:0,chance:0,one:undefined})
})
it('热容等于平均能量对温度的导数，峰由极值方程给出，零温按正温极限',()=>{
  const h=1e-6
  for(const t of [.06,.15,peakTemp,.5,1,2,3]){
    const diff=(perSite(t+h).p-perSite(t-h).p)/(2*h)
    expect(perSite(t).c).toBeCloseTo(diff,8)
  }
  expect(peakTemp).toBeCloseTo(.41677827980048,12)
  expect(perSite(peakTemp).c).toBeCloseTo(.43922883989,9)
  expect(perSite(0)).toEqual({q:0,p:0,c:0})
  expect(perSite(Number.MIN_VALUE).c).toBe(0)
  expect(perSite(.5).c).toBeGreaterThan(perSite(2).c)
  expect(canonical({...p,temp:2}).variance).toBeGreaterThan(canonical(p).variance)
})
it('一次记录逐格相加等于 K，样本方差和理论方差互不替代',()=>{
  expect(fluctuations(p,0).last).toBeUndefined()
  expect(fluctuations(p,exposure(1)).sampleVar).toBe(0)
  const a=fluctuations(p,exposure(512))
  expect(a.last).toBe(a.up.filter(Boolean).length)
  expect(a.tally.reduce((s,v)=>s+v)).toBe(512)
  expect(a.tally.reduce((s,v,j)=>s+v*(j-a.sampleMean!)**2,0)/512).toBeCloseTo(a.sampleVar!,12)
  expect(a.tally).toEqual(fluctuations({...p},exposure(512)).tally)
  expect(fluctuations({...p,temp:0},exposure(8))).toMatchObject({last:0,sampleMean:0,sampleVar:0})
})
