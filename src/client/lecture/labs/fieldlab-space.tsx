import {useEffect,useLayoutEffect,useRef} from 'react'
import {Arrow,blue,Drag,faint,ink,muted,paper,spot,teal,warm} from './paper.js'
import {ochre,print,Txt} from './p18-ink.js'
import {Tap} from './step-paper.js'

export type V3=[number,number,number]
export const add=(a:V3,b:V3,s=1):V3=>[a[0]+s*b[0],a[1]+s*b[1],a[2]+s*b[2]]
const norm=(v:V3)=>Math.hypot(v[0],v[1],v[2])
const cross=(a:V3,b:V3):V3=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const normalized=(v:V3):V3=>{const l=norm(v)||1;return [v[0]/l,v[1]/l,v[2]/l]}

export function camera(yaw:number,tilt:number){
  const rad=Math.PI/180,s=Math.sin(yaw*rad),c=Math.cos(yaw*rad),u=Math.sin(tilt*rad),v=Math.cos(tilt*rad)
  // 在世界坐标系里取向右、向下、朝向观察者的三个正交基。深度越大越近。
  const rotate=([x,y,z]:V3):V3=>[c*x+s*y,(s*x-c*y)*u-v*z,(s*x-c*y)*v+u*z]
  return {s,c,u,v,rotate}
}
export function frame3(yaw:number,tilt:number,unit:number,center:V3,aim:V3=[0,0,0]){
  const base=camera(yaw,tilt)
  const project=(q:V3)=>add(center,base.rotate(add(q,aim,-1)),unit)
  return {...base,unit,project}
}
export type Frame3=ReturnType<typeof frame3>

const inks={blue,red:warm,green:teal,gold:ochre,print,ink,muted,faint,paper}
type Dye=keyof typeof inks
type Color=[number,number,number]
type Palette=Record<Dye,Color>
type Buffer3={image:ImageData;z:Float32Array}
const detail=2
const useCanvasLayout=typeof document==='undefined'?useEffect:useLayoutEffect

/** 正交相机。屏幕坐标中保留第三维，连线是有半径的实体，箭头是锥面，逐像素判深度。 */
export class SpaceInk{
  constructor(private frame:Frame3,private buffer:Buffer3,private palette:Palette){}
  private view(q:V3){
    const p=this.frame.project(q)
    return [detail*p[0],detail*p[1],detail*p[2]] as V3
  }
  private pixel(i:number,z:number,col:Color,light:number){
    if(z<=this.buffer.z[i]!)return
    this.buffer.z[i]=z
    const a=this.buffer.image.data,k=4*i,shine=Math.max(0,light-.91)*210
    a[k]=col[0]*light+shine;a[k+1]=col[1]*light+shine;a[k+2]=col[2]*light+shine;a[k+3]=255
  }

  // 对线段上滑动的球，求当前观察射线与包络面相交的最近点。退化线段直接成为球。
  tube(a:V3,b:V3,dye:Dye,r:number){
    const [x,y,z]=this.view(a),[X,Y,Z]=this.view(b),R=r*detail,col=this.palette[dye]
    const dx=X-x,dy=Y-y,dz=Z-z,len=Math.hypot(dx,dy),L=Math.hypot(len,dz)
    const cosa=len?dx/len:1,sina=len?dy/len:0,slope=L?dz/L:0
    const {width:w,height:h}=this.buffer.image
    const lo=Math.max(0,Math.floor(Math.min(x,X)-R)),hi=Math.min(w-1,Math.ceil(Math.max(x,X)+R))
    const top=Math.max(0,Math.floor(Math.min(y,Y)-R)),bot=Math.min(h-1,Math.ceil(Math.max(y,Y)+R))
    for(let row=top;row<=bot;row++){
      const v=row+.5-y
      const start=sina?Math.max(lo,Math.floor(x+v*cosa/sina-R/Math.abs(sina))):lo
      const end=sina?Math.min(hi,Math.ceil(x+v*cosa/sina+R/Math.abs(sina))):hi
      for(let j=start;j<=end;j++){
        const u=j+.5-x,n=v*cosa-u*sina,remainder=R*R-n*n
        if(remainder<0)continue
        const t=len?Math.max(0,Math.min(1,(u*cosa+v*sina+slope*Math.sqrt(remainder))/len)):(dz>0?1:0)
        const nx=u-t*dx,ny=v-t*dy,left=R*R-nx*nx-ny*ny
        if(left<0)continue
        const nz=Math.sqrt(left),light=.85+.22*(.79*nz-.38*nx-.48*ny)/R
        this.pixel(row*w+j,z+dz*t+nz,col,light)
      }
    }
  }
  ball(a:V3,dye:Dye,r:number){this.tube(a,a,dye,r)}
  dash(a:V3,b:V3,dye:Dye,r=.72,gap=8){
    const n=Math.max(1,Math.ceil(norm(add(b,a,-1))*this.frame.unit/gap)),v=add(b,a,-1)
    for(let i=0;i<n;i++)this.tube(add(a,v,i/n),add(a,v,(i+.46)/n),dye,r)
  }

  private face(a:V3,b:V3,c:V3,color:Dye){
    const [x,y,z]=a,[dx,dy,dz]=add(b,a,-1),[u,v,h]=add(c,a,-1)
    const d=dx*v-u*dy
    if(Math.abs(d)<1e-10)return
    const normal=normalized(cross([dx,dy,dz],[u,v,h]))
    const light=.86+.2*Math.sign(d)*(.79*normal[2]-.38*normal[0]-.48*normal[1])
    const {width:w,height:H}=this.buffer.image,col=this.palette[color]
    const left=Math.max(0,Math.floor(Math.min(x,b[0],c[0]))),right=Math.min(w-1,Math.ceil(Math.max(x,b[0],c[0])))
    const top=Math.max(0,Math.floor(Math.min(y,b[1],c[1]))),bottom=Math.min(H-1,Math.ceil(Math.max(y,b[1],c[1])))
    for(let i=top;i<=bottom;i++)for(let j=left;j<=right;j++){
      const X=j+.5-x,Y=i+.5-y,s=(X*v-Y*u)/d,t=(Y*dx-X*dy)/d
      if(s>=-1e-7&&t>=-1e-7&&s+t<=1.0000001)this.pixel(i*w+j,z+s*dz+t*h,col,light)
    }
  }
  arrow(a:V3,b:V3,dye:Dye,r=1.6,head=9){
    const delta=add(b,a,-1),length=norm(delta)
    if(length*this.frame.unit<.3)return
    const H=Math.min(length*.62,head/this.frame.unit),axis=normalized(delta),base=add(b,axis,-H)
    const side=normalized(cross(axis,Math.abs(axis[2])<.8?[0,0,1]:[1,0,0])),up=cross(axis,side)
    const point=(i:number)=>{const t=i*Math.PI/8;return this.view(add(add(base,side,.5*H*Math.cos(t)),up,.5*H*Math.sin(t)))}
    this.tube(a,base,dye,Math.min(r,H*this.frame.unit*.24))
    const end=this.view(b),center=this.view(base)
    let last=point(0)
    for(let i=1;i<=16;i++){
      const next=point(i)
      this.face(last,next,end,dye);this.face(next,last,center,dye);last=next
    }
  }
}

function paletteFor(node:SVGGElement):Palette{
  // 由当前课堂主题解析颜色。支持 CSS 变量、color-mix 和深色模式。
  const colors=Object.keys(inks) as Dye[],swatches=document.createElement('canvas')
  swatches.width=colors.length;swatches.height=1
  const ctx=swatches.getContext('2d',{willReadFrequently:true})!
  for(let i=0;i<colors.length;i++){
    ctx.fillStyle=getComputedStyle(node.children[i]!).fill
    ctx.fillRect(i,0,1,1)
  }
  const data=ctx.getImageData(0,0,colors.length,1).data
  const entries=colors.map((dye,i)=>[dye,[data[i*4]!,data[i*4+1]!,data[i*4+2]!]])
  return Object.fromEntries(entries) as Palette
}

export function FieldSpace({width,height,lens,draw,label}:{
  width:number;height:number;lens:Frame3;draw:(g:SpaceInk)=>void;label:string
}){
  const pixels=useRef<Buffer3|null>(null),canvas=useRef<HTMLCanvasElement>(null)
  const swatches=useRef<SVGGElement>(null),palette=useRef<Palette|null>(null)
  const paint=useRef<(()=>void)|null>(null)
  useCanvasLayout(()=>{
    const watch=new MutationObserver(()=>{
      palette.current=null
      paint.current?.()
    })
    if(document.body)watch.observe(document.body,{attributes:true,attributeFilter:['data-ds-dark-theme','class','style']})
    return ()=>watch.disconnect()
  },[])
  useCanvasLayout(()=>{
    const node=canvas.current,colors=swatches.current,ctx=node?.getContext('2d')
    if(!node||!ctx||!colors)return
    const w=node.width,h=node.height
    if(!pixels.current||pixels.current.image.width!==w||pixels.current.image.height!==h){
      pixels.current={image:ctx.createImageData(w,h),z:new Float32Array(w*h)}
    }
    const buffer=pixels.current
    paint.current=()=>{
      buffer.z.fill(-Infinity);buffer.image.data.fill(0)
      palette.current??=paletteFor(colors)
      draw(new SpaceInk(lens,buffer,palette.current))
      ctx.putImageData(buffer.image,0,0)
    }
    paint.current()
    return ()=>{paint.current=null}
  },[lens,draw])
  return <g {...spot('field-space',label)}>
    <g ref={swatches} aria-hidden="true">{Object.entries(inks).map(([name,fill])=><g key={name} fill={fill}/>)}</g>
    <foreignObject x={0} y={0} width={width} height={height} pointerEvents="none">
      <canvas data-space3="" ref={canvas} width={width*detail} height={height*detail}
        role="img" aria-label={label} style={{display:'block',width:'100%',height:'100%'}}/>
    </foreignObject>
  </g>
}

export function Orbit({width,height,yaw,tilt,zh}:{
  width:number;height:number;yaw:number;tilt:number;zh:boolean
}){
  const x=width/2,y=height/2
  return <Drag cx={x} cy={y} r={Math.min(x,y)} control="yaw" fixed
    value={u=>yaw+1.45*(u-x)} vertical={{control:'tilt',value:(_,v)=>tilt+(y-v)}}
    label={zh?'左右转方位，上下调仰角':'Drag sideways to turn and vertically to tilt'}/>
}

// 在给定的投影下，为器材、探针和带固定像素余量的矢量保留空间。视野与播放进度无关。
// 后两项为屏幕上的有向偏移量。例如指向上方的箭头只在上侧占用空间。
export type Extent3=[number,number,number,number?,number?]
export function fit3(yaw:number,tilt:number,width:number,height:number,bounds:Extent3[]){
  let unit=Infinity
  for(const a of bounds)for(const b of bounds){
    if(a[0]>b[0])unit=Math.min(unit,(width-a[2]-b[2]-(a[3]??0)+(b[3]??0))/(a[0]-b[0]))
    if(a[1]>b[1])unit=Math.min(unit,(height-a[2]-b[2]-(a[4]??0)+(b[4]??0))/(a[1]-b[1]))
  }
  const mid=(axis:0|1,len:number)=>{
    const position=(b:Extent3)=>unit*b[axis]+(b[axis===0?3:4]??0)
    const min=Math.min(...bounds.map(b=>position(b)-b[2]))
    const max=Math.max(...bounds.map(b=>position(b)+b[2]))
    return (len-min-max)/2
  }
  return frame3(yaw,tilt,unit,[mid(0,width),mid(1,height),0])
}

export function Axes3({lens,x,y,zh,yaw,tilt}:{
  lens:Frame3;x:number;y:number;zh:boolean;yaw:number;tilt:number
}){
  const axes=([[1,0,0],[0,1,0],[0,0,1]] as V3[]).map((v,i)=>{
    const [u,w]=lens.rotate(v)
    return {label:'xyz'[i]!,x:u,y:w,length:Math.hypot(u,w)}
  }).filter(q=>q.length>.37).sort((a,b)=>b.length-a.length)
  const shown:V3[]=[]
  const name=zh?'点坐标轴恢复视角':'Tap the axes to restore the view'
  return <g transform={`translate(${x} ${y})`} {...spot('frame',name)}>
    {axes.map(a=>{
      const u=a.x/a.length*27,v=a.y/a.length*27
      if(shown.some(b=>Math.hypot(u-b[0],v-b[1])<13))return null
      shown.push([u,v,0])
      const col=a.label==='z'?teal:print
      return <g key={a.label}>
        <Arrow x1={0} y1={0} x2={20*a.x} y2={20*a.y} color={col} width={1.7}/>
        <Txt x={u} y={v+4} w={14} text={a.label} c={col} size={14} bold/>
      </g>
    })}
    <Tap x={0} y={0} w={57} h={57} control="yaw" value={yaw} second={{key:'tilt',value:tilt}} at="keep" label={name}/>
  </g>
}
