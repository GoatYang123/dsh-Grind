import {bounds,type Point,type Solid} from '../../../model/lecture/labs/drafting-solid.js'
import {emptyHit,tracer} from './drafting-depth.js'

export interface Camera {right:Point;up:Point;eye:Point}
export interface Viewport extends Camera {scale:number;ox:number;oy:number;w:number;h:number}
const radians=Math.PI/180
const snap=(n:number)=>Math.abs(n)<1e-12?0:n
const dot=(a:Point,b:Point)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const cross=(a:Point,b:Point):Point=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=(v:Point):Point=>{const n=Math.hypot(...v);return [v[0]/n,v[1]/n,v[2]/n]}

export function look(yaw:number,elevation:number):Camera{
  const x=yaw*radians,z=elevation*radians
  const c=snap(Math.cos(x)),s=snap(Math.sin(x)),a=snap(Math.cos(z)),b=snap(Math.sin(z))
  const right:Point=[c,s,0],eye:Point=[s*a,-c*a,b]
  return {eye,right,up:cross(eye,right)}
}
export const front=look(0,0),top=look(0,90),left=look(-90,0)
const az=30,el=25
export const iso=look(az,el)
export const presets=[iso,front,top,left]

/** Rotate the object in screen coordinates about an arbitrary axis. Store the
 * inverse in the camera basis. Renormalize so a long series of drags never shears. */
export function rotate(c:Camera,angle:number,x:number,y:number,z=0):Camera{
  const length=Math.hypot(x,y,z)
  if(!length||!angle)return c
  x/=length;y/=length;z/=length
  const a=angle*radians,s=Math.sin(a),v=Math.cos(a),d=1-v
  const row=(r:number,u:number,e:number):Point=>[
    r*c.right[0]+u*c.up[0]+e*c.eye[0],
    r*c.right[1]+u*c.up[1]+e*c.eye[1],
    r*c.right[2]+u*c.up[2]+e*c.eye[2]]
  const right=unit(row(v+d*x*x,d*x*y-s*z,d*x*z+s*y))
  const eye=unit(cross(right,row(d*x*y+s*z,v+d*y*y,d*y*z-s*x)))
  return {right,eye,up:cross(eye,right)}
}

/** Traverse actual orientations, arriving exactly on each of the three projection axes. */
export function tour(t:number):Camera{
  const n=Math.max(0,Math.min(4,t)),i=Math.floor(n),u=n-i
  if(u===0)return presets[i]??iso
  const f=u*u*(3-2*u)
  if(i===0)return look(az*(1-f),el*(1-f))
  if(i===1)return look(0,90*f)
  if(i===2)return look(-90*f,90*(1-f))
  return look(-90+(90+az)*f,el*f)
}

export function fit(solid:Solid,c:Camera,w:number,h:number,zoom=1):Viewport{
  const [l,r]=bounds(solid.pieces,c.right),[b,t]=bounds(solid.pieces,c.up)
  const extra=solid.cut?10:0
  const scale=zoom*Math.min((w-10)/(r-l+extra),(h-10)/(t-b+extra))
  return {...c,scale,ox:w/2-(l+r)*scale/2,oy:h/2+(t+b)*scale/2,w,h}
}
export function project(f:Viewport,q:Point):[number,number]{
  return [f.ox+dot(q,f.right)*f.scale,f.oy-dot(q,f.up)*f.scale]
}
export function pointOnFilm(f:Viewport,x:number,y:number):Point{
  const a=(x-f.ox)/f.scale,b=(f.oy-y)/f.scale,r=f.right,u=f.up
  return [a*r[0]+b*u[0],a*r[1]+b*u[1],a*r[2]+b*u[2]]
}

/** A visible wall takes precedence. Only if the ray goes into empty space
 * may clicking the open mouth of a through-hole select the feature. */
export function hitAt(solid:Solid,f:Viewport,x:number,y:number){
  const o=pointOnFilm(f,x,y),h=emptyHit()
  tracer(solid,f.eye)(...o,h)
  if(h.id===-1)tracer(solid,f.eye,true)(...o,h)
  return h.id
}
