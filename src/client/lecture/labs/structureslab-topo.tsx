import {arcs,vertices,topoCode,topoFilm,type Vertex} from '../../../model/lecture/labs/structureslab-topo.js'
import {blue,muted,paper,seq,spot,teal,warm,type SceneProps} from './paper.js'
import {Keycap,Pointer,line,navy,tint} from './c01-ink.js'
import {Txt,ochre} from './p18-ink.js'
import {Tap} from './step-paper.js'
import {Sheet,useTraceTime} from './structureslab-sheet.js'

const position:Record<Vertex,[number,number]>={
  A:[36,58],B:[36,127],C:[133,58],D:[205,127],E:[267,58],F:[365,58],
}
const rim=(dx:number,dy:number)=>Math.min(31/Math.abs(dx),20/Math.abs(dy))

export function Topo(scene:SceneProps){
  const {p,t,zh}=scene,frame=topoFilm.at(p,useTraceTime(t)),a=frame.now
  const finish=a.op==='finish',failed=finish&&a.cycle.length>0
  return <Sheet scene={scene} program={topoCode} frame={frame} answer={a.out.length}>
    <Txt x={75} y={22} w={137} text={zh?'节点  |  剩余入度':'Task  |  In-degree'} size={16} c={navy} bold/>
    {['bridge','back'].map((key,i)=>{
      const x=155+i*122,edge=i?'E → C':'C → D',active=!!p[key]
      return <g key={key}>
        <rect x={x} y={8} width={18} height={18} rx={3.5} stroke={active?blue:muted} strokeWidth={1.7} fill={active?tint(blue,10):paper}/>
        {active&&<path d={`M${x+4} 17l4 5 7 -10`} fill="none" stroke={blue} strokeWidth={2.3}/>}
        <Txt x={x+60} y={23} w={74} text={edge} c={active?blue:muted} size={18} bold={active}/>
        <Tap x={x+46} y={18} w={113} h={35} label={(active?zh?'去掉 ':'Remove ':zh?'接上 ':'Add ')+edge}
          value={active?0:1} control={key} at="end"/>
      </g>
    })}
    {arcs(p).map(([u,v])=>{
      const [x,y]=position[u],[r,s]=position[v],dx=r-x,dy=s-y,k=rim(dx,dy)
      const removed=a.removed.some(([i,j])=>u===i&&v===j)
      const current=a.edge?.[0]===u&&a.edge[1]===v,cycle=a.cycle.includes(u)&&a.cycle.includes(v)
      const color=current?removed?ochre:blue:cycle?warm:removed?line:navy
      return <g key={u+v} {...spot('arc-'+u+v,`${u} → ${v}`+(removed?(zh?' 已处理':' processed'):''),'line')}>
        <Pointer x={x+dx*k} y={y+dy*k} u={r-dx*k} v={s-dy*k} tone={color}
          width={current||cycle?3.4:removed?1.4:2.1} dash={removed} head={removed?6:8}/>
        {current&&removed&&<path d={`M${(x+r)/2-5} ${(y+s)/2-5}l10 10m-10 0l10 -10`} stroke={ochre} strokeWidth={2.7}/>}
      </g>
    })}
    {vertices.map(v=>{
      const [x,y]=position[v],seen=a.out.includes(v),ready=a.queue.includes(v)
      const focus=a.edge?.[1]===v,emitted=a.op==='emit'&&v===a.out.at(-1)
      const cycle=a.cycle.includes(v),blocked=a.blocked.includes(v)
      const tone=cycle?warm:blocked?ochre:focus||emitted?blue:ready?teal:seen?muted:navy
      const degree=a.indegree[v]
      const caption=zh?`${v} 剩余入度 ${degree}`:`${v}, remaining in-degree ${degree}`
      return <g key={v} {...spot('task-'+v,caption)} data-degree={degree} data-cycle={cycle?'':undefined}>
        <rect x={x-28} y={y-17} width={56} height={34} rx={9} stroke={tone} strokeWidth={focus||cycle||ready?2.5:1.7}
          fill={focus||cycle||ready?tint(tone,10):paper} strokeDasharray={blocked?'5 4':undefined}/>
        {cycle&&<rect x={x-24} y={y-13} width={48} height={26} rx={6} stroke={warm} strokeWidth={1.1} fill="none"/>}
        <path d={`M${x} ${y-10}v20`} stroke={line} strokeWidth={1.4}/>
        {[v,degree].map((n,i)=><text key={i} x={x+(i?13:-13)} y={y+6} className="dt2-lab-bare"
          fontWeight={focus||ready||cycle?710:570} fill={tone} textAnchor="middle" fontSize={18}>{n}</text>)}
        {v===(p.first?'B':'A')&&<path d={`M${x-12} ${y+22}h24`} stroke={blue} strokeWidth={2.8}/>}
        {(v==='A'||v==='B')&&<Tap x={x} y={y} w={69} h={44} label={zh?`先让 ${v} 入队`:`Enqueue ${v} first`}
          control="first" value={Number(v==='B')} at="end"/>}
      </g>
    })}
    {failed?<g>
      <Txt x={317} y={111} w={145} text={(zh?'环  ':'Cycle  ')+a.cycle.join('')} c={warm} size={17} bold id="cycle"/>
      <Txt x={317} y={137} w={145} text={(zh?'被挡住  ':'Blocked  ')+a.blocked.join('')} c={ochre} size={17} bold id="blocked"/>
    </g>:<>
      <Txt x={317} y={111} w={145} text={zh?'已输出':'Emitted'} c={muted} size={16}/>
      <Txt x={317} y={138} w={145} text={a.out.length+' / 6'} c={teal} size={21} bold id="output-length"/>
    </>}
    <path d="M8 155H392" stroke={line} strokeWidth={1.2}/>
    {[a.queue,a.out].map((list,i)=>{
      const y=174+i*37,word=i?zh?'输出':'Output':zh?'队列':'Queue',tone=i?navy:teal
      return <g key={i} {...spot(i?'order':'queue',word+' '+(list.join(' ')||'∅'))}>
        <Txt x={43} y={y+6} w={71} text={word} c={tone} size={17} bold/>
        {i===0&&!list.length&&<Txt x={106} y={y+6} w={44} text="∅" c={muted} size={19}/>}
        {seq(i?6:list.length).map(j=>{
          const x=106+51*j,n=list[j]
          const last=j===list.length-1&&((i===1&&a.op==='emit')||(!i&&a.op==='push'&&a.edge?.[1]===n))
          return <g key={j}>
            {n?<Keycap x={x} y={y} w={38} h={28} value={n} kind={last?'gold':!i&&!j?'solid':'tint'} tone={tone} size={18}/>:
              <path d={`M${x-16} ${y+9}h32`} stroke={line} strokeWidth={1.9}/>}
          </g>
        })}
      </g>
    })}
  </Sheet>
}
