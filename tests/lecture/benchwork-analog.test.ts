import {bridge,bridgeMoments} from '../../src/model/lecture/labs/benchwork-rectcap.js'
import {expect,it} from 'vitest'
import {scope,scopeMoments} from '../../src/model/lecture/labs/benchwork-cescope.js'

it('cescope 静态点和示波器共用负载线，饱和及截止的边界可以精确停靠',()=>{
  const p={bias:24,amp:32,rc:1,vcc:5,beta:100}
  const at=(t:number,amp=p.amp,bias=p.bias)=>scope({...p,amp,bias},t)
  expect(at(0)).toMatchObject({ib:24,ic:2.4,vce:2.6,region:'active'})
  expect(at(1.5)).toMatchObject({ib:56,ic:4.8,vce:.2,region:'sat'})
  expect(at(4.5)).toMatchObject({request:-8,ib:0,vce:5,region:'off'})
  expect(at(1.5,12).vce).toBeCloseTo(1.4,11)
  expect(at(4.5,12).vce).toBeCloseTo(3.8,11)
  expect(at(1.5,24).region).toBe('edge')
  expect(at(1.5,24-1e-9).region).toBe('active')
  expect(at(1.5,24+1e-9).region).toBe('sat')
  const stops=scopeMoments(p),knee=stops.find(m=>m.key==='knee')!.t,zero=stops.find(m=>m.key==='cut')!.t
  expect(at(knee)).toMatchObject({ib:48,region:'edge'})
  expect(at(zero)).toMatchObject({request:0,region:'off'})
  expect(at(zero-1e-6).ib).toBeGreaterThan(0)
  expect(at(zero+1e-6).ib).toBe(0)
  for(const {t} of stops){
    const a=at(t)
    expect(a.ic*a.rc+a.vce).toBeCloseTo(a.vcc,11)
    expect(at(t,0).vce).toBe(at(0).vce)
  }
  expect(scopeMoments({...p,amp:24})).toHaveLength(5)
  expect(at(1.5,12,42).region).toBe('sat')
  expect(at(4.5,12,42).region).toBe('active')
})

it('rectcap 在桥电流归零后脱离，跨半周按 RC 衰减，在交点重新接通',()=>{
  const p={vp:10,drop:.7,hz:50,rl:1,c:47},b=bridge(p)
  const time=(key:string)=>bridgeMoments(p).find(m=>m.key===key)!.t
  expect(b.at(1.5)).toMatchObject({source:10,v:8.6,pair:1,ic:0})
  expect(b.at(4.5)).toMatchObject({source:-10,v:8.6,pair:2,ic:0})
  const shared=b.at(time('share')),cut=b.at(time('release')),rise=b.at(time('charge'))
  expect(shared.ic).toBeLessThan(0)
  expect(shared.supply).toBeGreaterThan(0)
  expect(shared.supply).toBeCloseTo(shared.i+shared.ic,12)
  expect(cut.supply).toBe(0)
  expect(cut.ms).toBeCloseTo(5.18513604,8)
  expect(cut.v/p.rl+p.c*p.vp*Math.PI/10*Math.cos(b.off)).toBeCloseTo(0,10)
  expect(b.at(3).v).toBeCloseTo(cut.v*Math.exp(-(10-cut.ms)/47),10)
  expect(b.at(3).v).toBeCloseTo(7.7473445,8)
  expect(rise.v).toBeCloseTo(rise.source-1.4,11)
  expect(rise.v).toBeCloseTo(cut.v*Math.exp(-(10+rise.ms-cut.ms)/47),10)
  expect(b.ripple).toBeCloseTo(1.37924468,8)
  expect(b.at(time('release')-1e-8).pair).toBe(1)
  expect(b.at(time('charge')-1e-8).pair).toBe(0)
  expect(rise.pair).toBe(1)
  expect(bridge({...p,c:100}).ripple).toBeCloseTo(.71983316,8)
  expect(bridge({...p,c:0}).at(3).v).toBe(0)
  for(const c of [0,.1,47,100]){
    const circuit=bridge({...p,c}),t0=circuit.at(0)
    expect(circuit.at(6).v).toBe(t0.v)
    for(let i=0;i<60;i++){
      const a=circuit.at(i/20),n=circuit.at(3+i/20)
      expect(a.source).toBeCloseTo(-n.source,11)
      expect(a.v).toBeCloseTo(n.v,11)
      expect(a.supply).toBeCloseTo(a.ic+a.i,10)
      expect(a.supply).toBeGreaterThanOrEqual(0)
      expect(a.v+1e-11).toBeGreaterThanOrEqual(a.raw)
      if(c===0)expect(a.v).toBeCloseTo(a.raw,11)
    }
  }
})
