import {describe,expect,it} from 'vitest'
import {assemblyAt,closeTime,slack} from '../../src/model/lecture/labs/drafting-fit.js'
import {separationTime} from '../../src/client/lecture/labs/drafting-fit.js'
import {emptyHit,tracer} from '../../src/client/lecture/labs/drafting-depth.js'

const p={shoulder:36,ring:3,wheel:30,spread:18,push:0,part:2}
const seated=(change:Partial<typeof p>={})=>assemblyAt({...p,...change},closeTime)

describe('同轴拆装与首次接触',()=>{
  it('拖到拆装手柄端点时能落座，放在中途仍保留未贴合的间隙',()=>{
    for(const right of [238,313]){
      const drag=(x:number)=>assemblyAt(p,separationTime(x,87,right))
      expect(drag(87.000005).open).toBe(1)
      expect(drag((87+right)/2).open).toBe(.5)
      expect(drag(right-4).open).toBeGreaterThan(0)
      expect(drag(right-1)).toMatchObject({open:0,play:3,right:3,miss:0})
      expect(drag(right-1e-7).open).toBe(0)
    }
    expect(assemblyAt(p,closeTime-1e-7).open).toBeGreaterThan(0)
  })
  it('爆炸图改变空白，复位后轮的两侧间隙之和不变',()=>{
    const out=assemblyAt(p,0),wider=assemblyAt({...p,spread:24},0)
    expect(out.spacer.from-out.pin.to).toBe(18)
    expect(out.wheel.from-out.spacer.to).toBe(18)
    expect(out.plate.from-out.wheel.to).toBe(21)
    expect(wider.right).toBe(27)
    expect(seated()).toMatchObject({play:3,left:0,right:3,miss:0})
    expect(seated({spread:24,push:100})).toMatchObject({play:3,left:3,right:0,miss:0})
    expect(seated({push:50})).toMatchObject({left:1.5,right:1.5})
  })
  it('零游隙、肩不到位与有游隙是不同状态，十进制恰相等不引入相交',()=>{
    expect(seated({ring:6})).toMatchObject({play:0,miss:0})
    const short=seated({ring:6,shoulder:34})
    expect(short).toMatchObject({reserve:-2,miss:2,play:0,shoulder:-2})
    expect(short.wheel.to).toBe(0)
    expect(slack(32.3,3.1,29.2)).toBe(0)
    expect(slack(32.3-1e-12,3.1,29.2)).toBeLessThan(0)
    expect(slack(32.3+1e-12,3.1,29.2)).toBeGreaterThan(0)
  })
  it('中途逐件沿轴移动，轴与孔同心，轮、环、座及粗轴肩之间均不穿插',()=>{
    for(const input of [p,{...p,ring:6,wheel:34,shoulder:30},{...p,ring:2,wheel:26,shoulder:42,push:100}]){
      for(const t of [0,.37,1.4,3.5,closeTime]){
        const a=assemblyAt(input,t)
        expect(a.root).toBeLessThanOrEqual(a.spacer.from)
        expect(a.spacer.to).toBeLessThanOrEqual(a.wheel.from)
        expect(a.wheel.to).toBeLessThanOrEqual(0)
        expect(a.shoulder).toBeLessThanOrEqual(0)
        expect(a.left+a.right).toBeCloseTo(2*a.spacing+a.play,12)
        for(const part of a.parts.slice(1))for(const e of part.pieces)expect(e.hole).toMatchObject({u:0,v:0})
      }
    }
  })
  it('从座板外侧看，孔中可见导向端，孔外先见座板',()=>{
    const a=seated(),h=emptyHit(),cast=tracer(a.solid,[1,0,0])
    cast(0,0,0,h)
    expect(h).toMatchObject({id:0,depth:12})
    cast(0,6,0,h)
    expect(h).toMatchObject({id:3,depth:14})
  })
})
