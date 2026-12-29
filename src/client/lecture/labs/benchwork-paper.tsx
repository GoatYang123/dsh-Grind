import {fmt} from '../../../model/lecture/labs/lab-kit.js'
import {Drag,Guide,Pin,PlaceOnAxis,Tag,blue,muted,paper,spot,teal,useMark,waitingForMark,warm} from './paper.js'
import {Resistor,Wire,navy,sky} from './devices-paper.js'
import {Label} from './step-paper.js'

export const num=(v:number,d=3)=>fmt(v,d).replace('-','−')

// 用同一变换画题尺、虚线猜测和最终实测。标记位置不随揭晓时的布局改变。
export function Scale({x,y,w,min,max,ticks,value,word,ready=true}:{
  x:number;y:number;w:number;min:number;max:number;ticks:number[];value:number;word:string;ready?:boolean
}){
  const m=useMark(),dx=w/(max-min),X=(n:number)=>x+(n-min)*dx
  const show=!waitingForMark(m)&&ready
  return <g>
    <Guide x={x} y={y} u={x+w} v={y} width={1.75} dash={false} color={muted}/>
    {ticks.map(v=><g key={v}>
      <Guide x={X(v)} u={X(v)} y={y-5} v={y+6} dash={false} color={navy} width={1.6}/>
      <Tag x={X(v)} y={y+24} size={16} color={muted}>{num(v)}</Tag>
    </g>)}
    {show&&<Pin id="operating" x={X(value)} y={y} r={7.2} color={teal} word={word}/>}
    {m?.value!==undefined&&<circle data-mark="" cx={X(m.value)} cy={y} r={10} stroke={warm} fill="none"
      strokeDasharray="5 4" strokeWidth={2.6} {...spot('guess',m.describe(m.value))}/>}
    {m?.phase==='done'&&<circle data-answer="" cx={X(value)} cy={y} r={6.4} fill={teal}/>}
    <PlaceOnAxis x={x-11} y={y-15} width={w+22} height={42} zero={X(0)} unit={dx}/>
  </g>
}

export function Supply({x,y,id,value,min=0,max=12,trying,alt=false}:{
  x:number;y:number;id:string;value:number;min?:number;max?:number;trying:boolean;alt?:boolean
}){
  return <g {...spot(id,`${id} = ${num(value)} V`)}>
    <circle cx={x} cy={y} r={20} fill={paper} stroke={navy} strokeWidth={2.3}/>
    {alt?<Wire d={`M${x-14} ${y}q7 -21 14 0t14 0`} width={2.3} tone={blue}/>:
      <Wire d={`M${x-6} ${y-8}h12m-6 -6v12M${x-6} ${y+9}h12`} width={2} tone={navy}/>}
    {trying&&<>
      <Wire d={`M${x-5} ${y-23}l5 -5 5 5M${x-5} ${y+23}l5 5 5 -5`} tone={blue} width={2.1}/>
      <Drag cx={x} cy={y} r={23} fixed control={id} at="keep" value={(_,py)=>value+(y-py)*(max-min)/118}/>
    </>}
  </g>
}
export function Ohms({x,y,w,id,word,n,min=1,max=12,trying,tone=navy,dy=-23}:{
  x:number;y:number;w:number;id:string;word:string;n:number;min?:number;max?:number;trying:boolean;tone?:string;dy?:number
}){
  return <g>
    {tone!==navy&&<rect x={x-w/2-5} y={y-14} width={w+10} height={28} fill={tone} opacity={.2} rx={5}/>}
    <Resistor x={x} y={y} w={w} name={id} label={word} setting={n} min={min} max={max} hide={!trying}/>
    <Label x={x} y={y+dy} text={word} size={17} width={w+21} tone={tone} strong/>
  </g>
}
export function Fixed({x,y,w,word,tone=navy,dy=-16}:{x:number;y:number;w:number;word:string;tone?:string;dy?:number}){
  return <g>
    <rect x={x-w/2} y={y-7.5} width={w} height={15} fill={sky} stroke={tone} strokeWidth={2.2}/>
    <Label x={x} y={y+dy} width={w+23} text={word} size={16} tone={tone} strong/>
  </g>
}
