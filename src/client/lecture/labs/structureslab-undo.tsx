import {undoCode,undoFilm} from '../../../model/lecture/labs/structureslab-undo.js'
import {blue,ink,muted,seq,spot,teal,warm,type SceneProps} from './paper.js'
import {Keycap,Pointer,line,navy,tint} from './c01-ink.js'
import {Pick,Txt,ochre} from './p18-ink.js'
import {Tap} from './step-paper.js'
import {Sheet,useTraceTime} from './structureslab-sheet.js'

export function Undo(scene:SceneProps){
  const {p,t,zh}=scene,frame=undoFilm.at(p,useTraceTime(t)),a=frame.now
  const joined=a.parent[2]===0,all=a.parent[4]===0
  const X=(i:number)=>i===0?(all?125:joined?84:44):i===1?44:i<4?125:206
  const Y=(i:number)=>i===0||i%2===0&&a.parent[i]===i?61:i%2&&a.parent[i-1]!==i-1?161:111
  const seen=a.paths.flat(),merged=a.op==='link'?a.stack.at(-1):null
  const level=(k:number)=>170-41*k
  const moments=undoFilm.clock.marks(p)
  return <Sheet scene={scene} program={undoCode} frame={frame} answer={a.stack.length}>
    {[[1,3],[3,p.target!]].map(([u,v],j)=>{
      const x=64+j*116,on=a.round===j+1
      return <g key={j}>
        <Txt x={x} y={22} w={108} text={`union(${u}, ${v})`} size={18} c={on?blue:navy} bold={on}/>
        <path d={`M${x-45} 29h90`} stroke={on?blue:line} strokeWidth={on?2.6:1.4} strokeDasharray={on?undefined:'2 4'}/>
        <Tap x={x} y={17} w={106} h={34} control="time" value={moments.find(m=>m.key===(j?'second':'first'))!.t}
          label={j?zh?'跳到第二次尝试':'Jump to attempt 2':zh?'跳到第一次合并':'Jump to union 1'}/>
      </g>
    })}
    <Pointer x={112} y={16} u={131} v={16} width={1.6} tone={muted} head={6}/>
    {seq(6).map(i=>{
      const j=a.parent[i]!
      if(i===j)return null
      const x=X(i),y=Y(i),u=X(j),v=Y(j),d=Math.hypot(x-u,y-v)
      const on=a.paths.some(path=>path.includes(i)&&path.includes(j))||merged?.child===i
      return <g key={i} {...spot('parent-'+i,`${i} → ${j}`,'line')}>
        <Pointer x={x} y={y} u={u+20*(x-u)/d} v={v+20*(y-v)/d} tone={on?blue:navy} width={on?3.4:2.1} head={8}/>
      </g>
    })}
    {seq(6).map(i=>{
      const x=X(i),y=Y(i),root=a.parent[i]===i,on=seen.includes(i)
      const name=zh?`节点 ${i}，父节点 ${a.parent[i]}`:`Node ${i}, parent ${a.parent[i]}`
      return <g key={i}>
        <Keycap x={x} y={y} w={34} h={34} value={i} round={!root} tone={root?navy:blue} word={name} id={'uf-'+i}
          kind={a.removed?.child===i||merged?.child===i?'gold':on?'solid':root?'tint':'plain'}/>
        {i===p.target&&<circle cx={x} cy={y} r={23.5} stroke={ochre} fill="none" strokeDasharray="3 4" strokeWidth={2.1}/>}
        <Tap x={x} y={y} w={47} h={45} label={zh?`第二次把 3 连到 ${i}`:`Link 3 to ${i} on attempt 2`}
          control="target" value={i} at="start"/>
      </g>
    })}
    <Txt x={51} y={167} w={88} text={'size[0] = '+a.sizes[0]} c={navy} size={16} bold id="root-size"
      word={(zh?'根 0 的大小 ':'Size of root 0  ')+a.sizes[0]}/>
    <Txt x={320} y={22} w={145} text={(zh?'记录栈  ':'Stack  ')+`|S| = ${a.stack.length}`} size={17} c={navy} bold id="stack-height"/>
    <Txt x={294} y={51} w={73} text={zh?'子 → 父':'b → a'} size={16} c={muted}/>
    <Txt x={357} y={51} w={67} text={zh?'原大小':'Old size'} size={16} c={muted}/>
    <g {...spot('history',zh?'成功合并的记录，后进先出':'Log of successful unions, last in first out')}>
      <path d="M254 66V170H384V66" fill="none" stroke={navy} strokeWidth={2.1}/>
      {a.stack.map(({child,root,size},j)=>{
        const on=j===a.stack.length-1,y=level(j)-20
        return <g key={child} {...spot('entry-'+j,`${child} → ${root}  ·  ${zh?'原大小':'Old size'} ${size}`)}>
          <rect x={259} y={y-16} width={120} height={32} rx={5} stroke={on?blue:line}
            fill={tint(on?blue:navy,on?11:4)} strokeWidth={on?2:1.3}/>
          <Pointer x={285} y={y} u={304} v={y} tone={on?blue:navy} width={1.8} head={6}/>
          <path d={`M334 ${y-11}v22`} stroke={line} strokeWidth={1.4}/>
          {[child,root,size].map((n,i)=><Txt key={i} x={[274,316,355][i]!} y={y+6} w={24} text={String(n)} size={19} bold={on} c={on?blue:navy}/>)}
        </g>
      })}
      {a.removed&&<g>
        <rect x={259} y={level(a.stack.length)-36} width={120} height={32} rx={5} stroke={warm} fill="none" strokeWidth={1.6} strokeDasharray="4 5"/>
        <Txt x={318} y={level(a.stack.length)-16} w={106} text={(zh?'撤销 ':'Undo ')+`${a.removed.child}→${a.removed.root}`} c={warm} bold/>
      </g>}
      {!a.stack.length&&!a.removed&&<Txt x={319} y={132} w={110} text={zh?'空栈':'Empty'} size={17} c={muted}/>}
      {a.saved!==null&&<path d={`M248 ${level(a.saved)}h142`} stroke={teal} strokeDasharray="6 4" strokeWidth={2.8}/>}
    </g>
    <path d="M9 190H390" stroke={line}/>
    <Txt x={48} y={216} w={82} text={zh?'拍快照':'Save'} c={ink} size={17}/>
    {[0,1].map(i=><Pick key={i} x={143+i*109} y={216} w={111} control="keep" active={p.keep===i} value={i}
      text={i?zh?'第一次后':'After first':zh?'第一次前':'Before first'} c={teal} at="end"/>)}
    <Txt x={354} y={216} w={73} text={'k = '+(a.saved??'…')} c={a.saved===null?muted:teal} bold size={18}/>
  </Sheet>
}
