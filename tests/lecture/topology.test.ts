import {expect,it} from 'vitest'
import {topics,setup} from './lab-examples.js'
import {triangle,vanish,surface,knot,braid} from '../../src/model/lecture/labs/topology.js'
import {party,flows} from '../../src/model/lecture/labs/topology-edges.js'
it('几何、拓扑、组合和流各自匹配，避开网络流量与编织教程',()=>{
  topics({metricplane:['非欧几何','射影几何','消失点','hyperbolic geometry'],surfaces:['欧拉示性数','基本群','同胚','fundamental group'],
    knot:['纽结','三叶结','Reidemeister moves'],party:['生成函数','鸽巢原理','拉姆齐定理','Ramsey theory'],
    maxflow:['最大流','网络流','最小割','max flow','network flow']},['网络流量','网络流行语','鞋带怎么系','网络拓扑'])
})
it('M42 保角图的弧段对称，曲率改变角和，透视像距按深度缩小',()=>{
  const p=setup('metricplane')
  expect(triangle(p).sum).toBeCloseTo(270,10)
  expect(triangle({...p,kind:0}).sum).toBe(180)
  expect(triangle({...p,kind:2}).sum).toBeCloseTo(133.458204,5)
  for(const kind of [1,2])for(const side of [.01,.7,Math.PI/2]){
    const a=triangle({...p,kind,side})
    expect(a.point(.4)[0]).toBeCloseTo(a.point(.6)[1],9)
    expect(a.point(0)[0]).toBeCloseTo(1,9)
    expect(a.point(1)[0]).toBeCloseTo(0,9)
  }
  expect(vanish(p,3).right-vanish(p,3).left).toBe(1)
  expect(vanish(p,6).right).toBe(vanish(p,6).left)
})
it('M43 两极合并、网格细分和纵轴拉伸都保持各自的 χ',()=>{
  expect(surface(setup('surfaces',{hole:0}),6)).toMatchObject({V:32,E:66,F:36,loop:0})
  for(const mesh of [3,6,24])for(const stretch of [.01,1,100]){
    const p={hole:1,mesh,stretch},a=surface(p,6)
    expect(a.chi).toBe(0);expect(a.loop).toBeCloseTo(.42,12)
    expect(surface({...p,hole:0},3).chi).toBe(2)
  }
})
it('M44 消小圈和两交叉保着色，第三类核对全部 27 种入口',()=>{
  for(const trefoil of [0,1])for(const pairs of [0,2,4])for(const t of [0,1,3,5]){
    const a=knot({trefoil,pairs},t)
    expect(a.solutions.length).toBe(trefoil?9:3)
    if(t===5)expect(a.crossings).toBe(trefoil?3:1)
  }
  for(let i=0;i<27;i++){
    const a=[i%3,Math.floor(i/3)%3,Math.floor(i/9)]
    expect(braid([1,2,1],a).at(-1)).toEqual(braid([2,1,2],a).at(-1))
    expect(braid([-1,1],a).at(-1)).toEqual(a)
  }
})
it('M45 枚举六个人全部 32768 种着色，检查给出的见证与反色对称',()=>{
  const p=setup('party')
  expect(party({...p,six:0}).triangles).toHaveLength(0)
  expect(party(p).same).toBe(4)
  let min=20,failed=0
  for(let pattern=0;pattern<32768;pattern++){
    const a=party({pattern,six:1,pivot:pattern%6}),[i,j,k]=a.witness as [number,number,number]
    if(a.witness.length!==3||a.red(i,j)!==a.red(j,k)||a.red(i,j)!==a.red(i,k))failed++
    min=Math.min(min,a.triangles.length)
  }
  expect(failed).toBe(0);expect(min).toBe(2)
  expect(party({...p,pattern:32767-p.pattern!}).triangles).toEqual(party(p).triangles)
})
it('M46 正向停在 1，撤回中间边达到 2。穷举小容量独立对照所有割',()=>{
  const p=setup('maxflow')
  expect(flows(p,3).total).toBe(1)
  expect(flows(p,4).values).toEqual([1,1,1,1,0])
  for(let k=0;k<243;k++)for(const cross of [0,1]){
    const units=Array.from({length:5},(_,i)=>Math.floor(k/3**i)%3)
    const a=flows({sa:units[0]!,sb:units[1]!,at:units[2]!,bt:units[3]!,ab:units[4]!,cross},5)
    expect(a.total).toBe(a.cut.size)
    expect(a.values.every((v,i)=>v>=0&&v<=units[i]!)).toBe(true)
    expect(a.values[0]).toBe(a.values[2]!+a.values[4]!)
    expect(a.values[1]!+a.values[4]!).toBe(a.values[3])
  }
})
