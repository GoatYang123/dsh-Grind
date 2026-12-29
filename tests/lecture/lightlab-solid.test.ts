import {expect,it} from 'vitest'
import {allocations,microstate,multiplicity,solid,splitRank} from '../../src/model/lecture/labs/lightlab-solid.js'
import {exposure} from '../../src/model/lecture/labs/lightlab-series.js'

const p={na:2,nb:4,quanta:6,bin:2,seed:17}
const sum=(v:number[])=>v.reduce((a,b)=>a+b,0)
it('两块固体按微观态乘积加权，平均分配与最可能分配可以不同',()=>{
  const a=allocations(p)
  expect(a).toMatchObject({wa:3,wb:35,total:462,weight:105,modes:[1],mean:2})
  expect(a.weights).toEqual([84,112,105,80,50,24,7])
  expect(allocations({...p,na:1,nb:1}).modes).toEqual([0,1,2,3,4,5,6])
  expect(allocations({...p,na:3,nb:3,quanta:5}).modes).toEqual([2,3])
  for(const na of [1,2,8])for(const nb of [1,3,8])for(const quanta of [0,1,5,12]){
    const q=allocations({...p,na,nb,quanta})
    expect(sum(q.weights)).toBe(multiplicity(na+nb,quanta))
    expect(sum(q.weights.map((v,i)=>v*i))/q.total).toBeCloseTo(q.mean,12)
    expect(Number.isSafeInteger(q.total)).toBe(true)
  }
})
it('逐一解码 462 个微观态，能量守恒且无重复',()=>{
  const a=allocations(p),states=new Set<string>(),counts=a.weights.map(()=>0)
  for(let rank=0;rank<a.total;rank++){
    const s=splitRank(a,rank),{A,B}=microstate(a,s.qa,s.rank)
    if(sum(A)!==s.qa||sum(A)+sum(B)!==a.Q)throw Error('energy mismatch at rank '+rank)
    states.add([...A,...B].join(','))
    counts[s.qa]=counts[s.qa]!+1
  }
  expect(states.size).toBe(a.total)
  expect(counts).toEqual(a.weights)
})
it('示例和抽样分离，抽样可倒回，越界分配不伪造负能量',()=>{
  const zero=solid(p,0)
  expect(zero.displayed).toEqual({A:[1,1],B:[1,1,1,1]})
  expect(zero.k).toBe(0)
  expect(solid({...p,bin:7},0)).toMatchObject({displayed:undefined,chance:0,weight:0})
  expect(solid({...p,quanta:0,bin:0},exposure(8))).toMatchObject({chance:1,hit:8,total:1})
  for(const q of [p,{...p,na:8,nb:8,quanta:12}])for(const k of [1,4,8,128,512]){
    const b=solid(q,exposure(k)),{A,B}=b.displayed!
    expect(sum(A)).toBe(b.last)
    expect(sum(A)+sum(B)).toBe(q.quanta)
    expect(sum(b.tally)).toBe(k)
    expect(solid({...q,bin:0},exposure(k)).displayed).toEqual(b.displayed)
  }
})
