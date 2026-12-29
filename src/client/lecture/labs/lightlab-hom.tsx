import {fmt} from '../../../model/lecture/labs/lab-kit.js'
import {envelope,hom} from '../../../model/lecture/labs/lightlab-hom.js'
import {percent} from '../../../model/lecture/labs/lightlab-series.js'
import {blue,Drag,faint,Guide,muted,paper,poly,seq,spot,teal,useMark,waitingForMark,type SceneProps} from './paper.js'
import {Dot,ochre,Pick,print,Trace,Txt} from './p18-ink.js'
import {VerticalGuess} from './drive-paper.js'
import {Detector,NextShot,Source,Splitter} from './lightlab-bench.js'

type Reading=ReturnType<typeof hom>
type Setup={a:Reading;zh:boolean}

function Analyzer({a,zh}:Setup){
  const theta=a.angle*Math.PI/180,x=25*Math.cos(theta),y=-25*Math.sin(theta)
  return <g>
    <circle r={25} stroke={print} strokeWidth={1.4} fill={paper}/>
    {seq(12).map(i=><path key={i} d="M21 0h4" stroke={print} strokeWidth={1.5} transform={`rotate(${i*30})`}/>)}
    <path d="M-21 0H21" stroke={blue} strokeDasharray="3 4" strokeWidth={2.4}/>
    <path d={`M${-x} ${-y}L${x} ${y}`} stroke={ochre} strokeWidth={2.8}/>
    <Dot x={x} y={y} c={ochre} r={6.8}/>
    <Dot x={0} y={0} c={print} r={3.8}/>
    <Txt x={0} y={44} w={82} size={17} c={ochre} text={'θ '+fmt(a.angle)+'°'} id="angle"/>
    <Drag cx={x} cy={y} control="angle" r={19} label={zh?'两光子的线偏振夹角':'Polarization angle'}
      value={(x,y)=>Math.atan2(Math.max(0,-y),Math.max(0,x))*180/Math.PI}/>
  </g>
}
function TwoInputs({a,zh,uid,waiting}:{uid:string;waiting:boolean}&Setup){
  const c=a.last,d=c===undefined?undefined:2-c
  return <g>
    <path d="M-57 0H0" stroke={blue} strokeWidth={2.5}/>
    <path d="M0 -53V0" stroke={ochre} strokeWidth={2.5}/>
    <path d="M-35 0l-8-5v10Z" fill={blue}/>
    <path d="M0 -29l-5-8h10Z" fill={ochre}/>
    <path d="M57 0H0V53" stroke={teal} strokeWidth={2.2} fill="none"/>
    <g transform="translate(-57 0)"><Source id={uid+'-a'} label={zh?'第一路单光子':'Photon in port A'}/></g>
    <g transform="translate(0 -53) rotate(90)"><Source id={uid+'-b'} label={zh?'第二路单光子':'Photon in port B'}/></g>
    <Splitter id={uid+'-bs'} label={zh?'无损分束器':'Lossless splitter'}/>
    <g transform="translate(57 0)"><Detector id={uid+'-c'} label={zh?'C 口光子数':'Count at C'} on={!!c}/></g>
    <g transform="translate(0 53) rotate(90)"><Detector id={uid+'-d'} label={zh?'D 口光子数':'Count at D'} on={!!d}/></g>
    <g transform="translate(-70 -67)"><Analyzer a={a} zh={zh}/></g>
    <Txt x={71} y={-79} w={91} text={'R '+fmt(a.R*100)+'%'} bold size={17} c={print} id="ratio"/>
    {[50,70].map((v,i)=><Pick key={i} x={46+49*i} y={-48} w={48} text={v+'%'} size={15.5} control="reflect" value={v}
      active={a.R*100===v}/>)}
    <Txt x={75} y={44} w={80} text={'C  '+(c??(waiting?'?':'—'))} c={c?ochre:print} bold id="c" size={20}/>
    <Txt x={75} y={80} w={80} text={'D  '+(d??(waiting?'?':'—'))} c={d?ochre:print} bold id="d" size={20}/>
    <Txt x={-66} y={55} w={78} text={zh?'本次':'Shot'} c={muted} size={17}/>
    <Txt x={-66} y={80} w={82} text={a.k?'#'+a.k:'—'} bold c={print} size={19}/>
  </g>
}

// 两个入射模式共用一条到达时间轴，峰高归一。只随时延平移，独立于输出抽样。
function Packets({a,zh,x,y,w,h}:Setup&{x:number;y:number;w:number;h:number}){
  const X=(v:number)=>x+w*(v+8)/16,peak=X(a.delay)
  return <g {...spot('packets',zh?'两波包的相对到达时间密度':'Relative arrival-time densities')}>
    <path d={`M${x} ${y}h${w}`} stroke={muted} strokeWidth={1.2}/>
    {[-6,0,6].map(v=><g key={v}>
      <path d={`M${X(v)} ${y}v4`} stroke={muted} strokeWidth={1.2}/>
      <Txt x={X(v)} y={y+21} w={43} size={14} c={muted} text={String(v)}/>
    </g>)}
    <Txt x={x+w} y={y+21} w={25} size={14} text="ps" c={muted}/>
    {[0,a.delay].map((d,i)=>{
      const line=poly(144,f=>[x+w*f,y-h*envelope(f*16-8-d,a.sigma)]),c=i?ochre:blue
      return <g key={i}>
        <polygon points={`${x},${y} ${line} ${x+w},${y}`} fill={c} fillOpacity={.11}/>
        <Trace points={line} c={c} width={i?2.5:3.4} dash={i?'4 4':undefined}/>
      </g>
    })}
    <Dot x={peak} y={y-h} r={6.8} c={ochre}/>
    <Drag cx={peak} cy={y-h} r={21} control="delay" label={zh?'金色波包相对延时':'Gold packet delay'} value={px=>(px-X(0))*16/w}/>
  </g>
}

export function LightHOM({p,t,zh,compact,uid}:SceneProps){
  const mark=useMark(),waiting=waitingForMark(mark),a=hom(p,waiting?0:t)
  const left=compact?58:319,w=compact?314:291,top=compact?232:88,bottom=compact?354:226
  const X=(d:number)=>left+w*(d+6)/12,Y=(q:number)=>bottom-(bottom-top)*q,center=X(a.delay)
  return <>
    <g transform={compact?'translate(100 97) scale(.84)':'translate(132 119)'}>
      <TwoInputs a={a} zh={zh} uid={uid} waiting={waiting}/>
    </g>
    <Packets a={a} zh={zh} x={compact?210:17} y={compact?78:284} w={compact?172:226} h={compact?35:45}/>
    <Txt x={compact?300:367} y={compact?20:24} w={compact?179:155} text={`τ = ${fmt(a.delay)} ps`} c={ochre} id="delay" size={17}/>
    <Txt x={compact?300:552} y={compact?126:24} w={compact?185:161} text={`σ = ${fmt(a.sigma)} ps`} c={muted} size={16}/>
    <NextShot x={compact?300:554} y={compact?157:51} k={a.k} zh={zh} w={123}/>
    <Txt x={compact?106:383} y={compact?204:58} w={compact?199:195} size={17} c={blue} bold id="output"
      text={'P(1, 1) = '+(waiting?'?':percent(a.split))}/>
    <Txt x={compact?304:460} y={compact?204:292} w={compact?184:308} size={compact?15.5:17} c={ochre} id="frequency"
      text={a.k?`${compact?'':zh?'符合 ':'Splits '}${a.counts[1]} / ${a.k} · ${percent(a.rate!)}`:zh?'符合频率 —':'Observed —'}/>
    {[0,.25,.5,.75,1].map(v=><g key={v}>
      <Guide x={left} y={Y(v)} u={left+w} v={Y(v)} color={v?faint:muted} dash={!!v} width={1.1}/>
      <Txt x={left-6} y={Y(v)+5} w={48} align="end" text={v*100+'%'} c={muted} size={14.5}/>
    </g>)}
    {[-6,-4,-2,0,2,4,6].map(v=><g key={v}>
      <path d={`M${X(v)} ${bottom}v5`} stroke={muted}/>
      <Txt x={X(v)} y={bottom+24} w={33} text={String(v)} size={15} c={muted}/>
    </g>)}
    <Txt x={left+w+13} y={bottom+5} w={23} text="ps" c={muted} size={14}/>
    {!waiting&&<>
      <Guide x={left} y={Y(a.baseline)} u={left+w} v={Y(a.baseline)} color={muted} width={1.7}/>
      <Trace points={poly(192,u=>[left+u*w,Y(a.at(12*u-6).split)])} c={blue} width={3}
        id="curve" name={zh?'双光子符合谷':'Coincidence dip'}/>
      <Guide x={center} y={top} u={center} v={bottom} color={ochre}/>
      <Dot x={center} y={Y(a.split)} c={ochre} r={6.8} id="coincidence" name={'P(1,1) = '+percent(a.split)}/>
      <Drag cx={center} cy={Y(a.split)} control="delay" label={zh?'符合曲线上的延时':'Delay on the dip'} r={22}
        value={x=>(x-X(0))*12/w}/>
    </>}
    <VerticalGuess x={center} y={top} h={bottom-top} zero={bottom} unit={-(bottom-top)/100} value={100*a.split}/>
  </>
}
