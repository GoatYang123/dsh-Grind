import {useContext} from 'react'
import {batch,exposure} from '../../../model/lecture/labs/lightlab-series.js'
import {Hand} from '../physics/drag.js'
import {blue,ink,muted,paper,seq,spot,teal} from './paper.js'
import {Hatch,print,Txt,ochre} from './p18-ink.js'
import {Tap} from './step-paper.js'

const sky='var(--lab-sky)'
// 器材的局部原点是光轴与前表面的交点。转动或镜像时，文字留在外层。
export function Source({id,label}:{id:string;label:string}){
  return <g {...spot(id,label)} stroke={print} strokeWidth={1.4} strokeLinejoin="round">
    <Hatch id={id+'-groove'} c={print} step={4} tilt={28}/>
    <path d="M-45 0v13l5 3h19v5h-14l-2 3h28l-2-3h-6v-5h4L-6 9V-9l-7-7h-27l-5 3Z" fill={paper}/>
    <path d="M-45 0v13l5 3h27l7-7V0" fill={sky} stroke="none"/>
    <path d="M-45 9h34l-2 7h-27l-5-3Z" fill={`url(#${id}-groove)`} strokeWidth={.8}/>
    <rect x={-51} y={-9} width={6} height={18} rx={1.2} fill={sky}/>
    <path d="M-54 -5v10m6-11v12M-42-9h24" strokeWidth={1}/>
    {seq(5).map(i=><path key={i} d={`M${-39+4*i} -5v10`} strokeWidth={2.1} strokeLinecap="round"/>)}
    <path d="M-16 -13h8v26h-8z" fill={paper}/>
    <path d="M-13 -13v26M-10 -13v26" strokeWidth={.8}/>
    <path d="M-8 -10H-2Q2 0 -2 10h-6Z" fill={sky}/>
    <ellipse cx={-1.8} cy={0} rx={2.3} ry={9.5} fill={paper}/>
    <ellipse cx={-1.5} cy={0} rx={1.2} ry={5.5} fill={teal} stroke="none"/>
  </g>
}
export function Detector({id,label,on=false}:{id:string;label:string;on?:boolean}){
  return <g {...spot(id,label)} stroke={print} strokeWidth={1.5} strokeLinejoin="round">
    <path d="M13 9v12h-5l-2 3h25l-2-3h-9v-12Z" fill={paper}/>
    <rect x={6} y={-16} width={32} height={32} rx={4} fill={paper}/>
    <path d="M6 9h32q0 7-5 7H11q-5 0-5-7" fill={sky} strokeWidth={1}/>
    <path d="M0 -13l10 3v20L0 13Z" fill={sky}/>
    <ellipse rx={2.6} ry={13} fill={paper}/>
    <ellipse rx={1.5} ry={9.5} fill={on?ochre:print} stroke="none"/>
    <circle cx={22} cy={-2} r={8} fill={on?ochre:paper} fillOpacity={on?1:0}/>
    <path d="M22 -6v8m-4-4h8" stroke={on?paper:print} strokeWidth={1.8}/>
    <path d="M34-12v17M31-12v4M13-12v4" strokeWidth={1}/>
    <path d="M38-5h4V5h-4M38 0h9"/>
  </g>
}
export function Splitter({id,label}:{id:string;label:string}){
  return <g {...spot(id,label)} stroke={print} strokeLinejoin="round">
    <path d="M-15 -15h30v30h-30Z" fill={sky} fillOpacity={.4} strokeWidth={1.4}/>
    <path d="M-12 10V-12H10M12-11v23H-10" fill="none" stroke={paper} strokeWidth={1.8}/>
    <path d="M-16 -16L16 16" strokeWidth={4.5} stroke={paper}/>
    <path d="M-16 -16L16 16" strokeWidth={2.3}/>
  </g>
}
// 包络标记一次制备，既不编码实测光子数，也不暗示某条确定的光子轨迹。
export function Pulse({length,progress,c=teal}:{length:number;progress:number;c?:string}){
  const x=length*progress,r=Math.min(20,x,length-x)
  return <>
    <path d={`M0 0H${length}`} stroke={c} strokeWidth={1.6}/>
    {r>.2&&<g transform={`translate(${x} 0) scale(${r/20} 1)`}>
      <path d="M-20 0C-8 0-7-10 0-10S8 0 20 0C8 0 7 10 0 10S-8 0-20 0Z" fill={c} fillOpacity={.2}/>
      <path d="M-20 0q4 0 5 1.5t3-2.5t3 1t3-3t3 5t3-2t3-2t3 5t3-3t3 1t3-2.5t5 1.5"
        stroke={c} strokeWidth={1.9} fill="none"/>
    </g>}
  </>
}
// 只把时钟移到下一条记录，不在 React 里维护第二组测量结果。
export function NextShot({x,y,w=110,k,zh,after=0}:{x:number;y:number;w?:number;k:number;zh:boolean;after?:number}){
  const hand=useContext(Hand)
  const label=k===batch?(zh?'回到起点':'Rewind'):(zh?'再测一次':'One more')
  if(!hand)return <Txt x={x} y={y+5} w={w} text={zh?`已测 ${k} 次`:`${k} shot${k===1?'':'s'}`} size={16} c={muted}/>
  return <g>
    <rect x={x-w/2+2} y={y-16} width={w-4} height={32} rx={16} fill={blue} fillOpacity={.06} stroke={blue} strokeWidth={1.4}/>
    <path transform={`translate(${x-w/2+19} ${y})`} d={k===batch?'M5-6L-3 0L5 6ZM-6-6v12':'M-5 0H5M0 -5V5'}
      stroke={blue} strokeWidth={1.8} fill="none" strokeLinecap="round"/>
    <Txt x={x+8} y={y+5.6} w={w-36} text={label} size={16} bold c={blue}/>
    <Tap x={x} y={y} w={w} h={38} label={label} control="time" value={k===batch?0:after+exposure(k+1)} at="keep"/>
  </g>
}

export function RecordTape({values,width,slots=5,label}:{values:string[];width:number;slots?:number;label:string}){
  const dx=width/slots
  return <g {...spot('readings',label)}>
    <path d={`M0 -18h${width}l-3 6 3 6-3 6 3 6-3 6 3 6H0Z`} stroke={print} strokeWidth={1.2} fill={paper}/>
    {seq(slots).map(i=>{
      const x=i*dx,v=values[values.length-slots+i],last=i===slots-1&&v!==undefined
      return <g key={i}>
        {last&&<rect x={x+1} y={-16} width={dx-5} height={32} rx={3} fill={ochre} fillOpacity={.13}/>}
        {i>0&&<path d={`M${x} -18v36`} stroke={muted} strokeWidth={1} strokeDasharray="2 3"/>}
        <Txt x={x+dx/2-1.5} y={6} w={dx-6} text={v??'·'} size={17} c={last?ochre:v?ink:muted} bold={last}/>
      </g>
    })}
  </g>
}
