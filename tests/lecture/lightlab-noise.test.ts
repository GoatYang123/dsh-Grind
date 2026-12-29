import {it,expect} from 'vitest'
import {homodyne,quadrature,gaussianDensity} from '../../src/model/lecture/labs/lightlab-noise.js'
import {exposure} from '../../src/model/lecture/labs/lightlab-series.js'

const p={angle:0,gain:4,eff:100,seed:17}
it('真空约定、损耗耦入与压缩噪声的投影半宽',()=>{
  expect(quadrature(p)).toMatchObject({sigma:.25,variance:.0625,ratio:.25,product:1/16})
  expect(quadrature({...p,angle:90})).toMatchObject({sigma:1,variance:1,ratio:4})
  expect(quadrature({...p,angle:45}).variance).toBeCloseTo(.53125,14)
  expect(quadrature({...p,eff:50}).variance).toBe(.15625)
  for(const angle of [0,13,45,90,160,180]){
    expect(quadrature({...p,angle,eff:0})).toMatchObject({sigma:.5,variance:.25,db:0})
    expect(quadrature({...p,angle,gain:1})).toMatchObject({sigma:.5,variance:.25,db:0})
    for(const eff of [0,12,50,89,100])for(const gain of [1,1.6,4,9]){
      const {pointX:u,pointY:v,x,y,vx,vy,sigma,product}=quadrature({...p,angle,eff,gain})
      expect(product).toBeGreaterThanOrEqual(1/16-1e-14)
      expect(u*u/vx+v*v/vy).toBeCloseTo(1,13)
      expect(u*x+v*y).toBeCloseTo(sigma,13)
      expect(gaussianDensity(0,sigma)*sigma).toBeCloseTo(1/Math.sqrt(2*Math.PI),14)
    }
  }
})
it('一次零拍只有一个实数，回退复用种子，测量结果与分布宽度分列',()=>{
  const all=homodyne(p,exposure(512)),early=homodyne(p,exposure(8))
  expect(all.record.slice(0,8)).toEqual(early.record)
  expect(early.rms).toBeCloseTo(Math.hypot(...early.record)/Math.sqrt(8),13)
  expect(early.last).toBe(early.record[7])
  expect(early.last).not.toBe(early.sigma)
  expect(homodyne({...p,seed:18},exposure(8)).record).not.toEqual(early.record)
  expect(homodyne(p,0)).toMatchObject({rms:undefined,last:undefined})
})
