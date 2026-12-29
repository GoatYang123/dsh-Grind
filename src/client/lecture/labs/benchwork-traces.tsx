import {Drag,Guide,Tag,muted,seq} from './paper.js'
import {Wire,navy,sky,type Plot} from './devices-paper.js'
import {num} from './benchwork-paper.js'

// 把离散转折插入采样序列，峰、钳位点和开关瞬间不依赖屏幕像素。
export const tracePoints=(samples:number,end:number,critical:number[])=>
  [...new Set([...seq(samples+1).map(i=>end*i/samples),...critical])].sort((a,b)=>a-b)

export function ScopeGrid({axis,ticks,high,labels}:{axis:Plot;ticks:number[];high:number;labels?:string[]}){
  const {l,r,u,b,X}=axis
  return <g>
    <rect x={l} y={u} width={r-l} height={b-u} fill={sky} opacity={.47} rx={3}/>
    <g opacity={.44}>
      {[0,.25,.5,.75].map(k=><Guide key={k} x={l} y={u+(b-u)*k} u={r} v={u+(b-u)*k} width={.9} dash={!!k}/>)}
      {ticks.map(k=><Guide key={k} x={X(k)} u={X(k)} y={u} v={b} dash={k!==0} width={1.1}/>)}
    </g>
    <Guide x={l} u={r} y={b} v={b} dash={false} width={1.5}/>
    <Tag x={l-11} y={u+5} size={16} color={muted} anchor="end">{num(high,2)}</Tag>
    <Tag x={l-11} y={b+4} size={16} color={muted} anchor="end">0</Tag>
    {labels?.map((s,j)=><Tag key={j} x={X(ticks[j]!)} y={b+23} size={16} color={muted}>{s}</Tag>)}
  </g>
}

export function TimeCursor({axis,x,y,bottom,duration,trying}:{axis:Plot;x:number;y:number;bottom:number;duration:number;trying:boolean}){
  return <g>
    <Guide x={x} u={x} y={axis.u-6} v={bottom+4} color={navy} width={1.7} dash={false}/>
    {trying&&<>
      <Wire d={`M${x-10} ${y-4}l-5 4 5 4m20 -8l5 4 -5 4`} width={2.4}/>
      <Drag cx={x} cy={y} r={21} control="time" at="keep" fixed value={px=>duration*(px-axis.l)/(axis.r-axis.l)}/>
    </>}
  </g>
}
