import {deletions,prefixes,trieCode,trieFilm} from '../../../model/lecture/labs/structureslab-trie.js'
import {blue,ink,muted,paper,spot,teal,warm,type SceneProps} from './paper.js'
import {Pointer,line,navy,tint} from './c01-ink.js'
import {Txt,Pick,ochre} from './p18-ink.js'
import {Tap} from './step-paper.js'
import {Sheet,useTraceTime} from './structureslab-sheet.js'

// 保留每条前缀的位置，剪掉一条边时旁边的词不会换行。
// 坐标只决定排版，词尾、可达节点和命中情况都由当步的词典决定。
const layout:Record<string,[number,number]>={
  '':[31,123],A:[123,87],I:[123,168],AN:[230,60],AT:[230,116],IN:[230,171],ANT:[349,57],ANY:[349,117],
}

export function Trie(scene:SceneProps){
  const {p,t,zh}=scene,frame=trieFilm.at(p,useTraceTime(t)),a=frame.now
  const prefix=prefixes[p.prefix!]!,query=['query','count','finish'].includes(a.op)
  const missing=!a.nodes.includes(a.path),nodes=a.removed?[...a.nodes,a.removed]:a.nodes
  const reached=(s:string)=>a.path.startsWith(s)||query&&a.found.some(w=>w.startsWith(s))
  return <Sheet scene={scene} program={trieCode} frame={frame} answer={a.found.length}>
    <Txt x={32} y={21} w={59} text={zh?'删除':'Delete'} c={navy} size={16} bold/>
    {deletions.map((word,i)=><Pick key={word} x={84+i*48} y={21} w={47} text={word} active={p.word===i}
      value={i} at="end" control="word" size={17}/>)}
    {nodes.filter(Boolean).map(s=>{
      const parent=s.slice(0,-1),[x,y]=layout[parent]!,[u,v]=layout[s]!
      const on=reached(s),cut=s===a.removed
      const tone=cut?warm:on?query?teal:blue:navy
      return <g key={s} {...spot('read-'+s,(parent||'ε')+' → '+s,'line')}>
        <Pointer x={x} y={y} u={u-29} v={v-(v-y)*29/(u-x)} tone={tone} dash={cut} width={on?3.1:1.8} head={6}/>
        <Txt x={(x+u)/2-4} y={(y+v)/2-5} w={23} size={16} text={s.at(-1)!} c={tone} bold={on}/>
      </g>
    })}
    {nodes.map(s=>{
      const [x,y]=layout[s]!,on=a.path===s,cut=s===a.removed,word=a.words.includes(s),hit=a.found.includes(s)
      const key=s||'root',name=word?(zh?'完整词 ':'Word ')+s:s?(zh?'路径 ':'Path ')+s:zh?'根':'Root'
      const c=cut?warm:hit?teal:on?blue:reached(s)?navy:ink
      const rx=s.length===3?24:20
      return <g key={key} {...spot('trie-'+key,cut?(zh?'已剪掉 ':'Pruned ')+s:name)} data-word-end={word?s:undefined}>
        {word&&<ellipse cx={x} cy={y} rx={rx+4.6} ry={21.6} fill={paper} stroke={hit?teal:navy} strokeWidth={2.2}/>}
        <ellipse cx={x} cy={y} rx={rx} ry={17} fill={hit?teal:on?tint(blue,15):paper}
          stroke={c} strokeWidth={on?2.6:1.5} strokeDasharray={cut?'4 4':undefined}/>
        <text className="dt2-lab-bare" x={x} y={y+5.7} fontWeight={hit||on?720:540} textAnchor="middle" fontSize={17}
          fill={hit?paper:c}>{s||'ε'}</text>
        {cut&&<path d={`M${x-rx} ${y+14}l${rx*2} -28`} stroke={warm} strokeWidth={2.5}/>}
        {on&&!hit&&!word&&<path d={`M${x-6} ${y+24}h12l-6 -6z`} fill={ochre}/>}
        {s&&!cut&&<Tap x={x} y={y} w={58} h={47} label={(zh?'查前缀 ':'Find prefix ')+s}
          control="prefix" value={prefixes.findIndex(k=>k===s)} at="end"/>}
      </g>
    })}
    {!missing&&<g {...spot('end-key',zh?'双圈是词尾':'Double rings mark word ends')}>
      <circle cx={21} cy={55} r={10} fill="none" stroke={navy} strokeWidth={1.6}/>
      <circle cx={21} cy={55} r={6.5} fill="none" stroke={navy} strokeWidth={1.4}/>
      <Txt x={74} y={60} w={76} text={zh?'词尾':'Word end'} c={navy} size={16}/>
    </g>}
    {missing&&<>
      <Txt x={55} y={59} w={96} size={16} text={zh?'缺少边 '+a.path.at(-1):'No '+a.path.at(-1)+' edge'} c={warm} bold id="missing-edge"/>
      {layout[a.path]&&(()=>{
        const [x,y]=layout[a.path.slice(0,-1)]!,[u,v]=layout[a.path]!
        const dx=u-x,dy=v-y,cx=x+dx*.64,cy=y+dy*.64
        return <path d={`M${x+dx*.34} ${y+dy*.34}L${cx-9} ${cy-dy/dx*9}M${cx-5} ${cy-5}l10 10m-10 0l10 -10`}
          stroke={warm} strokeWidth={2.3} fill="none"/>
      })()}
    </>}
    <g {...spot('longer',zh?'切换 ANT 和 ANY':'Toggle ANT and ANY')}>
      <Txt x={331} y={157} w={117} text={zh?'初始长词':'At start'} c={muted} size={15}/>
      <rect x={275} y={167} width={18} height={18} rx={4} fill={p.longer?tint(blue,11):paper} stroke={p.longer?blue:muted} strokeWidth={1.7}/>
      {!!p.longer&&<path d="M279 176l4 5 7 -10" stroke={blue} strokeWidth={2.4} fill="none"/>}
      <Txt x={348} y={182} w={86} size={16} text="ANT, ANY" c={p.longer?blue:muted} bold={!!p.longer}/>
      <Tap x={332} y={169} w={124} h={47} label={p.longer?zh?'去掉两个长词':'Omit long words':zh?'加入两个长词':'Include long words'}
        control="longer" value={1-p.longer!} at="end"/>
    </g>
    <path d="M9 197H391" stroke={line} strokeWidth={1.2}/>
    <Txt x={57} y={220} w={102} text={(zh?'查 ':'Find ')+prefix} c={navy} size={18} bold id="trie-key"/>
    <Txt x={186} y={220} w={145} text={(zh?'完整词 ':'Exact ')+(a.exact===null?'…':a.exact?zh?'是':'Yes':zh?'否':'No')}
      c={a.exact===null?muted:a.exact?teal:navy} size={17} bold id="trie-exact"/>
    <Txt x={328} y={220} w={128} text={(zh?'前缀命中 ':'Matches ')+(a.exact===null?'…':a.found.length)}
      c={a.exact===null?muted:teal} bold size={17} id="trie-count"/>
  </Sheet>
}
