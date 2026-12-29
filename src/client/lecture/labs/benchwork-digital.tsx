import {Drag,Guide,Pin,Tag,blue,faint,muted,paper,spot} from './paper.js'
import {Wire,navy,sky} from './devices-paper.js'
import {num} from './benchwork-paper.js'

export type Level={
  name:string
  initial:number
  edges:number[]
  color:string
  hidden?:boolean
  shade?:[number,number]
}
export type Strip={
  rows:Level[]
  l:number;r:number;u:number;b:number;end:number;t:number
  ticks:number[]
  trying:boolean
  hide?:boolean
  links?:[number,number][]
}

// 每条线只列实际翻转时刻。读数、交接标线和阶跃都采用左闭右开区间。
export function Timing({rows,l,r,u,b,t,end,ticks,trying,hide,links}:Strip){
  const X=(v:number)=>l+v*(r-l)/end,h=(b-u)/rows.length
  const cursor=X(t),count=rows.length
  const y=(i:number,a:number)=>u+(i+(a?.22:.78))*h
  const value=(row:Level)=>row.initial^(row.edges.filter(v=>t>=v).length%2)
  const lastY=y(count-1,value(rows[count-1]!))
  return <g>
    <rect x={l} y={u} width={r-l} height={b-u} rx={4} fill={sky} opacity={.3}/>
    {ticks.map(v=><g key={v}>
      <Guide x={X(v)} u={X(v)} y={u} v={b} color={faint} dash={false} width={1.3}/>
      <Tag x={X(v)} y={b+18} size={15.5} color={muted}>{num(v,2)}</Tag>
    </g>)}
    {links?.map(([from,to],j)=><Guide key={j} x={X(from)} y={u+h*(count-1)-4} u={X(to)} v={u+h*(count-1)+6} color={muted} dash={false} width={1.5}/>)}
    {rows.map((row,i)=>{
      let a=row.initial
      const center=u+(i+.5)*h,v=row.hidden?'?':value(row),c=row.hidden?muted:row.color
      const d=`M${l} ${y(i,a)}`+row.edges.map(t=>{a=1-a;return `H${X(t)}V${y(i,a)}`}).join('')+`H${r}`
      const [start,finish]=row.shade??[0,0],word=row.name+' = '+v
      return <g key={row.name} {...spot('track'+i,word)}>
        {finish>start&&!row.hidden&&<rect x={X(start)} y={center-h*.47} width={X(finish)-X(start)} height={h*.94} fill={c} opacity={.14}/>}
        <Guide x={l} u={r} y={center+h/2} v={center+h/2} color={faint} width={1.2} dash={false}/>
        <Tag x={l-31} y={center+5} color={c} size={16} strong anchor="end">{row.name}</Tag>
        <Tag x={l-15} y={center+5} color={c} size={17} strong>{v}</Tag>
        {!row.hidden&&<Wire d={d} tone={c} width={i===count-1?3.1:2.35}/>}
      </g>
    })}
    {!hide&&<g>
      <Guide x={cursor} u={cursor} y={u-3} v={b+1} dash={false} color={navy} width={1.7}/>
      {rows.map((row,i)=><Pin key={row.name} id={'cursor'+i} x={cursor} y={y(i,value(row))} r={i===count-1?5.8:4.4}
        word={row.name+' = '+value(row)} color={row.color}/>)}
      {trying&&<>
        <path d={`M${cursor-8} ${lastY-4}l-5 4 5 4m16 -8l5 4 -5 4`} fill={paper} stroke={blue} strokeWidth={2.3} strokeLinejoin="round"/>
        <Drag control="time" cx={cursor} cy={lastY} r={21} fixed value={px=>end*(px-l)/(r-l)}/>
      </>}
    </g>}
  </g>
}
