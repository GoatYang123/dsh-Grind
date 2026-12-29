import {describe,expect,it} from 'vitest'
import {sectionAt,sectioncut,travel} from '../../src/model/lecture/labs/drafting-section.js'
import {emptyHit,tracer} from '../../src/client/lecture/labs/drafting-depth.js'
import {fit,iso} from '../../src/client/lecture/labs/drafting-camera.js'
import {raster,render} from '../../src/client/lecture/labs/drafting-render.js'
import {sectionPath} from '../../src/client/lecture/labs/drafting-section.js'

const p={offset:-6,dia:20,seat:32,mode:0,feature:0}
const slice=(offset:number)=>sectionAt({...p,offset},travel)

// Independently integrate the actual SVG subpaths via ∮ x dy.
function inkArea(path:string){
  let total=0,x=0,y=0,y0=0,area=0
  const tokens=path.match(/[MHVZ]|-?[0-9.]+(?:e[+-]?\d+)?/g)!
  for(let i=0;i<tokens.length;i++){
    switch(tokens[i]){
      case 'M':x=Number(tokens[++i]);y0=y=Number(tokens[++i]);area=0;break
      case 'H':x=Number(tokens[++i]);break
      case 'V':{const n=Number(tokens[++i]);area+=x*(n-y);y=n;break}
      case 'Z':total+=Math.abs(area+x*(y0-y));break
      default:throw new Error(path)
    }
  }
  return total
}

describe('剖切线、三维切面和图纸实料',()=>{
  it('偏心 6 时开口 16，相切为 0，越过切点后只剩沉孔，过轴才是直径',()=>{
    for(const k of [1,-1]){
      expect(slice(k*6).small*2).toBe(16)
      expect(slice(k*10).small).toBe(0)
      expect(slice(k*(10-1e-9)).small).toBeGreaterThan(0)
      expect(slice(k*(10+1e-9)).small).toBe(0)
      expect(slice(k*11).large).toBeGreaterThan(0)
    }
    expect(slice(0)).toMatchObject({small:10,large:16,area:1392})
    const params={...p,dia:14.2,offset:25}
    const key=sectioncut.moments(params,travel).find(m=>m.key==='tangent')!
    expect(sectionAt(params,key.t)).toMatchObject({small:0,d:-7.1})
  })
  it('每条剖面路径的面积与解析值一致，穿过空洞的视线击中远壁而非剖面',()=>{
    for(const d of [-25,-22,-16,-10,-6,0,6,10,16,22,25]){
      const a=slice(d),s=2.36
      expect(inkArea(sectionPath(a,s))/s**2).toBeCloseTo(a.area,8)
      const cast=tracer(a.solid,[0,-1,0]),h=emptyHit()
      cast(0,0,12,h)
      if(Math.abs(d)<10)expect(h).toMatchObject({surface:'wall',id:0,depth:-10})
      else expect(h.surface).toBe('cut')
      cast(15,0,12,h)
      expect(h.surface).toBe('cut')
      expect(h.depth).toBeCloseTo(-d,9)
      cast(0,0,30,h)
      if(Math.abs(d)<16)expect(h).toMatchObject({surface:'wall',id:1,depth:-16})
      if(d>=22)expect(h.id).toBe(-1)
      if(d< -22)expect(h.surface).toBe('outer')
    }
  })
  it('剖切框通过后方实体时仍保留不透明的零件表面',()=>{
    const {solid}=slice(-6),f=fit(solid,iso,180,130)
    const b=raster(f.w*f.h),data=new Uint8ClampedArray(4*f.w*f.h)
    render(solid,f,{selected:0,accent:'opening',dark:true},data,b,f.w,f.h)
    let hits=0,transparent=0
    for(let i=0;i<b.depth.length;i++)if(Number.isFinite(b.depth[i])){
      hits++
      if(data[4*i+3]!==255)transparent++
    }
    expect(hits).toBeGreaterThan(1000)
    expect(transparent).toBe(0)
  })
  it('前后两张断面相同，切面后方可见的凸台却不同',()=>{
    expect(sectionPath(slice(-25),1)).toBe(sectionPath(slice(25),1))
    expect(slice(-25)).toMatchObject({area:1728,face:0,rear:22})
    expect(slice(25)).toMatchObject({area:1728,face:0,rear:0})
  })
})
