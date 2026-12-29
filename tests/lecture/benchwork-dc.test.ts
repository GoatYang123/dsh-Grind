import {expect,it} from 'vitest'
import {solveDC} from '../../src/model/circuit/solve.js'
import {port} from '../../src/model/lecture/labs/benchwork-sourceport.js'
import {nodeResult} from '../../src/model/lecture/labs/benchwork-nodewalk.js'
import {fold} from '../../src/model/lecture/labs/benchwork-netfold.js'

const mix={r1:2,r2:6,r3:3,r4:3,link:0,volts:10}
it('netfold 用工作台逐线复算两个拓扑，开关闭合后跨接电阻不影响端口',()=>{
  expect(fold(mix,6)).toMatchObject({leg:6,parallel:3,resistance:5,total:2,i2:1,i3:1,vm:3})
  expect(fold({...mix,link:1,r4:9},6)).toMatchObject({leg:3,resistance:4,total:2.5,i4:0,vm:0})
  for(const link of [0,1])for(const r4 of [1,3,9,12]){
    const a=fold({...mix,link,r4},6)
    const s=solveDC({parts:[
      {kind:'source',id:'U',a:'A1',b:'A5',value:10},
      {kind:'resistor',id:'R1',a:'A1',b:'B1',value:2},
      {kind:'resistor',id:'R2',a:'B1',b:'E1',value:6},
      {kind:'resistor',id:'R3',a:'B3',b:'D3',value:3},
      {kind:'resistor',id:'R4',a:'D3',b:'E3',value:r4},
      {kind:'switch',id:'S',a:'D3',b:'D5',closed:!!link},
    ],wires:['B1-B3','E1-E5','E5-A5']})
    if(!s.ok)throw Error(String(s.issue))
    expect(s.total).toBeCloseTo(a.total,10)
    expect(s.part.R4!.amps).toBeCloseTo(a.i4,10)
    expect(s.volts.D3).toBeCloseTo(a.vm,10)
    expect(s.volts.B1).toBeCloseTo(a.vx,10)
  }
})
it('nodewalk 列式保留电流参考方向，两条回路的代数压降都闭合',()=>{
  for(const e1 of [0,10,12])for(const e2 of [0,3,7.5,9,12])for(const r3 of [1,6,12]){
    const a=nodeResult({e1,e2,r1:2,r2:3,r3},3)
    expect(a.i1+a.i2).toBeCloseTo(a.i3,12)
    expect(a.vx+a.i2*a.r2).toBeCloseTo(e2,12)
    expect(a.vx+a.i1*a.r1).toBeCloseTo(e1,12)
    expect(a.vx).toBeGreaterThanOrEqual(0)
    expect(a.vx).toBeLessThanOrEqual(Math.max(e1,e2))
  }
  const at=(e2:number)=>nodeResult({e2,e1:10,r1:2,r2:3,r3:6},6)
  expect(at(3).i2).toBeCloseTo(-1,12)
  expect(at(7.5)).toMatchObject({vx:7.5,i2:0})
  expect(at(7.5-1e-8).i2).toBeLessThan(0)
  expect(at(7.5+1e-8).i2).toBeGreaterThan(0)
  expect(at(9).vx).toBeCloseTo(8,12)
})
it('sourceport 置零保留支路，开路时没有负载电流，叠加电压再求功率',()=>{
  const p={e1:12,e2:-6,r1:3,r2:6,rl:6}
  const rows=Array.from({length:7},(_,j)=>port(p,j))
  expect(rows.map(a=>a.v)).toEqual([4.5,6,-1.5,4.5,6,0,4.5])
  expect(rows[1]!.i2).toBe(-1)
  expect(rows[3]).toMatchObject({power:3.375,naive:6.375})
  expect(rows[4]).toMatchObject({i:0,i1:2,i2:-2})
  expect(rows[5]).toMatchObject({rth:2,i:0,i1:0,i2:0})
  expect(port({...p,rl:2},6).v).toBe(3)
  for(const e2 of [-12,-6,0,12])for(const rl of [1,2,6,10])for(const r1 of [1,3,6,10]){
    for(const t of [0,1,2,3,4,5,6]){
      const a=port({...p,e2,rl,r1},t)
      expect(a.i1+a.i2).toBeCloseTo(a.i,11)
      expect(a.equivalent).toBeCloseTo(a.full,11)
      expect(a.power).toBeCloseTo(a.v*a.i,11)
    }
  }
  expect(port({...p,r1:6,e2:-12},6)).toMatchObject({full:0,v:0,power:0})
  const branch=(e2:number)=>port({r1:1,r2:1.25,rl:1.5,e1:10,e2},6).i2
  expect(branch(6)).toBe(0)
  expect(branch(6-1e-10)).toBeLessThan(0)
  expect(branch(6+1e-10)).toBeGreaterThan(0)
})
