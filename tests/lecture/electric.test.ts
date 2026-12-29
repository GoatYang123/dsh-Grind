import {it,expect} from 'vitest'
import {setup,topics} from './lab-examples.js'
import {capacitor,alternating,ammeter,resonant} from '../../src/model/lecture/labs/electric.js'
import {gauss} from '../../src/model/lecture/labs/electric-field.js'

it('分清直流、交流和高斯面',()=>topics({
  rcflow:['RC 电路','电容充放电','RC charging'],rlcprobe:['RLC 谐振','series RLC resonance'],
  currentprobe:['串联电路','并联电路'],nodewalk:['Kirchhoff’s current law'],gaussball:['高斯定律','两个点电荷','电势','electric potential'],
},['并联 RLC 电路','电极电势','electric potential energy','遥控 RC 模型']))
it('RC 两个初态互补，电荷和功率的符号一致',()=>{
  const p=setup('rcflow')
  expect(capacitor(p,1).voltage).toBeCloseTo(6.32120559,7)
  expect(capacitor({...p,mode:1},0).charge).toBe(10000)
  for(const t of [0,.2,1,2,6]){
    const a=capacitor(p,t),b=capacitor({...p,mode:1},t)
    expect(a.current+b.current).toBe(0)
    expect(a.voltage+b.voltage).toBeCloseTo(10,12)
    expect(a.source*a.current).toBeCloseTo(a.current**2*1000+a.voltage*a.current,12)
  }
})
it('RLC 共振与逐时的电压守恒，低频时电流超前',()=>{
  const p=setup('rlcprobe')
  expect(alternating(p,0).current).toBeCloseTo(.04345663,7)
  expect(alternating({...p,hertz:resonant(p)},0)).toMatchObject({current:1,phase:0})
  expect(alternating({...p,hertz:1/(2*Math.PI*Math.sqrt(.1*.0001))},0).phase).toBe(0)
  expect(alternating({...p,hertz:25},0).phase).toBeLessThan(0)
  for(const hertz of [25,resonant(p),93.75])for(const t of [0,.001,.004]){
    const a=alternating({...p,hertz},t)
    expect(a.vr+a.vl+a.vc).toBeCloseTo(a.source,11)
    expect(alternating({...p,hertz},a.atPeak).current).toBeCloseTo(a.peak,11)
  }
})
it('断开一条支路，串并联分别查结点和功率平衡',()=>{
  const p=setup('currentprobe')
  expect(ammeter(p,0).current).toBe(1)
  expect(ammeter({...p,parallel:1},3).total).toBe(4.5)
  expect(ammeter({...p,parallel:1,open:1},3).total).toBe(1.5)
  for(const parallel of [0,1])for(const open of [0,1,2]){
    const a=ammeter({...p,parallel,open},1)
    expect(a.total).toBe(parallel?a.one+a.two:a.one)
    expect(a.power).toBeCloseTo(a.first+a.second)
  }
})
it('点电荷处与球面过电荷处分别排除奇点，平移高斯面不改变场',()=>{
  const p=setup('gaussball')
  expect(gauss(p,4)).toMatchObject({E:0,V:18,count:2})
  expect(gauss({...p,q2:-1},4)).toMatchObject({V:0,Ex:18,flux:0})
  expect(gauss(p,1.5).boundary).toBe(true)
  expect(gauss(p,4,1,0).probe).toBe(false)
  expect(gauss({...p,q2:0},4,1,0).probe).toBe(true)
  const a=gauss({...p,center:1,radius:.7},4,-.2,1),b=gauss(p,4,.2,1)
  expect(a.Ex).toBeCloseTo(-b.Ex,12)
  expect(a.Ey).toBeCloseTo(b.Ey,12)
  expect(a.flux).toBeCloseTo(36*Math.PI)
})
