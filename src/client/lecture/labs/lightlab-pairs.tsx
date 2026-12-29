import {hbt} from '../../../model/lecture/labs/lightlab-pairs.js'
import {fmt} from '../../../model/lecture/labs/lab-kit.js'
import {blue,Drag,faint,Guide,muted,paper,poly,seq,spot,teal,useMark,waitingForMark,type SceneProps} from './paper.js'
import {Dot,ochre,Pick,print,Trace,Txt} from './p18-ink.js'
import {VerticalGuess} from './drive-paper.js'
import {Detector,Source,Splitter} from './lightlab-bench.js'

// 两路输出各接一个探测器。线缆送时间戳去求差，光路颜色不代表已知的单光子路径。
function Interferometer({uid,zh}:{uid:string;zh:boolean}){
  return <g>
    <path d="M-63 0H57M0 0V48" fill="none" stroke={teal} strokeWidth={2.4}/>
    <path d="M-43 0l-7-4v8ZM41 0l-7-4v8ZM0 37l4-7h-8Z" fill={teal}/>
    <g transform="translate(-63 0)"><Source id={uid+'-lamp'} label={zh?'待测光场':'Input field'}/></g>
    <Splitter id={uid+'-bs'} label={zh?'等比分束器':'Balanced beam splitter'}/>
    <g transform="translate(57 0)"><Detector id={uid+'-a'} label={zh?'探测器 A':'Detector A'}/></g>
    <g transform="translate(0 48) rotate(90)"><Detector id={uid+'-b'} label={zh?'探测器 B':'Detector B'}/></g>
    <Txt x={74} y={-23} w={34} text="A" bold c={print}/>
    <Txt x={-34} y={76} w={34} text="B" bold c={print}/>
    <g {...spot('clock',zh?'符合电路取两路探测时间之差':'Correlator compares the detection times')}>
      <path d="M104 0q6 0 6 8v18q0 8-8 8H81q-7 0-7 7v11M0 95q0 8 8 8h18q8 0 8-8V83q0-7 7-7h7"
        stroke={print} strokeWidth={1.7} fill="none"/>
      <rect x={48} y={52} width={52} height={48} rx={7} fill={paper} stroke={print} strokeWidth={1.6}/>
      <path d="M51 91h46M53 94h42M57 97h34" stroke={print} strokeWidth={1}/>
      <path d="M54 64h4v-7h6v7h30M54 67h27v-7h5v7h8" stroke={teal} strokeWidth={1.4} fill="none"/>
      <Txt x={74} y={86} w={38} size={18} text="Δt" c={print} bold/>
    </g>
    <Txt x={-67} y={38} w={88} text="HBT" c={muted} size={16}/>
  </g>
}

export function LightPairs({p,t,zh,compact,uid}:SceneProps){
  const mark=useMark(),waiting=waitingForMark(mark),a=hbt(p,waiting?0:t)
  const left=compact?51:298,w=compact?321:314,top=compact?206:75,bottom=compact?332:224
  const X=(x:number)=>left+w*(x+6)/12,Y=(v:number)=>bottom-(bottom-top)*v/2
  const center=X(a.delay),u=X(a.left),v=X(a.right)
  const axis=(f:(x:number)=>number)=>poly(192,k=>[X(12*k-6),Y(f(12*k-6))])
  const selectX=compact?78:67,dx=compact?125:110,valueX=compact?302:128
  const point=a.point(a.delay),valueY=compact?385:299
  const label=`τ = ${fmt(a.delay)} ns`,gate=`Δ = ${fmt(a.width)} ns`
  const widthLabel=zh?'时间窗宽度':'Gate width',delLabel=zh?'时间窗中心':'Delay at gate center'
  return <>
    {(zh?['单发射体','相干光','热光']:['Emitter','Coherent','Thermal']).map((s,i)=><Pick key={i} x={selectX+dx*i} y={22} w={dx-4}
      text={s} value={i} control="mode" active={p.mode===i} size={17}/>)}
    <g transform={compact?'translate(106 65) scale(.82)':'translate(127 77)'}>
      <Interferometer uid={uid} zh={zh}/>
    </g>
    <Txt x={compact?valueX:428} y={compact?54:23} w={compact?169:134} text={label} c={blue} bold size={17} id="delay"/>
    <Txt x={compact?valueX:564} y={compact?78:23} w={compact?169:135} text={gate} c={ochre} bold size={17} id="width"/>
    <Txt x={valueX} y={compact?106:214} w={compact?178:231} c={muted} size={16}
      text={`τc ${fmt(a.tau)} ns  ·  ρ ${fmt(a.rho)}%`} id="signal"/>
    <Txt x={valueX} y={compact?129:245} w={compact?173:232} size={16} c={print} id="counts"
      text={waiting?(zh?'符合对数 —':'Pairs —'):zh?`${a.k} 块 · ${a.counts} 对`:`${a.k} blocks · ${a.counts} pairs`}/>
    <Txt x={valueX} y={compact?152:274} w={compact?177:226} size={16} c={print} id="ratio"
      text={(zh?'计数比 ':'Count ratio ')+(a.observed===undefined?'—':fmt(a.observed,4))}/>
    <Txt x={left-25} y={top-15} w={39} text="g²" bold c={print} size={18}/>
    {seq(5).map(i=><g key={i}>
      <Guide x={left} y={Y(i/2)} u={left+w} v={Y(i/2)} color={i===0||i===2?muted:faint} dash={i!==0} width={i===2?1.6:1.1}/>
      <Txt x={left-9} y={Y(i/2)+5} w={34} text={String(i/2)} align="end" c={muted} size={15}/>
    </g>)}
    {[-6,-4,-2,0,2,4,6].map(v=><g key={v}>
      <path d={`M${X(v)} ${bottom}v4`} stroke={muted}/>
      <Txt x={X(v)} y={bottom+24} text={String(v)} c={muted} w={30} size={14.5}/>
    </g>)}
    <Txt x={left+w+13} y={bottom+3} text="ns" w={22} c={muted} size={14}/>
    <rect x={u} y={top} width={v-u} height={bottom-top} fill={ochre} fillOpacity={.09}/>
    <path d={`M${u} ${bottom}V${top-12}H${v}V${bottom}`} fill="none" stroke={ochre} strokeWidth={1.3} strokeOpacity={.84}/>
    <g transform={`translate(${v} ${top-12})`}>
      <rect x={-11} y={-9} width={22} height={18} rx={4} fill={paper} stroke={ochre} strokeWidth={2}/>
      <path d="M-4-4v8M0-4v8M4-4v8" stroke={ochre} strokeWidth={1.35}/>
    </g>
    {!waiting&&<>
      <Trace points={axis(a.ideal)} c={muted} dash="5 4" width={1.5} id="pure" name={zh?'纯光源二阶关联':'Source correlation'}/>
      <Trace points={axis(a.point)} c={blue} id="curve" name={zh?'含背景的点关联':'Point correlation with background'}/>
      <Guide x={center} y={top} u={center} v={bottom} color={blue} width={1.5}/>
      <Dot x={center} y={Y(point)} c={blue} r={4.7}/>
      <path d={`M${u} ${Y(a.average)}H${v}`} stroke={ochre} strokeWidth={3.3}
        {...spot('mean',zh?'时间窗内的平均值':'Gate average','line')}/>
      <Dot x={center} y={Y(a.average)} c={ochre} r={5.5} open/>
    </>}
    <path d={`M${center} ${bottom-3}l-8 12h16Z`} fill={blue} stroke={paper} strokeWidth={1.6}/>
    <Drag cx={center} cy={bottom} r={21} control="delay" label={delLabel} value={x=>(x-X(0))*12/w}/>
    <Drag cx={v} cy={top-12} r={20} control="gate" label={widthLabel} value={x=>2*Math.max(0,x-center)*12/w}/>
    <Txt x={compact?96:371} y={valueY} w={compact?174:163} size={17} bold c={blue} id="point"
      text={(zh?'点值 ':'Point ')+(waiting?'?':fmt(point,4))}/>
    <Txt x={compact?292:547} y={valueY} w={compact?192:170} size={17} bold c={ochre} id="output"
      text={(zh?'窗平均 ':'Gate mean ')+(waiting?'?':fmt(a.average,4))}/>
    <VerticalGuess x={center} y={top} h={bottom-top} zero={bottom} unit={-(bottom-top)/2} value={a.average}/>
  </>
}
