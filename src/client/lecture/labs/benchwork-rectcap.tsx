import {bridge} from '../../../model/lecture/labs/benchwork-rectcap.js'
import {Arrow,Drag,Guide,Pin,Tag,blue,muted,paper,spot,teal,useMark,waitingForMark,warm,type SceneProps} from './paper.js'
import {Junction,Prediction,Resistor,Wire,axes,layout,navy,type Layout} from './devices-paper.js'
import {Label,Tap} from './step-paper.js'
import {Supply,num} from './benchwork-paper.js'
import {ScopeGrid,TimeCursor,tracePoints} from './benchwork-traces.js'

type Bridge=ReturnType<typeof bridge>
type Point=ReturnType<Bridge['at']>
type Rig={b:Bridge;s:Point;trying:boolean;hide:boolean;zh:boolean;compact:boolean}
function Diode({from,to,lit,tone,n,trying,zh}:{
  from:number[];to:number[];lit:boolean;tone:string;n:number;trying:boolean;zh:boolean
}){
  const [u,v]=from as [number,number],[l,r]=to as [number,number],x=(u+l)/2,y=(v+r)/2
  const c=lit?tone:navy,theta=Math.atan2(r-v,l-u)*180/Math.PI
  const word='D'+['','₁','₂','₃','₄'][n]
  return <g>
    <g {...spot('diode'+n,word+(lit?(zh?' 导通':' conducting'):''))}>
      <Wire d={`M${u} ${v}L${l} ${r}`} width={lit?4:2.2} tone={c}/>
      <g transform={`translate(${x} ${y}) rotate(${theta})`}>
        {lit&&<path d="M-39 -6l10 6 -10 6Z" fill={c}/>}
        <path d="M-11 -11L10 0-11 11ZM10 -12V12" fill={lit?c:paper} stroke={c} strokeWidth={2.6} strokeLinejoin="round"/>
      </g>
    </g>
    <Tag x={x+(n===1||n===4?-24:24)} y={y+(n===1||n===3?-11:22)} size={17} strong color={c}>{word}</Tag>
    {trying&&<Tap x={x} y={y} control="time" value={n<3?1.5:4.5} w={44} label={word+(n<3?(zh?' 正峰':' positive peak'):(zh?' 负峰':' negative peak'))}/>}
  </g>
}

function Circuit({s,b,compact,trying,hide,zh}:Rig){
  const mid=compact?107:89,dx=compact?86:74,u=37,v=185,y=(u+v)/2
  const left=mid-dx,right=mid+dx,l=[left,y],r=[right,y],pos=[mid,u],neg=[mid,v]
  const cap=compact?253:214,load=compact?354:304,gap=5+11*(1-b.c/100)
  const pair=hide?0:s.pair,charge=hide?0:s.ic,lit=!hide&&s.i>0,tone=pair===2?warm:blue
  const plate=charge>0?blue:charge<0?teal:navy
  const res=`R ${num(b.rl)} kΩ`,word=`C ${num(b.c)} µF`,input=`${zh?'输入':'AC'}  ${num(s.source)} V`
  return <g>
    <Wire d={`M${mid} ${u}H${cap}M${mid} ${v}H${cap}`} tone={pair?tone:navy} width={pair?3.2:2.2}/>
    <Wire d={`M${cap} ${u}H${load}V${v}H${cap}`} tone={lit?teal:navy} width={lit?3.2:2.2}/>
    <Wire d={`M${left} ${y}H${right}`} tone={pair?tone:navy}/>
    {[[l,pos],[neg,r],[r,pos],[neg,l]].map(([from,to],j)=>
      <Diode key={j} from={from!} to={to!} n={j+1} lit={pair===(j<2?1:2)} tone={tone} trying={trying} zh={zh}/>)}
    <Supply x={mid} y={y} id="vp" value={b.vp} min={5} max={15} alt trying={trying}/>
    <Tag x={mid-33} y={y-5} size={17} color={navy}>+</Tag>
    <Tag x={mid+33} y={y-5} size={17} color={navy}>−</Tag>
    {[l,r,pos,neg].map(([x,y],i)=><Junction key={i} x={x!} y={y!} tone={pair?tone:navy}/>)}
    <Label x={mid-7} y={20} text={input} width={mid*2-10} size={18} strong tone={navy} id="vin"/>
    {pair>0&&<>
      <Arrow x1={mid+21} y1={u} x2={cap-22} y2={u} color={tone} width={3.1}/>
      <Arrow x1={cap-22} y1={v} x2={mid+21} y2={v} color={tone} width={3.1}/>
    </>}
    <g {...spot('capacitor',word)}>
      <Label x={cap} y={20} text={word} tone={navy} width={compact?105:92} size={17} strong/>
      {b.c>0?<g>
        <Wire d={`M${cap} ${u}V${y-gap}m-21 0h42M${cap-21} ${y+gap}h42m-21 0V${v}`} tone={plate} width={3}/>
        {[u,v].map(h=><Junction key={h} x={cap} y={h} tone={plate}/>)}
        {!hide&&[0,1,2,3].map(i=>{
          const x=cap+(i-1.5)*11
          return <g key={i} opacity={Math.max(.07,Math.min(1,4*s.v/b.max-i))}>
            <Wire d={`M${x-3} ${y-gap-7}h6m-3 -3v6`} tone={warm} width={1.7}/>
            <Wire d={`M${x-3} ${y+gap+7}h6`} tone={blue} width={1.7}/>
          </g>
        })}
        {!!charge&&<Arrow x1={cap} x2={cap} y1={charge>0?48:75} y2={charge>0?75:48} color={plate} width={3.25}/>}
      </g>:<g>
        {[-1,1].map(n=><Guide key={n} x={cap-20} u={cap+20} y={y+gap*n} v={y+gap*n}/>)}
        <Tag x={cap} y={y+5} size={16} color={muted}>{zh?'移除':'Out'}</Tag>
      </g>}
      {trying&&<Drag cx={cap} cy={y} r={27} fixed control="c" value={(_,py)=>b.c+y-py}/>}
    </g>
    <Label x={load} y={20} text={res} width={compact?89:85} size={17} strong tone={navy}/>
    <g transform={`translate(${load} ${y}) rotate(90)`}>
      <Resistor x={0} y={0} w={59} name="rl" label={res} setting={b.rl} min={.5} max={4} hide={!trying}/>
    </g>
    <Tag x={load+21} y={65} color={navy} size={18}>+</Tag>
    <Tag x={load+21} y={169} color={navy} size={18}>−</Tag>
    {lit&&<Arrow x1={load} x2={load} y1={46} y2={77} color={teal} width={3.4}/>}
  </g>
}
function Waveform({b,s,box,compact,trying,zh,hide,t,rail}:{box:Layout;t:number;rail:number}&Rig){
  const l=compact?46:389,r=box.w-22
  const a=axes({...box,left:l,right:r,top:compact?269:100,bottom:compact?368:250},0,6,0,rail)
  const {X,Y,u}=a,peak=3*b.on/Math.PI,off=3*b.off/Math.PI
  const ticks=[0,1.5,3,4.5,6],labels=ticks.map(v=>num(v*b.period/6,1)),x=X(t),y=Y(s.v)
  const knots=[peak,off,peak+3,off+3,...ticks]
  const rows=tracePoints(216,6,knots).map(v=>({x:X(v),...b.at(v)}))
  const raw=rows.map(s=>`${s.x},${Y(s.raw)}`),output=rows.map(s=>`${s.x},${Y(s.v)}`)
  const word=`U = ${num(s.v,4)} V`
  return <g>
    <Label x={l+(r-l)*.21} y={u-19} width={(r-l)*.58} size={18} tone={teal} strong id="output" text={hide?'U = ? V':word}/>
    <Label x={r-(r-l)*.18} y={u-19} width={(r-l)*.52} size={17} tone={navy} id="time" text={`t = ${num(s.ms,3)} ms`}/>
    <ScopeGrid axis={a} ticks={ticks} labels={labels} high={rail}/>
    {!hide&&<g>
      {[0,3].map(j=><g key={j}>
        <rect x={X(peak+j)} y={u} width={X(off)-X(peak)} height={a.b-u} fill={j?warm:blue} opacity={.1}/>
        <Guide x={X(peak+j)} u={X(off+j)} y={u} v={u} color={j?warm:blue} width={4.2} dash={false}/>
      </g>)}
      <polygon points={output.concat([...raw].reverse()).join(' ')} fill={teal} opacity={.09}/>
      <polyline points={raw.join(' ')} fill="none" stroke={muted} strokeWidth={2.2} strokeDasharray="5 4" {...spot('raw',zh?'移除电容的输出':'Output without capacitor')}/>
      <polyline points={output.join(' ')} fill="none" stroke={teal} strokeWidth={3.4} strokeLinejoin="round" {...spot('smooth',zh?'并联支路两端电压':'Voltage across the parallel load')}/>
      <Pin x={x} y={y} word={word} color={teal} id="operating" r={6.4}/>
    </g>}
    <TimeCursor axis={a} bottom={a.b} x={x} y={hide?a.b:y} trying={trying&&!hide} duration={6}/>
    <Prediction axis={a} value={s.v} x={X(4.5)}/>
  </g>
}
export function RectCap(props:SceneProps){
  const {p,zh}=props,box=layout(props),hide=waitingForMark(useMark()),t=hide?4.5:props.t
  const b=bridge(p),s=b.at(t),compact=!!props.compact,trying=!!props.trying
  const rig={b,s,zh,trying,hide,compact},side=compact?400:337
  return <g>
    <g transform={`translate(0 ${compact?1:40})`}>
      <Circuit {...rig}/>
      {hide?<Label x={side/2} y={220} width={side-18} tone={navy} size={17} text={zh?'取电阻上端电位减下端电位':'Measure top minus bottom across R'}/>:
        <g>
          <Label x={side*.262} y={220} size={17} strong tone={s.pair===2?warm:s.pair?blue:muted} id="bridge"
            width={side*.495} text={`${zh?'桥电流':'Bridge'}  ${num(s.supply,3)} mA`}/>
          <Label x={side*.75} y={220} size={17} strong tone={s.ic>0?blue:s.ic<0?teal:muted} id="capCurrent"
            width={side*.485} text={`${zh?'流入电容':'Into C'}  ${num(s.ic,3)} mA`}/>
        </g>}
    </g>
    <Waveform {...rig} box={box} t={t} rail={Math.max(b.vp,props.counterpart?.vp??0)}/>
  </g>
}
