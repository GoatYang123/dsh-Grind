import {Drag,Guide,faint,muted,seq,spot,teal} from './paper.js'
import {Dot,Txt} from './p18-ink.js'
import {value} from './fieldlab-paper.js'

export type StripLine={name:string;color:string;values:number[];current:number;dash?:string;width?:number}

/** 保留已经走过的有符号曲线。最后一点由同一时刻的模型直接给出。 */
export function Strip({x,right,top,bottom,max,t,duration,labels,lines,waiting,label,zh}:{
  x:number;right:number;top:number;bottom:number;max:number;t:number;duration:number;labels:[string,string,string]
  lines:StripLine[];waiting:boolean;label:string;zh:boolean
}){
  const f=Math.min(1,t/duration),Y=(n:number)=>(bottom+top-(bottom-top)*n/max)/2
  const X=(n:number)=>x+n*(right-x),center=Y(0),short=right-x<160
  function path(l:StripLine){
    const last=l.values.length-1,n=Math.ceil(last*f)
    let d=''
    for(let j=0;j<n;j++)d+=(j?'L':'M')+X(j/last)+' '+Y(l.values[j]!)
    return d+(n?'L':'M')+X(f)+' '+Y(l.current)
  }
  return <g {...spot('progress-plot',label,'line')}>
    {[max,0,-max].map(k=><g key={k}>
      <Guide x={x} y={Y(k)} u={right} v={Y(k)} color={k?faint:muted} dash={!!k}/>
      <Txt x={x-7} y={Y(k)+5} w={short?36:51} align="end" text={value(k,3)} size={15} c={muted}/>
    </g>)}
    {seq(3).map(i=><g key={i}>
      <Guide x={X(i/2)} y={top} u={X(i/2)} v={bottom} color={faint} dash={false}/>
      <Txt x={X(i/2)} y={bottom+18} w={short?51:75} text={labels[i]!} size={14} c={muted}/>
    </g>)}
    {!waiting&&<>
      {lines.map(l=><path key={l.name} d={path(l)} fill="none" stroke={l.color} strokeWidth={l.width??2.6}
        strokeDasharray={l.dash} strokeLinecap="round" strokeLinejoin="round" {...spot('plot-'+l.name,l.name,'line')}/>)}
      <Guide x={X(f)} y={top-4} u={X(f)} v={bottom+3} color={muted} width={1.45}/>
      {lines.map((l,i)=><Dot x={X(f)} y={Y(l.current)} key={l.name} c={l.color} r={3.7+i*.35}/>)}
      <path d={`M${X(f)} ${top+6}l-5 -10h10Z`} fill={teal}/>
      <Drag cx={X(f)} cy={center} r={Math.min(30,(bottom-top)*.36)} control="time" value={u=>(u-x)*duration/(right-x)}
        label={zh?'沿图线拖动进度':'Drag through the curve'}/>
    </>}
  </g>
}
