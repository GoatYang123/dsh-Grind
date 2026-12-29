import {describe,it,expect} from 'vitest'
import {loopAt,loopLimit,tau,biotloop} from '../../src/model/lecture/labs/fieldlab-biot.js'
import {ampereAt,amperePeak,amperepath,enclosedShare} from '../../src/model/lecture/labs/fieldlab-ampere.js'
import {frame3,SpaceInk,type V3} from '../../src/client/lecture/labs/fieldlab-space.js'

describe('vector addition from current elements',()=>{
  const p=Object.fromEntries(biotloop.spec.controls.map(c=>[c.key,c.initial]))
  it('cancels on-axis transverse components by opposite pairs and by completion',()=>{
    const a=loopAt(p,4),b=loopAt(p,2),opposite=loopAt({...p,pair:1},2)
    expect(a.bz).toBeCloseTo(22.4794071393,9)
    expect(a.side).toBe(0)
    expect(b.x).toBe(0)
    expect(b.y).toBeCloseTo(3.577708764,8)
    expect(opposite.side).toBe(0)
    expect(opposite.bz).toBeCloseTo(a.bz/2,12)
    expect(loopAt({...p,amps:0},4).size).toBe(0)
  })
  it('matches a separate midpoint sum of cross products near and outside the loop',()=>{
    for(const [radius,rho,height,amps] of [[10,10,5,5],[10,15,5,5],[15,15,2,10],[5,20,2,-2]] as const){
      const q={...p,radius,rho,height,amps},a=loopAt(q,4)
      let bx=0,by=0,bz=0
      const n=512
      for(let i=0;i<n;i++){
        const u=(i+.5)*tau/n,X=radius*Math.cos(u),Y=radius*Math.sin(u)
        const dx=-Y*tau/n,dy=X*tau/n,rx=rho-X,ry=-Y
        const k=10*amps/Math.hypot(rx,ry,height)**3
        bx+=k*dy*height;by-=k*dx*height;bz+=k*(dx*ry-dy*rx)
      }
      expect(a.x).toBeCloseTo(bx,7)
      expect(a.y).toBeCloseTo(by,7)
      expect(a.bz).toBeCloseTo(bz,7)
      expect(loopAt({...q,pair:1},4).x).toBeCloseTo(a.x,10)
      expect(loopAt({...q,amps:-amps},4).bz).toBeCloseTo(-a.bz,11)
      for(const t of [0,.3,1.5,2,3.79,4])for(const pair of [0,1]){
        expect(loopAt({...q,pair},t).size).toBeLessThanOrEqual(loopLimit(q))
      }
    }
    expect(loopAt({...p,rho:15},4).bz).toBeCloseTo(-2.17135764,7)
  })
})

describe('Ampère path through a wire of finite radius',()=>{
  const p=Object.fromEntries(amperepath.spec.controls.map(c=>[c.key,c.initial]))
  it('separates tangency, partial coverage and concentric interior paths',()=>{
    expect(ampereAt(p,1).sum).toBeCloseTo(.8890384224,9)
    expect(ampereAt(p,2).tangent).toBeCloseTo(-200/3,12)
    expect(ampereAt(p,2).sum).toBe(0)
    expect(ampereAt(p,4).sum).toBe(0)
    expect(enclosedShare(2,5,7)).toBe(0)
    expect(enclosedShare(2,5,7-1e-8)).toBeGreaterThan(0)
    expect(enclosedShare(2,5,5)).toBeCloseTo(.4573866925295356,12)
    expect(enclosedShare(2,5,3)).toBe(1)
    expect(enclosedShare(2,1,0)).toBe(.25)
    expect(ampereAt({...p,offset:5},2).B).toBe(0)
    expect(ampereAt({...p,amps:-10,offset:5},4).sum).toBeCloseTo(-4.5738669253,9)
  })
  it('matches open arc integrals on both sides of the cylindrical boundary',()=>{
    for(const [wire,radius,offset] of [[2,5,8],[2,5,7],[2,5,5],[2,5,3],[2,5,0],[5,1,3],[3,3,0]] as const){
      const q={...p,wire,radius,offset},peak=amperePeak(q)
      for(const t of [.6,1.8,2,2.7,3.4,4]){
        const a=ampereAt(q,t),n=2048
        let sum=0
        for(let i=0;i<n;i++){
          const v=(i+.5)*a.angle/n,c=Math.cos(v),s=Math.sin(v),x=offset+radius*c,y=radius*s
          sum+=(x*c+y*s)/Math.max(wire*wire,x*x+y*y)
        }
        expect(a.sum).toBeCloseTo(sum*a.I*radius*a.angle/(n*tau),4)
        expect(Math.abs(a.sum)).toBeLessThanOrEqual(peak+1e-12)
      }
    }
  })
})

describe('3D field rendering',()=>{
  it('rotates a 3D basis and keeps the nearest surface regardless of drawing order',()=>{
    const lens=frame3(0,90,1,[10,10,0])
    const point:V3=[1.5,2,-.25]
    expect(Math.hypot(...frame3(72,-25,1,[0,0,0]).rotate(point))).toBeCloseTo(Math.hypot(...point),12)
    for(const order of [1,-1]){
      const image={width:40,height:40,data:new Uint8ClampedArray(40*40*4)} as ImageData
      const palette={red:[240,10,10],blue:[10,10,240]} as ConstructorParameters<typeof SpaceInk>[2]
      const g=new SpaceInk(lens,{image,z:new Float32Array(1600).fill(-Infinity)},palette)
      for(const z of [order,-order])g.tube([-5,0,z],[5,0,z],z>0?'red':'blue',2)
      const i=(20*40+20)*4
      expect(image.data[i]).toBeGreaterThan(image.data[i+2]!)
      expect(image.data[i+3]).toBe(255)
    }
  })
})
