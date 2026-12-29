import {useMemo} from 'react'
import {inverter,regionName,transfer} from '../../../model/lecture/labs/devices-cmos.js'
import {fmt,type Params} from '../../../model/lecture/labs/lab-kit.js'
import {Arrow,Drag,Guide,Pin,Tag,blue,muted,paper,spot,teal,useMark,waitingForMark,warm,type SceneProps} from './paper.js'
import {Label,Tap} from './step-paper.js'
import {axes,Axes,Ground,Junction,layout,navy,Prediction,SourcePin,voltage,Wire,type Layout} from './devices-paper.js'

type State=ReturnType<typeof inverter>
function Mos({w,upper,region,gate,threshold,zh,hide}:{
  w:number;upper:boolean;region:State['pmos'];gate:number;threshold:number;zh:boolean;hide:boolean
}){
  const x=w*.45,c=x-16,y=upper?58:134,bus=w*.238,off=region==='off'
  const tint=hide?navy:off?muted:teal,name=upper?'pMOS':'nMOS',v=upper?'VSG':'VGS'
  const desc=hide?name:name+' · '+regionName(region,zh)
  const sign=fmt(gate)===fmt(threshold)?Math.abs(gate-threshold)<2e-15?'=':'≈':off?'<':'>'
  const test=hide?(upper?'|Vtp| ':'Vtn ')+voltage(threshold):`${v}  ${fmt(gate)} ${sign} ${fmt(threshold)} V`
  return <g>
    <g {...spot(upper?'pChannel':'nChannel',desc)}>
      <Wire d={`M${x} ${y-14}H${c}M${c} ${y+14}H${x}`} tone={tint}/>
      <Guide x={c} u={c} y={y-16} v={y+16} dash={!hide&&off} color={tint} width={!hide&&!off?5:3}/>
      <Wire d={`M${c-10} ${y-16}v32M${bus} ${y}H${c-(upper?20:10)}`} tone={blue}/>
      {upper&&<circle cx={c-15} cy={y} r={5} fill={paper} stroke={blue} strokeWidth={2.1}/>}
    </g>
    <Label x={w*.735} y={upper?28:177} width={w*.5} text={desc} size={18} strong tone={tint} id={upper?'pmos':'nmos'}/>
    <Label x={w*.735} y={upper?58:147} width={w*.5} text={test} size={16} tone={navy} id={upper?'vsg':'vgs'}/>
  </g>
}

function Gates({p,a,w,zh,hide,trying}:{p:Params;a:State;w:number;zh:boolean;hide:boolean;trying:boolean}){
  const x=w*.45,bus=w*.238,out=w*.605,y=96,left=w*.126,ratio=p.beta===1?2:1
  const color=(off:boolean)=>hide?navy:off?muted:teal
  return <g>
    <Label x={w*.3} y={19} width={w*.35} text={'VDD '+voltage(a.v)} size={17} strong id="vdd"/>
    <Wire d={`M${x-13} 28h26`}/>
    <Wire d={`M${x} 28V44M${x} 72V96`} tone={color(a.pmos==='off')}/>
    <Wire d={`M${x} 96V120M${x} 148V165`} tone={color(a.nmos==='off')}/>
    <Ground x={x} y={165}/>
    <Wire d={`M${bus} 58V134M22 ${y}H${bus}`} tone={blue}/>
    <Junction x={bus} y={y} tone={blue}/>
    <SourcePin x={22} y={y} keyName="level" word={'Vin '+voltage(a.vin)} value={100*a.vin/a.v} span={100} hide={hide}/>
    <Tag x={left} y={47} size={17} strong color={blue}>Vin</Tag>
    <Label x={left} y={70} text={voltage(a.vin)} width={w*.219} size={17} tone={blue} strong id="vin"/>
    <Label x={w*.194} y={166} text={`βp/βn = ${p.beta}`} width={w*.36} size={17} tone={trying?blue:navy} id="strength"/>
    {trying&&<>
      <Guide x={w*.127} u={w*.261} y={173} v={173} color={blue} width={2} dash={false}/>
      <Tap x={w*.194} y={161} w={w*.35} h={37} control="beta" value={ratio} at="keep" label={`βp/βn = ${ratio}`}/>
    </>}
    <Mos w={w} upper region={a.pmos} gate={a.vsg} threshold={p.vtp!} zh={zh} hide={hide}/>
    <Mos w={w} upper={false} region={a.nmos} gate={a.vin} threshold={p.vtn!} zh={zh} hide={hide}/>
    {!hide&&a.current>0&&<g {...spot('current','VDD → pMOS → nMOS → GND')}>
      <Arrow x1={x} x2={x} y1={29} y2={43} width={3.1} color={teal}/>
      <Arrow x1={x} x2={x} y1={74} y2={91} width={3.1} color={teal}/>
      <Arrow x1={x} x2={x} y1={101} y2={118} width={3.1} color={teal}/>
      <Arrow x1={x} x2={x} y1={149} y2={165} width={3.1} color={teal}/>
    </g>}
    <Wire d={`M${x} ${y}H${out}`}/><Junction x={x} y={y}/>
    <Pin x={out} y={y} id="port" word={zh?'空载输出':'Unloaded output'} r={5} color={navy} outline/>
    <Label x={w*.812} y={y+6} width={w*.35} text={hide?'Vo = ?':'Vo '+voltage(a.output)} size={19} tone={navy} strong id="output"/>
  </g>
}

// 在输入或输出变化快的区间细分，保证陡坡及翻转点也落在传输曲线上。
function samples(p:Params,vm:number){
  const v=p.vdd!,points:[number,number][]=[[0,v]]
  function add(x0:number,y0:number,x1:number,y1:number,depth:number){
    if(depth>0&&Math.max(x1-x0,y0-y1)>v/80){
      const x=(x0+x1)/2,y=transfer(p,x)
      add(x0,y0,x,y,depth-1)
      add(x,y,x1,y1,depth-1)
    }else points.push([x1,y1])
  }
  add(0,v,vm,vm,18)
  add(vm,vm,v,0,18)
  return points
}
function Curve({a,p,box,zh,bound}:{a:State;p:Params;box:Layout;zh:boolean;bound:number}){
  const mark=useMark(),hide=waitingForMark(mark),axis=axes(box,0,bound,0,bound)
  const {X,Y,l,u,b}=axis,x=X(a.vin),y=Y(a.output),mx=X(a.vm)
  const {vdd,beta,vtn,vtp}=p
  const line=useMemo(()=>samples({vdd:vdd!,beta:beta!,vtn:vtn!,vtp:vtp!},a.vm),[vdd,beta,vtn,vtp,a.vm])
  const title=hide?mark?.choice?'Vo = ?':zh?'标出输出电压':'Mark Vo':'VM = '+voltage(a.vm)
  return <g>
    <Axes axis={axis} xTicks={[0,bound]} yTicks={[0,bound/2,bound]} xTitle="Vin (V)" yTitle="Vo (V)" subtitle={title} tone={navy}/>
    <Guide x={x} u={x} y={u} v={b} color={blue} width={1.7}/>
    {!hide&&<>
      <Guide x={l} y={y} u={x} v={y} color={teal}/>
      <path d={`M${l} ${Y(a.v)}H${mx}V${b}H${X(a.v)}`} stroke={warm} strokeWidth={2.7}
        strokeDasharray="6 5" fill="none" {...spot('step',zh?'逻辑阶跃近似':'Logic step approximation')}/>
      <polyline points={line.map(([i,o])=>X(i)+','+Y(o)).join(' ')} strokeWidth={3.4} stroke={teal} fill="none"
        {...spot('curve',zh?'静态传输曲线':'DC transfer curve')}/>
      <circle cx={mx} cy={Y(a.vm)} r={4} stroke={teal} fill={paper} strokeWidth={2.4} {...spot('vm','Vin = Vo = '+voltage(a.vm))}/>
      <Pin x={x} y={y} word={`Vin ${voltage(a.vin)} → Vo ${voltage(a.output)}`} id="operating" color={blue} r={7.5}/>
      {!mark&&<Drag cx={x} cy={y} r={20} control="level" at="end" fixed value={px=>100*axis.value(px)/a.v} label={zh?'曲线上的输入':'Input on curve'}/>}
    </>}
    <Prediction axis={axis} x={x} value={a.output}/>
  </g>
}

export function CmosGate(props:SceneProps){
  const {p,t,zh,counterpart}=props,box=layout(props),{cw,w,h,dy}=box,mark=useMark(),hide=waitingForMark(mark)
  const a=inverter(p,hide?6:t),step=a.logic==='trip'?(zh?'阶跃临界':'At VM · no bit'):(zh?'阶跃近似 ':'Step model ')+a.logic
  return <g>
    <g transform={`translate(0 ${dy})`}><Gates p={p} a={a} w={cw} zh={zh} hide={hide} trying={!!props.trying}/></g>
    <Curve p={p} a={a} box={box} zh={zh} bound={Math.max(a.v,counterpart?.vdd??0)}/>
    {hide?<Label x={w/2} y={h-11} width={w-20} text={mark?.choice?(zh?'蓝线对应给定的输入':'Blue line · given input'):zh?'在蓝色竖线上标出你的预测':'Place your mark on the blue vertical line'} size={17} tone={blue}/>:
      <g>
        <Label x={w*.26} y={h-11} width={w*.49} text={`IDD ${fmt(a.current,5)} mA`} size={18} tone={teal} strong id="idd"/>
        <Guide x={w*.553} u={w*.62} y={h-16} v={h-16} color={warm} width={2.6}/>
        <Label x={w*.797} y={h-11} width={w*.346} text={step} size={17} tone={warm} id="logic"/>
      </g>}
  </g>
}
