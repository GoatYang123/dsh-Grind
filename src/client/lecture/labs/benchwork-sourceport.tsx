import {port} from '../../../model/lecture/labs/benchwork-sourceport.js'
import {Arrow,Guide,Tag,blue,muted,paper,spot,teal,useMark,waitingForMark,warm,type SceneProps} from './paper.js'
import {Label,Tap} from './step-paper.js'
import {Fixed,Ohms,Scale,Supply,num} from './benchwork-paper.js'
import {Junction,Resistor,Wire,layout,navy} from './devices-paper.js'

type Port=ReturnType<typeof port>
function Original({a,w,hide,trying,zh}:{a:Port;w:number;hide:boolean;trying:boolean;zh:boolean}){
  const l=18,x=w*.212,r=w*.498,node=w*.662,load=w*.927,y=44,b=201
  return <g>
    <Wire d={`M${l} ${y}V${b}H${load}V${y}H${load-20}M${node} ${y}V141`}/>
    {[true,false].map(one=>{
      const i=one?1:2,v=one?a.e1:a.e2,d=one?a.r1:a.r2,h=one?y:141
      const off=one?a.short1:a.short2,amps=one?a.i1:a.i2
      const label=`E${one?'₁':'₂'} ${num(off?0:v)} V`,c=off?muted:one?blue:warm
      const active=one?a.phase===1:a.phase===2
      return <g key={i}>
        <Wire d={`M${l} ${h}H${node}`} width={active?3.7:2.3} tone={active?c:navy}/>
        {off?<g {...spot('short'+i,zh?'零伏理想源等效为导线':'Wire in place of a zero-volt source')}>
          <Guide x={x-23} u={x+23} y={h} v={h} color={teal} width={4.6} dash={false}/>
          {[x-23,x+23].map(u=><Junction key={u} x={u} y={h} tone={teal}/>)}
        </g>:<g transform={`translate(${x} ${h}) rotate(90)`}>
          <Supply id={'e'+i} value={v} min={-12} max={12} x={0} y={0} trying={trying}/>
        </g>}
        <Label x={x} y={h+42} text={label} tone={c} width={w*.282} size={17} strong id={'source'+i}/>
        {trying&&<>
          <Guide x={x-25} u={x+25} y={h+47} v={h+47} color={c} dash={false} width={1.8}/>
          <Tap x={x} y={h+38} w={90} h={32} control="time" value={i} label={zh?'只留 E'+i:'E'+i+' only'}/>
        </>}
        <Ohms id={'r'+i} x={r} y={h} w={w*.214} word={`R${one?'₁':'₂'} ${num(d)} kΩ`} n={d} max={10} trying={trying}/>
        {!hide&&amps!==0&&<Arrow x1={amps>0?x+31:r-w*.107-2} x2={amps>0?r-w*.107-2:x+31} y1={h} y2={h} color={amps>0?teal:warm} width={2.6}/>}
      </g>
    })}
    <Wire d={`M${node} ${y}h16L${load-20} ${a.open?y-24:y}`} tone={blue} width={3.1}/>
    {[node+16,load-20].map(u=><circle key={u} cx={u} cy={y} r={3.9} fill={paper} stroke={blue} strokeWidth={2.1}/>)}
    {[y,b].map(h=><Junction key={h} x={node} y={h}/>)}
    <Junction x={node} y={141}/><Junction x={l} y={141}/>
    <Tag x={node} y={28} size={18} color={navy} strong>A</Tag>
    <Tag x={node} y={190} size={18} color={navy} strong>B</Tag>
    <g opacity={a.open?.55:1}>
      <g transform={`translate(${load} 128) rotate(90)`}>
        <Resistor x={0} y={0} w={65} name="rl" label={`RL ${num(a.rl)} kΩ`} setting={a.rl} min={1} max={10} hide={!trying}/>
      </g>
      <Label x={(node+load)/2-3} y={113} text="RL" size={17} width={60} tone={teal} strong/>
      <Label x={(node+load)/2-3} y={137} text={num(a.rl)+' kΩ'} size={16} width={w*.2} tone={navy}/>
    </g>
    {!hide&&!!a.i&&<Arrow x1={load} y1={a.i>0?51:88} x2={load} y2={a.i>0?88:51} color={teal} width={3}/>}
    {trying&&<>
      <Tap x={(node+load)/2+4} y={39} w={w*.194} h={54} control="time" value={a.open?6:4}
        label={a.open?(zh?'接回 RL':'Reconnect RL'):(zh?'断开 RL':'Open RL')}/>
      <Tap x={node-5} y={25} w={38} h={44} control="time" value={5} label={zh?'看入电阻':'Look in'}/>
    </>}
  </g>
}

function Add({a,w,zh}:{a:Port;w:number;zh:boolean}){
  const mid=w/2,f=(w-38)/24,X=(v:number)=>mid+v*f
  const first=a.phase!==2,second=a.phase!==1
  const from=a.phase===2?0:a.u1
  return <g {...spot('addition',zh?'电压带符号相加':'Add signed contributions')}>
    <Guide x={mid} u={mid} y={26} v={61} color={muted}/>
    {(!first||!second)&&<Label x={mid} y={first?78:18} size={17} width={w-16} tone={navy}
      text={`P${first?'₁':'₂'} = ${num(a.power,4)} mW`}/>}
    {first&&<>
      <Label x={mid} y={18} size={17} width={w-22} strong text={`U₁ = ${num(a.u1,4)} V`} tone={blue}/>
      <Arrow x1={mid} x2={X(a.u1)} y1={33} y2={33} width={3.4} color={blue}/>
    </>}
    {second&&<>
      <Guide x={X(from)} u={X(from)} y={33} v={53} color={warm}/>
      <Arrow x1={X(from)} x2={X(a.v)} y1={53} y2={53} width={3.4} color={warm}/>
      <Label x={mid} y={78} size={17} width={w-22} strong text={`U₂ = ${num(a.u2,4)} V`} tone={warm}/>
    </>}
  </g>
}

function Replacement({a,w,zh}:{a:Port;w:number;zh:boolean}){
  const r=w-30,l=33,top=28,b=89
  if(a.phase===5)return <g {...spot('rth',`Rth = ${num(a.rth,4)} kΩ`)}>
    <Label x={w/2} y={24} width={w-10} size={18} strong tone={navy} text={zh?'从 A、B 看进去':'Looking into A and B'}/>
    <Label x={w/2} y={53} width={w-10} size={18} tone={teal} text={`Rth = ${num(a.r1)} ∥ ${num(a.r2)} kΩ`}/>
    <Label x={w/2} y={82} width={w-10} size={18} tone={teal} strong text={`Rth = ${num(a.rth,4)} kΩ`}/>
  </g>
  return <g {...spot('equivalent',`Uth = ${num(a.uth,4)} V · Rth = ${num(a.rth,4)} kΩ`)}>
    <Wire d={`M${r} ${top}H${l}V${b}H${r}`}/>
    <circle cx={l} cy={58} r={16} fill={paper} stroke={navy} strokeWidth={2}/>
    <Wire d={`M${l-4} 52h8m-4 -4v8m-4 8h8`} width={1.8}/>
    <Label x={w*.398} y={65} width={w*.46} text={`Uth ${num(a.uth,4)} V`} tone={navy} size={17}/>
    <Fixed x={w*.445} y={top} w={w*.354} word={`Rth ${num(a.rth,4)} kΩ`} tone={blue}/>
    {!a.open&&<>
      <Wire d={`M${r} ${top}V${b}`}/>
      <rect x={r-8} y={40} width={16} height={36} stroke={teal} strokeWidth={2} fill={paper}/>
      <Tag x={r-29} y={64} size={16} color={teal}>RL</Tag>
    </>}
    {[top,b].map((y,i)=><g key={i}><Junction x={r} y={y}/><Tag x={r+16} y={y+5} color={navy} size={16} strong>{i?'B':'A'}</Tag></g>)}
  </g>
}
export function SourcePort(props:SceneProps){
  const {p,t,zh,trying,compact}=props,{w,h}=layout(props),hide=waitingForMark(useMark()),a=port(p,hide?0:t)
  const side=compact?w:349,left=compact?0:side,rw=compact?w:w-side
  const word=`UAB = ${num(a.v,4)} V`
  return <g>
    <g transform={`translate(0 ${compact?0:47})`}>
      <Original a={a} w={side} hide={hide} trying={!!trying} zh={zh}/>
    </g>
    <g transform={`translate(${left} ${compact?218:67})`}>
      {hide?<Label x={rw/2} y={56} width={rw-20} size={18} strong tone={navy} text={zh?'取 A 对 B 的电压，保留正负号':'Keep the sign of A relative to B'}/>:
        a.phase<4?<Add a={a} w={rw} zh={zh}/>:<Replacement a={a} w={rw} zh={zh}/>}
    </g>
    <Label x={left+rw/2} y={compact?337:203} width={rw-10} size={19} strong tone={teal} text={hide?'UAB = ? V':word} id="output"/>
    <Scale x={left+25} w={rw-50} y={h-(compact?37:72)} min={-12} max={12} ticks={[-12,-6,0,6,12]} value={a.v} word={word}/>
  </g>
}
