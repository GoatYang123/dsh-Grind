import {scopeEnd,switchedRC} from '../../../model/lecture/labs/waves-switch.js'
import {capacitor,rcTime} from '../../../model/lecture/labs/electric.js'
import {digits,niceTop} from '../../../model/lecture/physics/controls.js'
import {Drag,PlaceOnAxis,useMark,waitingForMark,blue,warm,teal,ink,muted,faint,paper,spot,Arrow,Guide,seq,type SceneProps} from './paper.js'
import {Tap} from './step-paper.js'
import {Dot,Txt,Trace,ochre,print} from './p18-ink.js'

const unit=(x:number,u:string,n=4)=>digits(x,n)+' '+u
function Switch({p,t,zh,compact,trying}:SceneProps){
  const a=switchedRC(p,t),hide=waitingForMark(useMark())
  const b=a.after&&!hide,current=hide?0:a.current
  const pathA=b?muted:print,pathB=b?print:muted
  const cut=zh?'点刀闸，此刻换到 B':'Tap to switch to B now'
  return <g transform={compact?'translate(2 3)':'translate(12 12) scale(1.07)'} strokeLinejoin="round" strokeLinecap="round">
    <g fill="none" strokeWidth={2.2}>
      <g stroke={pathA} {...spot('charge',zh?'电源和充电电阻':'Source and charging resistor')}>
        <path d="M23 64V32H62M105 32H133M23 82V127H46"/>
        <rect x={62} y={25} width={43} height={14} fill={paper}/>
        <path d="M8 64H38M16 82H30" strokeWidth={3.6}/>
      </g>
      <g stroke={pathB} {...spot('discharge',zh?'放电电阻':'Discharge resistor')}>
        <path d="M133 94H105M62 94H46V127"/>
        <rect x={62} y={87} width={43} height={14} fill={paper}/>
      </g>
      <path d="M46 127H206V98M206 83V63H169" stroke={print}/>
      <circle cx={46} cy={127} r={3.4} fill={print}/>
      <g {...spot('switch',zh?'单刀双掷开关':'Two-way switch')}>
        {trying&&!b&&<circle cx={151} cy={63} r={29} fill={ochre} fillOpacity={.08} stroke={ochre} strokeDasharray="3 6" strokeWidth={1.2}/>}
        <path d={b?'M169 63L133 94':'M169 63L133 32'} stroke={ochre} strokeWidth={4.4}/>
        {[[133,32],[133,94],[169,63]].map(([x,y],j)=><circle key={j} cx={x} cy={y} r={4.4}
          stroke={print} fill={j===Number(b)||j===2?ochre:paper}/>)}
      </g>
      <g {...spot('capacitor',zh?'电容上正下负':'Capacitor, positive at the top')}>
        <rect x={184} width={44} y={83} height={15} fill={blue} fillOpacity={.1}/>
        <rect x={184} width={hide||!p.volts?0:44*a.voltage/p.volts} y={83} height={15} fill={blue} fillOpacity={.45}/>
        <path d="M184 83H228M184 98H228" stroke={blue} strokeWidth={4.4}/>
      </g>
    </g>
    <Txt x={24} y={20} w={46} text={unit(p.volts!,'V')} bold/>
    <Txt x={12} y={58} w={17} text="+" c={pathA}/>
    <Txt x={82} y={17} w={85} text={'R₁ '+unit(p.r!,'Ω')} c={pathA}/>
    <Txt x={82} y={77} w={85} text={'R₂ '+unit(p.rd!,'Ω')} c={pathB}/>
    <Txt x={134} y={20} w={20} text="A" c={pathA} bold={!b}/>
    <Txt x={134} y={117} w={20} text="B" c={pathB} bold={b}/>
    <Txt x={187} y={25} w={80} text={unit(p.cap!,'µF')} c={blue}/>
    <Txt x={219} y={77} w={18} text="+" c={blue} bold/>
    <Txt x={222} y={119} w={18} text="−" c={blue} bold/>
    {current!==0&&<Arrow x1={current>0?176:205} x2={current>0?205:176} y1={52} y2={52} color={warm} width={2.7}/>}
    {/* 已接 B 时不再用当前时间改写旧换路点。另开一轮才把电容复位，留足 4 s 手动拨闸。 */}
    {trying&&b&&<>
      <Txt x={82} y={58} w={75} text={zh?'再充电':'Recharge'} c={ochre} size={15} bold/>
      <path d={zh?'M59 61H105':'M51 61H113'} stroke={ochre} strokeWidth={1.6}/>
    </>}
    {!hide&&(!b||trying)&&<Tap x={b?82:151} y={b?53:63} w={b?79:62} h={b?29:68} control="cut"
      value={b?scopeEnd:t} label={b?(zh?'再充电，重新从零开始':'Recharge from zero in a new run'):cut} at={b?'start':'keep'}/>}
  </g>
}

// 采样向每段起点加密。两段各自有准确端点，电流断口永远不跨段连线。
function traceTimes(start:number,end:number,tau:number,t:number){
  const times=seq(81).map(i=>start+Math.min(end-start,20*tau)*(i/80)**2)
  if(t>start&&t<end)times.push(t)
  times.push(end)
  return times.sort((a,b)=>a-b)
}

export function RCSwitch(props:SceneProps){
  const {p,t,zh,compact,counterpart}=props
  const m=useMark(),hide=waitingForMark(m),a=switchedRC(p,t),cut=p.cut!
  const x=compact?58:323,right=compact?377:617,top=compact?183:55,base=compact?259:147
  const mid=compact?319:218,h=compact?43:52,bottom=compact?373:284
  const V=Math.max(p.volts!,counterpart?.volts??0)||1
  const limit=(q:typeof p)=>1000*q.volts!/Math.min(q.r!,q.rd!)
  const I=niceTop(Math.max(limit(p),counterpart?limit(counterpart):0))
  const X=(s:number)=>x+(right-x)*s/scopeEnd,U=(v:number)=>base-v*(base-top)/V,J=(i:number)=>mid-i*h/I
  const time=(px:number)=>scopeEnd*(px-x)/(right-x)
  const sx=X(cut),now=X(t),info=compact?314:134,w=compact?155:250
  const readings=compact?[23,52,81,108,132]:[185,216,245,273,300]
  const y=top-22,answer=m?.phase==='done'
  const charge={...p,mode:0},release={...p,mode:1,volts:a.held,r:p.rd!}
  const parts=hide?[]:[{q:charge,start:0,end:cut},{q:release,start:cut,end:scopeEnd}].filter(u=>u.end>u.start)
    .map(({q,start,end})=>traceTimes(start,end,rcTime(q),t).map(s=>({x:X(s),...capacitor(q,s-start)})))
  const onSwitch=zh?'换路':'Switch',vword=zh?'电容电压':'Capacitor voltage',iword=zh?'流入上板的电流':'Current into top plate'
  const transition=zh?'换路前 → 换路后':'Before → after'
  return <g>
    <Switch {...props}/>
    <Txt x={info} y={readings[0]!} w={w} text={'t = '+unit(hide?0:t,'s',5)} c={print} bold id="clock"/>
    <Txt x={info} y={readings[1]!} w={w} text={(zh?'电压 ':'Voltage ')+(hide?'? V':unit(a.voltage,'V'))} size={21} c={blue} bold id="v" word={vword}/>
    <Txt x={info} y={readings[2]!} w={w} text={(zh?'电流 ':'Current ')+(hide?'? mA':unit(a.current,'mA'))} size={20} c={warm} bold id="i" word={iword}/>
    <Txt x={info} y={readings[3]!} w={w} text={hide?(zh?'初始未充电':'Initially empty'):transition} c={muted} size={16}/>
    <Txt x={info} y={readings[4]!} w={w} text={hide?(zh?'A 充电 → B 放电':'A charge → B discharge'):
      (cut?digits(a.before,4)+' → ':'')+unit(a.right,'mA')} c={hide?ink:warm} bold id="right" word={transition}/>
    <Txt x={(x+right)/2} y={y-2} w={right-x} c={ochre} bold
      text={onSwitch+'  '+unit(cut,'s',5)} id="switch-time"/>
    {seq(5).map(i=><g key={i}>
      <Guide x={X(i)} y={top} u={X(i)} v={bottom} color={faint} dash={false} width={1}/>
      <Txt x={X(i)} y={bottom+21} w={42} text={i===4?'4 s':String(i)} c={muted} size={16}/>
    </g>)}
    {[0,.5,1].map(f=><g key={f}>
      <Guide x={x} y={U(f*V)} u={right} v={U(f*V)} color={f?faint:muted} dash={f===.5}/>
      <Txt x={x-8} y={U(f*V)+5} w={49} align="end" text={digits(f*V)+(f===1?' V':'')} c={blue} size={16}/>
    </g>)}
    <Guide x={x} y={top} u={x} v={base} color={blue} width={2.3} dash={false}/>
    {!hide&&[-1,0,1].map(f=><g key={f}>
      <Guide x={x} y={J(f*I)} u={right} v={J(f*I)} color={f?faint:muted} dash={false}/>
      <Txt x={x-8} y={J(f*I)+5} w={49} align="end" text={digits(f*I)+(f===1?' mA':'')} c={warm} size={16}/>
    </g>)}
    {!hide&&<Guide x={x} y={mid-h} u={x} v={mid+h} color={warm} width={2.3} dash={false}/>}
    <Guide x={sx} y={top-9} u={sx} v={hide?base:bottom} color={ochre} width={2}/>
    <path d={`M${sx} ${top-17}l8 8-8 8-8-8Z`} fill={ochre} stroke={paper} strokeWidth={1.5}/>
    {!hide&&<>
      {parts.map((points,i)=><g key={i}>
        <Trace points={points.map(d=>d.x+','+U(d.voltage)).join(' ')} c={blue} id="voltage" name={vword}/>
        <Trace points={points.map(d=>d.x+','+J(1000*d.current)).join(' ')} c={warm} id="current" name={iword}/>
      </g>)}
      {Math.abs(now-sx)>2&&<Guide x={now} y={top} u={now} v={bottom} color={print} width={1.5} dash={false}/>}
      {cut>0&&<Dot x={sx} y={J(a.before)} r={5.2} c={warm} open id="before" name={zh?'换路前':'Just before'}/>}
      <Dot x={sx} y={J(a.right)} r={5} c={warm} id="after" name={zh?'换路后':'Just after'}/>
      <Dot x={sx} y={U(a.held)} c={blue} open r={5.4} id="edge" name={zh?'换路电压':'Voltage at switch'}/>
      <Dot x={now} y={U(a.voltage)} r={5.6} c={blue}/>
      <Dot x={now} y={J(a.current)} r={5.6} c={warm}/>
      <Guide x={x} y={bottom} u={right} v={bottom} color={muted} dash={false}/>
      <Dot x={now} y={bottom} r={7.5} c={print}/>
      <Drag control="cut" cx={sx} cy={top-9} r={23} value={time} fixed/>
      <Drag control="time" cx={now} cy={bottom} r={24} value={px=>Math.abs(px-sx)<=3?cut:time(px)} fixed/>
    </>}
    {hide&&<>
      <Txt x={(x+right)/2} y={mid-10} w={right-x} bold c={blue} text={m?.choice?(zh?'上图是电容电压':'Top plot · capacitor voltage'):zh?'在上图标出刚换路时的电压':'Mark the voltage on the upper plot'}/>
      <Txt x={(x+right)/2} y={mid+18} w={right-x} c={muted} text={m?.choice?(zh?'竖线是换路时刻':'Vertical line · switch time'):zh?'点按或上下拖动 · 也可用方向键':'Tap, drag vertically or use ↑ ↓'}/>
      <PlaceOnAxis vertical x={x-5} y={top-8} width={right-x+21} height={base-top+16} zero={base} unit={(top-base)/V}/>
    </>}
    {m?.value!==undefined&&<g data-mark="" pointerEvents="none">
      <Guide x={x} y={U(m.value)} u={right} v={U(m.value)} color={teal} width={2}/>
      <Dot x={sx} y={U(m.value)} open r={8.5} c={teal}/>
    </g>}
    {answer&&<circle data-answer="" cx={sx} cy={U(a.held)} r={5.4} fill={blue} stroke={paper} strokeWidth={1.5}/>}
  </g>
}
