import {alphabet,patternOf,prefixCode,prefixFilm,prefixSteps} from '../../../model/lecture/labs/structureslab-prefix.js'
import {blue,muted,seq,spot,teal,warm,type SceneProps} from './paper.js'
import {Keycap,line,navy,Pointer} from './c01-ink.js'
import {Txt,ochre} from './p18-ink.js'
import {Tap} from './step-paper.js'
import {Sheet,useTraceTime} from './structureslab-sheet.js'

const X=(k:number)=>81+55*k
export function Prefix(scene:SceneProps){
  const {p,t,zh}=scene,frame=prefixFilm.at(p,useTraceTime(t)),a=frame.now
  const P=patternOf(p),rows=prefixSteps(p)
  const {i,j,op,chain}=a
  // 在比较前，已匹配部分止于 i−1。刚延长或写表后止于 i，两个状态都按同一列对齐。
  const trial=op==='seed'||op==='test'||op==='fall'
  const count=j+Number(trial),first=i-count+1
  const x=X(i),same=P[i]===P[j]
  const mismatch=op==='test'&&!same
  return <Sheet scene={scene} program={prefixCode} frame={frame} answer={a.table.at(-1)!}>
    <Txt x={26} y={48} w={41} text="P" size={21} bold c={navy}/>
    <Txt x={28} y={102} w={51} text={zh?'前缀':'Prefix'} size={16} bold c={teal}/>
    <Txt x={26} y={155} w={41} text="π" size={23} bold c={blue}/>
    {j>0&&<path d={`M${X(0)-21} 24v-4H${X(j-1)+21}v4`} stroke={teal} strokeWidth={2.4} fill="none"
      {...spot('border',P.slice(0,j),'line')}/>}
    {[...P].map((letter,k)=>{
      const xx=X(k),next=(p['c'+k]!+1)%alphabet.length
      const written=a.table[k]!==undefined,lit=k===i,read=k===a.read
      const target=k===0?0:rows.findIndex(row=>row.op==='save'&&row.i===k)
      return <g key={k}>
        <Txt x={xx} y={15} w={38} size={15} text={String(k)} c={lit?blue:muted} bold={lit}/>
        <Keycap x={xx} y={43} w={43} h={32} value={letter} tone={teal}
          kind={lit?'gold':k>=first&&k<i?'tint':'plain'} id={'pattern-'+k} word={`P[${k}] = ${letter}`}/>
        <Tap x={xx} y={43} w={52} h={44} label={zh?`把下标 ${k} 的 ${letter} 换成 ${alphabet[next]}`:`Change P[${k}] from ${letter} to ${alphabet[next]}`}
          value={next} control={'c'+k} at="end"/>
        <Keycap x={xx} y={149} w={43} h={32} value={written?a.table[k]!:'·'} tone={read?navy:blue}
          kind={read?'gold':lit&&written?'solid':written?'tint':'ghost'} id={'pi-'+k}
          word={`π[${k}] = ${written?a.table[k]:'?'}`}/>
        {read&&<path d={`M${xx-6} 125h12l-6 6z`} fill={ochre}/>}
        <Tap x={xx} y={149} w={52} h={42} label={zh?`看 π[${k}] 写入时刻`:`Jump to write of π[${k}]`}
          control="time" value={target} at="keep"/>
      </g>
    })}
    {count?seq(count).map(k=>{
      const xx=X(first+k),pending=k===j,test=pending&&op==='test'
      const c=test&&mismatch?warm:teal
      return <g key={k}>
        {!pending&&<path d={`M${xx} 62v14`} stroke={teal} strokeWidth={2.7}/>}
        {test&&<path d={mismatch?`M${xx-5} 64l10 10m-10 0l10 -10`:`M${xx-6} 68l4 5 8 -9`} fill="none" stroke={c} strokeWidth={2.6}/>}
        <Keycap x={xx} y={96} w={43} h={32} value={P[k]!} tone={c} kind={pending?test?'tint':'ghost':'solid'}
          id={'aligned-'+k} word={`P[${k}] = ${P[k]}`}/>
      </g>
    }):<Txt x={212} y={102} w={266} text={op==='start'?zh?'从长度 0 开始':'Start at length 0':zh?'没有相同的首尾':'No nonempty border'} size={17} c={muted}/>}
    {trial&&<path d={`M${x-17} 117h34`} stroke={mismatch?warm:blue} strokeWidth={2.2}/>}
    <path d="M9 175H391" stroke={line} strokeWidth={1.1}/>
    <Txt x={52} y={207} w={82} text={`i = ${i}`} size={19} bold c={navy} id="current-i"/>
    <Txt x={130} y={207} w={72} text={`j = ${j}`} size={19} bold c={teal} id="candidate"/>
    {chain.length>1?<g {...spot('fallback-chain',chain.join(' → '))}>
      <Txt x={276} y={193} w={199} size={16} text={zh?'失配时的回跳':'Fallbacks'} c={muted}/>
      {chain.map((n,k)=>{
        const cx=276+43*(k-(chain.length-1)/2),on=k===chain.length-1
        return <g key={k}>
          {k!==0&&<Pointer x={cx-30} y={211} u={cx-13} v={211} tone={on?blue:muted} width={1.9} head={6}/>}
          <Txt x={cx} y={217} w={28} text={String(n)} c={on?blue:navy} size={18} bold={on}/>
        </g>
      })}
    </g>:<Txt x={278} y={207} w={209} text={(zh?'字符比较 ':'Comparisons ')+a.checks} size={17} c={muted} id="checks"/>}
  </Sheet>
}
