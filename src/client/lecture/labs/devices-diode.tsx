import {currentScale,diodeLoad,readCurrent} from '../../../model/lecture/labs/devices-diode.js'
import {fmt} from '../../../model/lecture/labs/lab-kit.js'
import {Arrow,Drag,Guide,Pin,PlaceOnAxis,Tag,blue,muted,paper,poly,spot,teal,warm,useMark,waitingForMark,type SceneProps} from './paper.js'
import {Label,Tap} from './step-paper.js'
import {axes,Axes,Ground,Junction,layout,navy,Resistor,sky,voltage,Wire,type Layout} from './devices-paper.js'

type Load=ReturnType<typeof diodeLoad>
function Loop({a,w,zh,hide,sat,trying}:{a:Load;w:number;zh:boolean;hide:boolean;sat:number;trying:boolean}){
  const left=.137*w,right=.724*w,top=46,bottom=157,mid=101.5,r=(left+right)/2
  const label=`R ${fmt(a.r)} kΩ`,on=!hide&&a.current>0,tone=on?teal:navy
  return <g>
    <Label x={left} y={19} width={w*.27} text={'Vs '+voltage(a.supply)} size={17} strong tone={blue} id="supply"/>
    <Label x={r} y={19} width={w*.309} text={label} size={17} id="resistance"/>
    <Label x={w*.802} y={19} width={w*.37} text={`Is ${sat} pA`} size={17} tone={trying?blue:muted} id="isat"/>
    {trying&&<>
      <Guide x={w*.76} y={26} u={w*.84} v={26} dash={false} color={blue} width={2.3}/>
      <Tap x={w*.802} y={17} w={w*.33} h={32} control="isat" value={sat===1?100:1} at="keep"
        label={`Is ${sat===1?100:1} pA`}/>
    </>}
    <Wire d={`M${left} ${mid-23}V${top}H${right}V${mid-14}M${right} ${mid+14}V${bottom}H${left}V${mid+23}`}/>
    <Ground x={left} y={bottom}/><Junction x={left} y={bottom}/>
    <g {...spot('battery',(zh?'直流电源 ':'DC supply ')+voltage(a.supply))}>
      <circle cx={left} cy={mid} r={23} stroke={blue} strokeWidth={2.5} fill={sky}/>
      <Wire d={`M${left-7} ${mid-9}h14m-7 -7v14M${left-7} ${mid+10}h14`} tone={blue}/>
      {trying&&<>
        <Wire d={`M${left-38} ${mid-7}l5 -5 5 5M${left-38} ${mid+7}l5 5 5 -5`} tone={blue} width={2}/>
        <Drag cx={left} cy={mid} r={25} control="supply" at="end" fixed value={(_,y)=>a.supply+(mid-y)*8/150}/>
      </>}
    </g>
    <Resistor x={r} y={top} w={66} name="r" label={label} setting={a.r} min={.2} max={5} hide={hide}/>
    <Label x={r} y={88} width={w*.364} text={hide?'VR = ?':'VR '+voltage(a.vr)} size={17} tone={blue} id="vr"/>
    <g {...spot('diode',zh?'D · 阳极 A 在上，阴极 K 在下':'D · anode A above, cathode K below')}>
      <path d={`M${right-15} ${mid-14}h30l-15 28Z`} stroke={navy} strokeWidth={2} fill={on?warm:paper} strokeLinejoin="round"/>
      <Wire d={`M${right-16} ${mid+14}h32`} width={3}/>
      <Tag x={right-28} y={mid-8} size={16}>A</Tag>
      <Tag x={right-28} y={mid+19} size={16}>K</Tag>
    </g>
    <Tag x={w*.868} y={mid-28} size={17} color={navy}>+ VD</Tag>
    <Label x={w*.868} y={mid+6} width={w*.25} text={hide?'? V':voltage(a.vd)} size={19} strong tone={hide?muted:warm} id="output"/>
    <Tag x={w*.868} y={mid+37} size={20} color={navy}>−</Tag>
    {on&&<g {...spot('current',readCurrent(a.current))}>
      <Arrow x1={r+40} y1={top} x2={right-7} y2={top} color={teal} width={3.2}/>
      <Arrow x1={right} x2={right} y1={top+3} y2={mid-18} color={teal} width={3.2}/>
      <Arrow x1={right-6} x2={left+10} y1={bottom} y2={bottom} color={teal} width={3.2}/>
    </g>}
    <Label x={r} y={130} width={w*.37} text={hide?'I = ?':'I '+readCurrent(a.current)} size={19} tone={tone} id="series" strong/>
  </g>
}

function LoadLine({a,box,zh,supply,upper}:{a:Load;box:Layout;zh:boolean;supply:number;upper:number}){
  const mark=useMark(),hide=waitingForMark(mark),axis=axes(box,0,.8,0,upper)
  const {X,Y,l,r,u,b,dx,dy}=axis,x=X(a.vd),y=Y(a.current),end=Math.min(.8,a.supply)
  const title=hide?mark?.choice?'VD = ?':zh?'标出 VD':'Mark VD':'Vs/R = '+readCurrent(a.supply/a.r)
  return <g>
    <Axes axis={axis} xTicks={[0,.2,.6,.8]} yTicks={[0,upper/2,upper]} xTitle="VD (V)" yTitle="I (mA)" subtitle={title} tone={blue}/>
    {!hide&&<>
      <Guide x={x} u={x} y={b} v={y} color={teal}/>
      <Guide x={l} u={x} y={y} v={y} color={teal}/>
      <polyline points={poly(200,f=>{const v=f*a.drop(upper);return [X(v),Y(a.diode(v))]})}
        strokeWidth={3.3} stroke={warm} fill="none" {...spot('junction',zh?'二极管伏安曲线':'Diode characteristic')}/>
      <path d={`M${l} ${Y(a.load(0))}L${X(end)} ${Y(a.load(end))}`}
        stroke={blue} strokeWidth={3.3} fill="none" {...spot('resistanceLine',zh?'电阻负载线':'Resistor load line')}/>
      <Pin x={x} y={y} id="operating" word={`VD ${voltage(a.vd)} · ${readCurrent(a.current)}`} color={teal} r={7}/>
      {!mark&&supply>0&&<Drag cx={x} cy={y} r={20} control="time" fixed label={zh?'沿二极管曲线回看':'Scrub along diode curve'}
        value={(_,py)=>{const i=Math.max(0,(b-py)/dy);return 6*(a.drop(i)+a.r*i)/supply}}/>}
    </>}
    {mark?.value!==undefined&&<g {...spot('guess',mark.describe(mark.value))}>
      <Guide x={X(mark.value)} u={X(mark.value)} y={u} v={b} color={blue} width={2}/>
      <circle data-mark="" cx={X(mark.value)} cy={b} r={9} stroke={blue} strokeWidth={2.5} fill="none" strokeDasharray="4 4"/>
    </g>}
    {mark?.phase==='done'&&<path d={`M${x} ${b+1}l-7 8h14Z`} fill={teal} data-answer=""/>}
    <PlaceOnAxis x={l-9} y={u-10} width={r-l+18} height={b-u+20} zero={l} unit={dx}/>
  </g>
}

export function DiodeLoad(props:SceneProps){
  const {p,t,zh,counterpart}=props,box=layout(props),{cw,w,h,dy}=box,mark=useMark(),hide=waitingForMark(mark)
  const a=diodeLoad(p,hide?6:t),upper=Math.max(currentScale(p),counterpart?currentScale(counterpart):0)
  const sum=`${voltage(a.supply)} ≈ ${voltage(a.vr)} + ${voltage(a.vd)}`
  return <g>
    <g transform={`translate(0 ${dy})`}><Loop a={a} w={cw} zh={zh} hide={hide} sat={p.isat!} trying={!!props.trying}/></g>
    <LoadLine a={a} box={box} zh={zh} upper={upper} supply={p.supply!}/>
    <Label x={w/2} y={h-11} width={w-20} size={18} strong text={hide?mark?.choice?'Vs = VR + VD':zh?'沿横轴标出二极管电压':'Mark the diode drop on the horizontal axis':sum} id="loop" tone={hide?blue:navy}/>
  </g>
}
