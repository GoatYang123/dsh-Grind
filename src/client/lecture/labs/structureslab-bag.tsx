import {bagCode,bagFilm,items} from '../../../model/lecture/labs/structureslab-bag.js'
import {blue,ink,muted,paper,seq,spot,teal,type SceneProps} from './paper.js'
import {Keycap,Pointer,line,navy,tint} from './c01-ink.js'
import {Pick,Txt,ochre} from './p18-ink.js'
import {Tap} from './step-paper.js'
import {Sheet,useTraceTime} from './structureslab-sheet.js'

const X=(c:number)=>70+c*38
export function Bag(scene:SceneProps){
  const {p,t,zh}=scene,frame=bagFilm.at(p,useTraceTime(t)),a=frame.now
  const W=p.capacity!,list=items(p),current=list[a.item],repeat=!!p.repeat
  const best=a.row[W]!,marks=bagFilm.clock.marks(p),from=a.proposal?.source
  const active=a.c>=0&&current!==undefined,srcColor=a.proposal?.fresh?teal:ochre
  let filled=0
  return <Sheet scene={scene} program={bagCode(repeat)} frame={frame} answer={best.score}>
    {list.map(({key,w,v},k)=>{
      const x=25+k*132,on=current?.key===key
      return <g key={key}>
        <Keycap x={x} y={19} w={30} h={29} value={key} kind={on?'solid':'tint'} tone={navy} size={18}/>
        <Txt x={x+65} y={20} w={90} size={16.5} text={zh?`重 ${w}　值 ${v}`:`w=${w}  v=${v}`} c={on?blue:ink} bold id={'item-'+key}/>
        {seq(w).map(j=><rect key={j} x={x+29+j*17} y={27} width={14} height={5} rx={1} fill={on?navy:line}/>)}
        <Tap x={x+44} y={19} w={125} h={37} control="time" at="keep" value={marks.find(m=>m.key==='after'+key)!.t}
          label={zh?`看处理完 ${key} 后的表`:`Table after ${key}`}/>
      </g>
    })}
    {[0,1].map(k=><Pick key={k} x={71+k*136} y={59} w={136} size={16.5} control="repeat" at="end" active={p.repeat===k} value={k}
      text={k?zh?'可重复  →':'Unlimited  →':zh?'至多一件  ←':'At most 1 ←'} c={teal}/>)}
    <Txt x={341} y={59} w={103} text={`W = ${W}`} size={18} bold c={navy} id="limit"/>
    <Txt x={25} y={86} w={43} text="c" size={17} c={muted}/>
    <Txt x={25} y={112} w={45} text={zh?'旧值':'Old'} size={16} c={muted}/>
    <Txt x={25} y={145} w={43} text="d" size={19} c={navy} bold/>
    {seq(9).map(c=>{
      const x=X(c),inside=c<=W,read=c===from,target=active&&c===a.c
      const touched=a.done.includes(c),v=a.row[c],readOld=read&&!a.proposal?.fresh
      return <g key={c}>
        <Txt x={x} y={86} w={29} text={String(c)} size={16} bold={target||c===W} c={target?blue:c===W?navy:muted}/>
        {inside&&<Txt x={x} y={112} w={28} text={String(a.before[c]!.score)}
          size={17} c={readOld?srcColor:muted} bold={readOld} id={'old-'+c}/>}
        {v?<g data-cell={c} data-updated={touched?'':undefined} {...spot('bag-'+c,`d[${c}] = ${v.score}  ·  ${v.bag||'∅'}`)}>
          <Keycap x={x} y={139} w={33} h={28} value={v.score} size={17}
            kind={readOld?'gold':target||read?'solid':touched||c===W?'tint':'plain'} tone={target?blue:touched?teal:navy}/>
          {touched&&<path d={`M${x-10} 121h20`} stroke={teal} strokeWidth={2.7}/>}
        </g>:<path d={`M${x} 97v53`} stroke={line} strokeWidth={1.5} strokeDasharray="2 6"/>}
        <Tap x={x} y={116} w={37} h={91} label={(zh?'容量改为 ':'Set capacity to ')+c} control="capacity" value={c} at="end"/>
      </g>
    })}
    {a.proposal&&current&&from!==undefined?<g {...spot('read-value',`d[${from}] + ${current.v} = ${a.proposal.score}`)}>
      <Pointer x={X(from)} y={157} u={X(a.c)} v={157} cx={(X(from)+X(a.c))/2} cy={207} tone={srcColor} width={2.4} head={7}/>
      <Txt x={(X(from)+X(a.c))/2} y={172} w={36} text={'+'+current.v} size={16} bold c={srcColor}/>
      <Txt x={50} y={181} w={94} size={16} text={a.proposal.fresh?zh?'读本轮':'This pass':zh?'读旧值':'Old value'} c={srcColor} bold id="source-version"/>
    </g>:<Txt x={200} y={181} w={365} size={16} c={muted}
      text={a.op==='finish'?zh?'每格代表 1 个重量单位':'One slot per unit of weight':
        a.op==='skip'?(zh?'太重，跳过这一种':'Too heavy for this capacity'):
        repeat?(zh?'容量从小到大更新':'Update from low to high capacity'):(zh?'容量从大到小更新':'Update from high to low capacity')}/>}
    <Txt x={40} y={215} w={73} text={(zh?'容量 ':'At ')+W} size={16} c={navy} bold/>
    <g {...spot('packed',`W = ${W} · ${best.bag.split('').join(' + ')||'∅'}`)}>
      {seq(W).map(i=><rect key={i} x={82+i*27} y={196} width={25} height={26} rx={3}
        fill={paper} stroke={line} strokeWidth={1.4} strokeDasharray="3 3"/>)}
      {!W&&<Txt x={105} y={215} w={45} text="∅" c={muted} size={18}/>}
      {[...best.bag].map((letter,i)=>{
        const {w}=list.find(v=>v.key===letter)!,x=82+filled*27
        filled+=w
        const tone=letter==='A'?navy:letter==='B'?teal:ochre
        return <g key={i}>
          <rect x={x} y={196} width={27*w-2} height={26} rx={4} fill={tint(tone,12)} stroke={tone} strokeWidth={1.8}/>
          {seq(w-1).map(k=><path key={k} d={`M${x+27*(k+1)-1} 196v4`} stroke={tone} strokeWidth={1.5}/>)}
          <Txt x={x+13.5*w-1} y={215} w={35} text={letter} c={tone} bold/>
        </g>
      })}
    </g>
    <Txt x={350} y={215} w={83} text={best.score+(zh?' 分':' pts')} size={19} bold c={blue} id="bag-score"/>
  </Sheet>
}
