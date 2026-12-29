import {bounds,interval,span,indexOfLeaf,sumCode,sumFilm} from '../../../model/lecture/labs/structureslab-sums.js'
import {Drag,blue,muted,paper,seq,spot,teal,warm,type SceneProps} from './paper.js'
import {Keycap,Pointer,line,navy,tint} from './c01-ink.js'
import {Txt,ochre} from './p18-ink.js'
import {Tap} from './step-paper.js'
import {Sheet,useTraceTime} from './structureslab-sheet.js'

const dx=46
const tick=(i:number)=>200+(i-4.5)*dx
const X=(node:number)=>{const [l,r]=bounds(node);return tick((l+r)/2)}
const Y=(node:number)=>24+Math.floor(Math.log2(node))*42
const covers=(a:number,b:number)=>{
  const [l,r]=bounds(a),[i,j]=bounds(b)
  return l<=i&&j<=r
}

export function Sums(scene:SceneProps){
  const {p,t,zh}=scene,frame=sumFilm.at(p,useTraceTime(t)),a=frame.now
  const [l,r]=interval(p),leaf=indexOfLeaf(p.index!),node=a.node
  const sumOn=['begin','skip','split','take','finish'].includes(a.op)
  const piece=(j:number)=>a.used.some(k=>covers(k,j))
  const excluded=(j:number)=>a.skipped.some(k=>covers(k,j))
  const label=span(l,r),lo=tick(l)-17,hi=tick(r)+17
  return <Sheet scene={scene} program={sumCode} frame={frame} answer={a.sum}>
    <Txt x={84} y={27} w={92} text={`A[${p.index}] ← ${p.value}`} size={18} bold c={navy} id="assignment"/>
    {[-1,1].map(d=>{
      const x=84+62*d,v=p.value!+d,ok=v>=0&&v<=9
      return <g key={d}>
        <circle cx={x} cy={21} r={13} stroke={ok?navy:line} fill={paper} strokeWidth={1.7}/>
        <path d={`M${x-5} 21h10`+(d===1?`M${x} 16v10`:'')} stroke={ok?navy:line} strokeWidth={2}/>
        {ok&&<Tap x={x} y={21} w={38} h={38} label={zh?`改写为 ${v}`:`Set new value to ${v}`} value={v} control="value"/>}
      </g>
    })}
    <Txt x={278} y={27} w={88} text={'Q '+label} c={teal} bold size={17} id="query-range"/>
    <Txt x={360} y={27} w={70} text={'s = '+(sumOn?a.sum:'…')} c={sumOn?blue:muted} size={18} bold id="range-sum"/>
    {seq(14).map(i=>{
      const k=i+2,parent=k>>1,x=X(k),y=Y(k),u=X(parent),v=Y(parent)
      const up=a.op==='pull'&&node===parent,down=a.op==='split'&&node===parent
      const changed=a.op==='pull'&&covers(node,k)&&covers(k,leaf)||a.pending.includes(parent)&&covers(k,leaf)
      const color=up||changed?ochre:down?teal:excluded(k)||piece(parent)?line:navy
      const D=up||down?2.9:changed?2.4:1.55
      return <g key={k}>
        <path d={`M${u} ${v+13}L${x} ${y-14}`} stroke={color} fill="none" strokeWidth={D}/>
        {(up||down)&&<Pointer x={up?x:u} y={up?y-14:v+13} u={up?u:x} v={up?v+13:y-14} head={6} width={D} tone={color}/>}
      </g>
    })}
    {seq(15).map(i=>{
      const k=i+1,x=X(k),y=Y(k),on=node===k,chosen=a.used.includes(k),pending=a.pending.includes(k)
      const blocked=a.skipped.includes(k),[left,right]=bounds(k),leafNode=k>=8
      const info=`${span(left,right)} · ${a.tree[k]}`+(pending?(zh?' 待更新':' pending'):chosen?(zh?' 已取':' added'):'')
      return <g key={k} data-segment={k} data-taken={chosen?'':undefined} data-pending={pending?'':undefined} opacity={excluded(k)&&!on?.61:1}>
        <Keycap x={x} y={y} value={a.tree[k]!} word={info} id={'tree-'+k} size={19}
          w={leafNode?36:45} h={30} tone={blocked?warm:chosen?blue:teal}
          kind={pending?'ghost':chosen?'solid':on&&blocked?'tint':on?'gold':excluded(k)||leafNode?'plain':'tint'}/>
        {blocked&&<path d={`M${x-(leafNode?17:21)} ${y-7}l8 -8`} stroke={warm} strokeWidth={3.2}/>}
        {k===leaf&&<path d={`M${x-8} ${y-17}l8 6 8 -6`} fill={ochre} stroke={paper} strokeWidth={1}/>}
        {leafNode&&<Tap x={x} y={y} w={44} h={39} label={zh?`改第 ${left} 格`:`Update position ${left}`}
          value={left} control="index" at="end"/>}
      </g>
    })}
    {a.used.map(k=>{
      const [left,right]=bounds(k)
      return <path key={k} d={`M${tick(left)-18} 172v5H${tick(right)+18}v-5`} stroke={blue} strokeWidth={3} fill="none"
        {...spot('part-'+k,`${span(left,right)} · +${a.tree[k]}`,'line')}/>
    })}
    {node!==0&&!a.used.includes(node)&&a.op!=='build'&&a.op!=='begin'&&<path
      d={`M${tick(bounds(node)[0])-18} 172v5H${tick(bounds(node)[1])+18}v-5`}
      stroke={a.op==='skip'?warm:sumOn?teal:ochre} strokeDasharray="3 4" strokeWidth={2} fill="none"/>}
    {seq(8).map(k=><Txt key={k} x={tick(k+1)} y={196} w={35} text={String(k+1)} size={16}
      c={k+1===p.index?ochre:k+1>=l&&k+1<=r?teal:muted} bold={k+1===p.index}/>)}
    <path d={`M${tick(1)-17} 211H${tick(8)+17}`} stroke={line} strokeWidth={2}/>
    <path d={`M${lo} 211H${hi}`} stroke={teal} strokeWidth={4} {...spot('query',label,'line')}/>
    {['a','b'].map(key=>{
      const left=key==='a'?p.a!<=p.b!:p.a!>p.b!,x=left?lo:hi
      return <g key={key}>
        <circle cx={x} cy={211} r={11.5} fill={tint(teal,9)} stroke={teal} strokeWidth={2.3}/>
        <path d={`M${x-2} 207v8M${x+2} 207v8`} stroke={teal} strokeWidth={1.6}/>
        <Drag cx={x} cy={211} r={17} control={key} fixed at="end" label={(zh?'区间端点 ':'Endpoint ')+key.toUpperCase()}
          value={px=>Math.round((px+(left?17:-17)-tick(1))/dx)+1}/>
      </g>
    })}
  </Sheet>
}
