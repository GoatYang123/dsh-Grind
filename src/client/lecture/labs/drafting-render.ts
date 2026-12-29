import type {Point, Solid} from '../../../model/lecture/labs/drafting-solid.js'
import {pointOnFilm,type Viewport} from './drafting-camera.js'
import {emptyHit,tracer} from './drafting-depth.js'

// Pigment in shadow / on the lit face. Surface ink is independent of page color.
type Pigment=[number,number,number,number,number,number]
const enamel:Pigment=[37,69,132,193,221,251]
const steel:Pigment=[43,68,110,220,235,250]
const brass:Pigment=[135,70,28,255,213,131]
const jade:Pigment=[12,77,99,118,216,206]
const copper:Pigment=[151,52,27,255,188,104]
const paper:Pigment=[172,197,223,233,244,255]
const pigments={enamel,steel,brass,jade}
const light:Point=[-.44,-.53,.73]
export type Paint={selected:number;accent:'part'|'opening';dark:boolean}
export interface Raster {depth:Float32Array; normals:Int8Array}
export const raster=(pixels:number):Raster=>({depth:new Float32Array(pixels),normals:new Int8Array(pixels*4)})

/** Surface albedo, directional illumination, shadow rays and section marks are
 * evaluated at the actual 3D hit. The final pass adds a fine technical outline. */
export function render(solid:Solid,f:Viewport,paint:Paint,pixels:Uint8ClampedArray,
  buffers:Raster,width:number,height:number,moving=false){
  const {depth,normals}=buffers,{selected,accent,dark}=paint
  const {up,right,eye}=f,cut=solid.cut
  const cast=tracer(solid,eye),obstructed=tracer(solid,light),h=emptyHit(),shade=emptyHit()
  const dx=f.w/width,dy=f.h/height,step=dx/f.scale
  const [sx,sy,sz]=pointOnFilm(f,dx/2,dy/2)
  const vx=right[0]*step,vy=right[1]*step,vz=right[2]*step
  const ux=-up[0]*dy/f.scale,uy=-up[1]*dy/f.scale,uz=-up[2]*dy/f.scale
  pixels.fill(0)
  for(let row=0,p=0;row<height;row++){
    const x0=sx+ux*row,y0=sy+uy*row,z0=sz+uz*row
    for(let col=0;col<width;col++,p++){
      const x=x0+col*vx,y=y0+col*vy,z=z0+col*vz,k=p*4
      cast(x,y,z,h)
      depth[p]=h.depth
      if(h.id!==-1){
        const a=x+h.depth*eye[0],b=y+h.depth*eye[1],c=z+h.depth*eye[2]
        const {nx,ny,nz,surface,id,finish,rim}=h
        const face=Math.max(0,nx*eye[0]+ny*eye[1]+nz*eye[2])
        const l=nx*light[0]+ny*light[1]+nz*light[2]
        const side=nx*right[0]+ny*right[1]+nz*right[2]
        const high=nx*up[0]+ny*up[1]+nz*up[2]
        const lit=Math.max(0,.5*face+.44*high-.42*side)
        const wall=surface==='wall',slice=surface==='cut'
        const highlight=id===selected&&(accent==='part'||wall||rim>0)
        let pigment=slice?(selected===id?brass:paper):highlight?copper:pigments[finish]
        if(!slice&&accent==='part'&&selected===id&&finish==='brass')pigment=brass
        let v=.24+.53*lit+.32*Math.max(0,l)+.05*nz+.105*(.55-col/width)+.115*(.36-row/height)
        if(wall)v=.72*v-.08
        if(l>.01&&!slice){
          obstructed(a,b,c,shade)
          if(shade.depth>1e-6)v=.7*v-.04
        }
        if(slice)v=.84+.14*col/width
        // Satin highlights follow surface normals, including inside curved bores.
        const spec=Math.max(0,.83*face-.33*side+.44*high)
        const s2=spec*spec,s4=s2*s2,s8=s4*s4
        const glint=slice?0:(s8*s8*(finish==='enamel'?22:54)+rim*45+Math.max(0,.33-face)*84)
        const grain=((Math.imul(p^Math.imul(col,379),0x27d4eb2d)>>>22)-512)*.006
        v=Math.min(1,Math.max(.02,v))
        let wash=0
        if(slice){
          // World-space 45° hatching is applied only to the visible y = cut surface.
          const cycle=(a-c)/4.6,phase=Math.abs(cycle-Math.round(cycle))
          wash=Math.min(.64,Math.max(0,(.135-phase)*6))*Math.min(1,face*3)
        }
        const add=glint+grain
        pixels[k]=(pigment[0]+(pigment[3]-pigment[0])*v+add)*(1-wash)
        pixels[k+1]=(pigment[1]+(pigment[4]-pigment[1])*v+add)*(1-.84*wash)
        pixels[k+2]=(pigment[2]+(pigment[5]-pigment[2])*v+add)*(1-.56*wash)
        pixels[k+3]=255
        normals[k]=nx*120;normals[k+1]=ny*120;normals[k+2]=nz*120;normals[k+3]=face*120
      }
      if(cut&&Math.abs(eye[1])>1e-8){
        // The movable plane is an open frame. Reject edges behind the remaining part.
        const d=(cut.y-y)/eye[1]
        if(d>=h.depth-1e-7){
          const a=x+d*eye[0],c=z+d*eye[2]
          const gap=Math.min(a-cut.x0,cut.x1-a,c-cut.z0,cut.z1-c)
          if(gap>=-.48&&gap<3.5){
            // Blend the translucent frame over the hit, never punch out the rear wall.
            const blend=h.id<0 ? 1 : gap<=.48 ? .82 : .13
            pixels[k]=pixels[k]!*(1-blend)+32*blend
            pixels[k+1]=pixels[k+1]!*(1-blend)+(dark?220:144)*blend
            pixels[k+2]=pixels[k+2]!*(1-blend)+(dark?210:149)*blend
            if(h.id<0)pixels[k+3]=gap<=.48?255:42
          }
        }
      }
    }
  }
  edges(pixels,buffers,width,height,step,Math.max(1,Math.round(.81/dx)),moving,dark)
}

function edges(color:Uint8ClampedArray,b:Raster,w:number,h:number,step:number,r:number,fast:boolean,dark:boolean){
  const {depth:z,normals:n}=b
  const near=[-r,r,-r*w,r*w],far=near.map(d=>4*d)
  for(let j=r;j<h-r;j++)for(let i=r;i<w-r;i++){
    const p=i+j*w,d=z[p]!,k=p*4
    if(d===-Infinity)continue
    let opacity=0,silhouette=false
    for(let a=0;a<4;a++){
      const q=p+near[a]!,m=q*4,t=z[q]!
      if(t===-Infinity){silhouette=true;opacity=.94;break}
      const cos=n[k]!*n[m]!+n[k+1]!*n[m+1]!+n[k+2]!*n[m+2]!
      const gap=(d-t)*Math.min(n[k+3]!,n[m+3]!)
      if(gap>step*r*255){opacity=.9;break}
      if(cos<11600)opacity=.75
    }
    if(!opacity&&!fast){
      for(let a=0;a<4;a++){
        const delta=z[p+far[a]!]!-d
        if(delta>step*r*7&&delta<32)opacity+=.073
      }
    }
    if(!opacity)continue
    const pale=silhouette&&dark
    color[k]=color[k]!*(1-opacity)+(pale?154:13)*opacity
    color[k+1]=color[k+1]!*(1-opacity)+(pale?190:42)*opacity
    color[k+2]=color[k+2]!*(1-opacity)+(pale?244:89)*opacity
  }
}
