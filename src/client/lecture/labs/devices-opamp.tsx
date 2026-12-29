import {amplifier,ampRegion} from '../../../model/lecture/labs/devices-opamp.js'
import {fmt} from '../../../model/lecture/labs/lab-kit.js'
import {Arrow,Drag,Guide,Pin,blue,muted,spot,teal,warm,useMark,waitingForMark,type SceneProps} from './paper.js'
import {Label} from './step-paper.js'
import {axes,Axes,Ground,Junction,layout,navy,Prediction,Resistor,sky,SourcePin,voltage,Wire,type Layout} from './devices-paper.js'

type Amp=ReturnType<typeof amplifier>
function Circuit({a,w,zh,hide}:{a:Amp;w:number;zh:boolean;hide:boolean}){
  const pin=23,neg=.312*w,base=.414*w,tip=.68*w,out=w*.803,end=w-19
  const hi=56,lo=109,y=82.5,loop=152,xg=(pin+neg)/2,xf=(neg+out)/2
  const fg=hide?navy:a.clipped?warm:teal,source='V+ = '+voltage(a.vin),rf=`Rf ${a.rf} kΩ`,rg=`Rg ${a.rg} kΩ`
  return <g>
    <Label x={w*.678} y={21} width={w*.60} text={(zh?'输出范围 ±':'Swing ±')+a.limit+' V'} tone={muted} size={17} id="limit"/>
    <Wire d={`M${pin} ${hi}H${base}`} tone={blue}/>
    <SourcePin x={pin} y={hi} word={source} hide={hide} keyName="vin" span={8} value={a.vin}/>
    <Label x={w*.224} y={32} width={w*.36} size={18} strong tone={blue} text={source} id="plus"/>
    <path d={`M${base} 30L${tip} ${y}L${base} 135Z`} fill={sky} stroke={navy} strokeWidth={2.6} strokeLinejoin="round"/>
    <Wire d={`M${base+10} ${hi}h14m-7 -7v14M${base+10} ${lo}h14`} width={2.5}/>
    <Wire d={`M${tip} ${y}H${end}M${out} ${y}V${loop}H${pin}M${neg} ${loop}V${lo}H${base}`}/>
    <Junction x={neg} y={loop}/><Junction x={out} y={y}/>
    <Ground x={pin} y={loop}/>
    <Pin x={end} y={y} color={fg} r={5.5} outline id="outputPort" word={zh?'输出端':'Output port'}/>
    <Label x={w*.817} y={y-21} width={w*.35} text={hide?'Vo = ?':'Vo = '+voltage(a.output)} size={19} strong tone={fg} id="output"/>
    <Label x={w*.208} y={lo-10} width={w*.39} text={hide?'V− = ?':'V− = '+voltage(a.minus)} size={18} tone={navy} strong id="minus"/>
    <Resistor x={xg} y={loop} w={45} name="rg" label={rg} setting={a.rg} min={5} max={20} hide={hide}/>
    <Resistor x={xf} y={loop} w={62} name="rf" label={rf} setting={a.rf} min={1} max={40} hide={hide}/>
    <Label x={xg+5} y={187} text={rg} width={w*.327} size={17} id="rgValue"/>
    <Label x={xf} y={187} text={rf} width={w*.42} size={17} id="rfValue"/>
    {!hide&&!!a.output&&<g {...spot('current',(zh?'输出向分压支路 ':'From output ')+fmt(a.current,4)+' mA')}>
      <Arrow x1={out} x2={out} y1={a.output>0?y+8:loop-2} y2={a.output>0?loop-2:y+8} color={teal}/>
      <Arrow x1={a.output>0?xf-36:neg+7} x2={a.output>0?neg+7:xf-36} y1={loop} y2={loop} color={teal}/>
      <Arrow x1={a.output>0?neg-5:xg+24} x2={a.output>0?xg+24:neg-5} y1={loop} y2={loop} color={teal}/>
    </g>}
  </g>
}

function Transfer({a,box,zh,bound}:{a:Amp;box:Layout;zh:boolean;bound:number}){
  const mark=useMark(),hide=waitingForMark(mark)
  const range=mark?12:1.6*bound,axis=axes(box,-4,4,-range,range),{X,Y,l,r,u,b}=axis
  const {gain,limit,knee,vin,output}=a,x=X(vin),y=Y(output),c=a.clipped?warm:teal
  const q=Math.min(knee,4),end=Math.min(range/gain,4),tick=mark?12:bound
  const title=hide?mark?.choice?'Vo = ?':zh?'标出输出电压':'Mark Vo':'G = 1 + Rf/Rg = '+fmt(gain)
  return <g>
    <Guide x={X(0)} u={X(0)} y={u} v={b} color={muted} width={1.1}/>
    <Axes axis={axis} xTicks={[-4,-2,2,4]} yTicks={[-tick,0,tick]} xTitle="Vin (V)" yTitle="Vo (V)" subtitle={title}/>
    <Guide x={x} u={x} y={u} v={b} color={blue}/>
    {!hide&&<>
      {knee<4&&[-1,1].map(sign=><g key={sign}>
        <path d={`M${X(sign*knee)} ${Y(sign*limit)}H${X(sign*4)}`} fill="none" stroke={warm} strokeWidth={3.4}/>
        <Guide x={X(sign*knee)} y={Y(sign*limit)} u={X(sign*end)} v={Y(sign*end*gain)} color={muted} width={2.2}/>
        <circle r={3.8} cx={X(sign*knee)} cy={Y(sign*limit)} fill={warm}/>
      </g>)}
      <Wire d={`M${X(-q)} ${Y(-q*gain)}L${X(q)} ${Y(q*gain)}`} tone={teal} width={3.4}/>
      <Guide x={l} y={y} u={x} v={y} color={c} width={1.5}/>
      <Pin x={x} y={y} id="operating" word={`Vin ${voltage(vin)} → Vo ${voltage(output)}`} color={c} r={6.8}/>
      {!mark&&<Drag cx={Math.min(r-1,x)} cy={y} r={20} control="vin" at="end" fixed value={axis.value} label={zh?'曲线上的输入':'Input on curve'}/>}
    </>}
    <Prediction axis={axis} x={x} value={output}/>
  </g>
}

export function OpAmp(props:SceneProps){
  const {p,t,zh,counterpart}=props,box=layout(props),{cw,w,h,dy}=box
  const mark=useMark(),hide=waitingForMark(mark),a=amplifier(p,hide?6:t)
  const estimate=zh?`线性外推 ${voltage(a.linear)}`:`Estimate ${voltage(a.linear)}`
  return <g>
    <g transform={`translate(0 ${dy})`}><Circuit a={a} w={cw} zh={zh} hide={hide}/></g>
    <Transfer a={a} box={box} zh={zh} bound={Math.max(a.limit,counterpart?.limit??0)}/>
    {hide?<Label x={w/2} y={h-11} width={w-15} text={mark?.choice?(zh?'蓝线对应这个输入电压':'Blue line · given input'):zh?'在蓝色竖线上标出你的预测':'Place your mark on the blue vertical line'} size={17} tone={blue}/>:
      <g>
        <Label x={w*.25} y={h-11} width={w*.47} text={estimate} size={18} id="target"/>
        <Label x={w*.752} y={h-11} width={w*.47} text={ampRegion(a,zh)+' · ΔV '+voltage(a.error)} size={18}
          tone={a.clipped?warm:teal} id="error" strong/>
      </g>}
  </g>
}
