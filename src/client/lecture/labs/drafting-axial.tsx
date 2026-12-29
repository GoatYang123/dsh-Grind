import type {Component,assemblyAt} from '../../../model/lecture/labs/drafting-fit.js'
import {fmt,type Params} from '../../../model/lecture/labs/lab-kit.js'
import {blue,Drag,muted,paper,spot,teal,warm} from './paper.js'
import {ochre,print,Txt} from './p18-ink.js'
import {Tap} from './step-paper.js'
import {project,type Viewport} from './drafting-camera.js'
import {emptyHit,tracer} from './drafting-depth.js'

export type Stack=ReturnType<typeof assemblyAt>
type AxialProps={a:Stack;peer?:Stack|undefined;p:Params;zh:boolean;compact:boolean;wait:boolean;uid:string}

/** Only draw the visible intervals of the assembly axis. A sample on the
 * centerline is compared against the same object-space ray used for picking. */
export function ExplodeAxis({a,f}:{a:Stack;f:Viewport}){
  if(!a.open)return null
  const start=a.pin.from-4,end=a.plate.to+4
  const [x,y]=project(f,[start,0,0]),[r,b]=project(f,[end,0,0])
  const steps=Math.ceil(Math.hypot(r-x,b-y))
  if(steps<6)return null
  const cast=tracer(a.solid,f.eye),hit=emptyHit()
  let d='',visible=false
  for(let i=0;i<=steps;i++){
    const t=i/steps,px=x+(r-x)*t,py=y+(b-y)*t
    cast(start+t*(end-start),0,0,hit)
    const on=hit.depth<0&&px>0&&py>0&&px<f.w&&py<f.h
    if(on)d+=(visible?'L':'M')+px+' '+py
    visible=on
  }
  return <path d={d} stroke={muted} strokeWidth={1.3} strokeDasharray="7 3 1 3" fill="none" pointerEvents="none"/>
}

type Scale={X:(x:number)=>number;y:number;s:number}
function outline(c:Component,{X,y,s}:Scale,side:number){
  const edge=(sign:number)=>c.pieces.map(q=>`V${y-sign*s*q.halfV}H${X(q.to)}`).join('')
  const a=X(c.from),b=X(c.to),inner=c.pieces[0]!.hole?.r??0
  if(side)return `M${a} ${y-side*s*inner}`+edge(side)+`V${y-side*s*inner}Z`
  const lower=c.pieces.slice().reverse().map(q=>`V${y+s*q.halfV}H${X(q.from)}`).join('')
  return `M${a} ${y}`+edge(1)+`H${b}`+lower+'Z'
}

/** Longitudinal assembly section: the solid pin stays unhatched. Cut both sides
 * of each annulus separately, reversing hatch direction between neighbors. */
function Body({c,g,uid,label,active}:{c:Component;g:Scale;uid:string;label:string;active:boolean}){
  const {s,y,X}=g
  const path=c.id?outline(c,g,1)+outline(c,g,-1):outline(c,g,0)
  const tone=active?warm:[print,ochre,teal,print][c.id]!
  const id=uid+'-part-'+c.id
  return <g {...spot('draft-item-'+c.id,label)}>
    {c.id!==0&&<defs>
      <pattern id={id} patternUnits="userSpaceOnUse" width={7} height={7} patternTransform={c.id===2?'rotate(90)':undefined}>
        <path d="M-1 1L1 -1M0 7L7 0M6 8L8 6" stroke={tone} strokeWidth={1.15} opacity={.8}/>
      </pattern>
    </defs>}
    <path d={path} fill={paper}/>
    <path d={path} fill={tone} fillOpacity={active?.18:.08}/>
    <path d={path} data-piece={c.id} stroke={tone} fill={c.id?`url(#${id})`:'none'} strokeWidth={active?1.9:1.45}/>
    {!c.id&&c.pieces.slice(1).map((q,i)=>{
      const v=Math.min(q.halfV,c.pieces[i]!.halfV)*s
      return <path key={i} d={`M${X(q.from)} ${y-v}v${2*v}`} stroke={tone} strokeWidth={1.2}/>
    })}
  </g>
}

function Contacts({g,a,zh}:{g:Scale;a:Stack;zh:boolean}){
  const {X,y,s}=g
  return <g {...spot('draft-contact',zh?'轮的两侧间隙与轴肩止点':'End gaps and shoulder stop')}>
    {[-1,1].map(k=><g key={k}>
      <path d={`M${X(a.spacer.to)} ${y+k*11.5*s}h${a.left*s}M${X(a.wheel.to)} ${y+k*11.5*s}h${a.right*s}`}
        stroke={blue} strokeWidth={4.7*s} strokeLinecap="butt" opacity={.4}/>
      <path d={`M${X(a.shoulder)} ${y+k*6.75*s}H${X(0)}`}
        stroke={warm} strokeWidth={s*2.5} strokeLinecap="butt"/>
      {!a.short&&<path d={`M${X(0)} ${y+k*5.5*s}v${k*2.5*s}`} stroke={teal} strokeWidth={2.7}/>}
    </g>)}
  </g>
}

/** A short shoulder leaves the radial strip between pilot and bore mouth
 * unseated. Enlarge this actual subregion, including the 0.5 mm radial clearance. */
function ShoulderDetail({x,y,miss,zh}:{x:number;y:number;miss:number;zh:boolean}){
  const k=Math.min(8,101/(miss+5)),l=x-miss*k/2,r=x+miss*k/2
  return <g {...spot('draft-stand-off',zh?'座孔入口局部放大':'Plate entry detail')}>
    <path d={`M${l-2.5*k} ${y+2*k}v${-4*k}H${l}v${3*k}H${r+2.5*k}v${k}Z`}
      stroke={print} fill={print} fillOpacity={.16} strokeWidth={1.5}/>
    <path d={`M${r} ${y+.5*k}v${-4*k}h${2.5*k}v${4*k}Z`}
      stroke={print} fill={print} fillOpacity={.16} strokeWidth={1.5}/>
    <rect x={l} y={y-2*k} width={miss*k} height={k*2.5} fill={warm} fillOpacity={.38}/>
    <path d={`M${l} ${y-2*k}v${-2*k}M${r} ${y-3.5*k}v${-.5*k}M${l} ${y-3.8*k}H${r}`} stroke={warm} strokeWidth={1.65}/>
    <Txt x={x} y={y-4*k-4} text={fmt(miss)+' mm'} w={108} c={warm} size={15} bold/>
    <Txt x={x} y={y+2*k+18} text={zh?'轴肩放大':'Shoulder detail'} w={118} size={15} c={muted}/>
  </g>
}

export function Axial({a,peer,p,zh,compact,wait,uid}:AxialProps){
  const x=compact?5:327,w=compact?390:309,top=compact?(wait?176:201):20
  const y=compact?top+78:134
  const detail=compact&&!wait&&a.open===0&&a.short>0
  const shift=detail?120:0
  const start=Math.min(a.pin.from,peer?.pin.from??0)
  const width=a.plate.to-start,s=Math.min((w-20-shift)/width,(compact?94:163)/52)
  const X=(m:number)=>x+(w-shift)/2+s*(m-(start+a.plate.to)/2),g={X,s,y}
  const label=zh?['肩轴','定距环','槽轮','座板']:['Pin','Spacer','Wheel','Plate']
  const centers=[a.root-4.5,(a.spacer.from+a.spacer.to)/2,(a.wheel.from+a.wheel.to)/2,7]
  const rot=X(centers[2]!)
  return <g>
    {a.parts.map(c=><Body key={c.id} c={c} g={g} uid={uid} label={label[c.id]!} active={c.id===p.part}/>)}
    <path d={`M${X(a.pin.from)-7} ${y}H${X(a.plate.to)+7}`} stroke={muted} strokeWidth={1.15} strokeDasharray="12 3 2 3"/>
    {!a.open&&<Contacts g={g} a={a} zh={zh}/>}
    {a.parts.map(({id})=>{
      const section=w/4,cx=x+section*(id+.5),ball=cx-section*.31,on=p.part===id
      const bx=X(centers[id]!),by=y-s*[12,11.5,14,21][id]!
      const c=on?warm:print
      return <g key={id} {...spot('draft-item-'+id,(id+1)+' · '+label[id])}>
        <path d={`M${ball} ${top+10}L${bx} ${top+26}V${by}`} stroke={c} strokeOpacity={on?1:.65} strokeWidth={on?1.6:1.2} fill="none"/>
        <circle cx={bx} cy={by} r={2.3} fill={c} stroke={paper} strokeWidth={.85}/>
        <circle cx={ball} cy={top} r={10} fill={paper} stroke={c} strokeWidth={on?2.3:1.3}/>
        <Txt x={ball} y={top+5} w={15} text={String(id+1)} c={c} bold size={15}/>
        <Txt x={cx+12} y={top+5} w={section-29} text={label[id]!} c={c} bold={on} size={16}/>
        <Tap x={cx} y={top} w={section-2} h={31} control="part" at="keep" value={id} label={(id+1)+' · '+label[id]}/>
      </g>
    })}
    {detail&&<ShoulderDetail x={331} y={y+12} miss={a.short} zh={zh}/>}
    {!a.open&&a.play>0&&<g>
      <path d={`M${rot-10} ${y+13.5*s}h20m-4 -4l4 4-4 4m-12 -8l-4 4 4 4`} stroke={blue} strokeWidth={2} fill="none"/>
      <Drag cx={rot} cy={y+13.5*s} r={18} fixed control="push" at="end"
        label={zh?'左右推槽轮':'Slide the wheel along the pin'} value={u=>p.push!+(u-rot)*100/(s*a.play)}/>
    </g>}
  </g>
}
