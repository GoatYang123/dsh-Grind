import {counter,counterMoments} from '../../src/model/lecture/labs/benchwork-ripplecount.js'
import {shifts} from '../../src/model/lecture/labs/benchwork-shiftchain.js'
import {hazard,hazardMoments} from '../../src/model/lecture/labs/benchwork-gatehazard.js'
import {expect,it} from 'vitest'
import {minimalSop} from '../../src/model/lecture/labs/benchwork-kmap.js'

it('kmap 的 256 张真值表都按积项数、变量出现次数依次取最小',()=>{
  // 独立枚举所有非空格子集合。若恰含变化位的所有组合，就是合法矩形（含跨边矩形）。
  const regions=Array.from({length:255},(_,i)=>i+1).flatMap(mask=>{
    const cells=Array.from({length:8},(_,i)=>i).filter(i=>mask&(1<<i))
    const varies=[4,2,1].filter(k=>new Set(cells.map(v=>v&k)).size===2).length
    return cells.length===2**varies?[{mask,price:32+3-varies}]:[]
  })
  for(let mask=0;mask<=255;mask++){
    const zones=regions.filter(g=>(g.mask&mask)===g.mask)
    const score=new Map<number,number>([[0,0]])
    const best=(left:number):number=>{
      if(score.has(left))return score.get(left)!
      const cost=Math.min(...zones.filter(z=>z.mask&left).map(z=>z.price+best(left&~z.mask)))
      score.set(left,cost)
      return cost
    }
    const {groups,literals,terms}=minimalSop(mask)
    expect(groups.reduce((n,g)=>n|g.mask,0)).toBe(mask)
    expect(32*terms+literals).toBe(best(mask))
    expect(terms).toBeLessThanOrEqual(4)
  }
  expect(minimalSop(85)).toMatchObject({expr:'C′',terms:1,groups:[{wrap:true,cells:[0,2,4,6]}]})
  expect(minimalSop(84).expr).toBe('BC′ + AC′')
  expect(minimalSop(202).expr).toBe('A′C + AB')
  expect(minimalSop(0)).toMatchObject({expr:'0',terms:0})
  expect(minimalSop(255)).toMatchObject({expr:'1',terms:1,literals:0})
})

it('gatehazard 两路同时交接、方向翻转和共识项均不会产生伪毛刺',()=>{
  const p={dp:1,dn:3,load:1,guard:0,rise:0}
  const sample=(t:number)=>hazard(p,t)
  expect(sample(0)).toMatchObject({width:2,a:1,ab:1,nc:0,out:1,lo:3,hi:5})
  expect(sample(2)).toMatchObject({a:0,ab:0,nc:0,out:1})
  expect(sample(3-1e-8).out).toBe(1)
  expect(sample(3).out).toBe(0)
  expect(sample(4)).toMatchObject({nc:1,out:0})
  expect(sample(5-1e-8).out).toBe(0)
  expect(sample(5).out).toBe(1)
  expect(hazard({...p,rise:1},3)).toMatchObject({ab:1,nc:1,width:0,out:1})
  expect(hazard({...p,guard:1},3)).toMatchObject({ab:0,nc:0,width:0,out:1})
  expect(hazard({...p,dn:1},2)).toMatchObject({ab:0,nc:1,width:0,out:1})
  expect(hazard({...p,dn:1.25,load:2},4)).toMatchObject({width:.25,out:0})
  for(const dp of [.5,1,4])for(const dn of [.5,2,4])for(const rise of [0,1])for(const guard of [0,1]){
    const q={...p,dp,dn,rise,guard},m=hazardMoments(q)
    expect(m.every(({t},j)=>j===0||m[j-1]!.t<t)).toBe(true)
    for(const {t} of m){
      const h=hazard(q,t)
      expect(h.out).toBe(hazard(q,t-p.load).any)
    }
  }
})

it('shiftchain 同沿读旧值，在各级传播延迟到达时一起写入',()=>{
  const p={s1:1,s2:1,s3:0,seed:0,delay:.5}
  expect(shifts(p,1)).toMatchObject({held:'100',word:'000',busy:true})
  expect(shifts(p,1.5)).toMatchObject({word:'100',d:6,busy:false})
  expect(shifts(p,3)).toMatchObject({held:'110',word:'100'})
  expect(shifts(p,5)).toMatchObject({held:'011',word:'110',code:6})
  expect(shifts(p,5.5)).toMatchObject({word:'011',code:3})
  expect(shifts({...p,delay:.8},5.8-1e-9).code).toBe(6)
  expect(shifts({...p,delay:.8},5.8).code).toBe(3)
  for(let seed=0;seed<8;seed++)for(const s1 of [0,1])for(const s2 of [0,1])for(const s3 of [0,1]){
    const q={...p,s1,s2,s3,seed}
    expect(shifts(q,1.5).code).toBe(4*s1+Math.floor(seed/2))
    expect(shifts(q,3.5).code).toBe(4*s2+2*s1+Math.floor(seed/4))
    expect(shifts(q,5.5).code).toBe(4*s3+2*s2+s1)
    expect(shifts(q,6).code).toBe(4*s3+2*s2+s1)
  }
})

it('ripplecount 下降沿逐级进位，稳定前按实际中间码读，边界采新值',()=>{
  const p={seed:3,delay:1,sync:0}
  const at=(t:number)=>counter(p,t)
  expect([0,1,2-1e-9,2,2.5,3,4,6].map(t=>at(t).code)).toEqual([3,3,3,2,2,0,4,4])
  expect(counter({...p,sync:1},2.5)).toMatchObject({code:4,stable:true,settled:2})
  expect(counter({...p,delay:.5},2.5)).toMatchObject({code:4,settled:2.5})
  expect(counter({...p,delay:.5+1e-9},2.5)).toMatchObject({code:0,stable:false})
  expect(counter({...p,seed:2},2)).toMatchObject({code:3,settled:2})
  expect([1,2,3,4].map(t=>counter({...p,seed:7},t).word)).toEqual(['111','110','100','000'])
  for(let seed=0;seed<8;seed++)for(const sync of [0,1])for(const delay of [.25,.5,.75,1,1.5]){
    const q={seed,sync,delay},moments=counterMoments(q)
    expect(moments.filter(m=>m.key==='sample')).toHaveLength(1)
    expect(moments.every(({t},i)=>i===0||moments[i-1]!.t<t)).toBe(true)
    const a=counter(q,6)
    expect(a.code).toBe((seed+1)%8)
    expect(a.settled).toBe(1+delay*(sync||!(seed&1)?1:(seed&2)?3:2))
    expect(counter(q,a.settled-1e-8).code).not.toBe(a.code)
    expect(counter(q,a.settled).code).toBe(a.code)
  }
})
