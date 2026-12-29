import {meterTop,phasor} from '../../../model/lecture/labs/waves-phasor.js'
import {digits,niceTop} from '../../../model/lecture/physics/controls.js'
import {Arrow,Drag,Guide,PlaceOnAxis,blue,faint,ink,muted,paper,seq,spot,teal,useMark,waitingForMark,warm,type SceneProps} from './paper.js'
import {Dot,Trace,Txt,ochre,print} from './p18-ink.js'
import {Tap} from './step-paper.js'
import {space} from './plot-paper.js'

type Frame=ReturnType<typeof phasor>
const colors=[ink,teal,ochre,warm,blue]
const names=['I','R','L','C','U']
const ids=['i','vr','vl','vc','v']
const volts=(v:number)=>digits(v,4)+' V'
const ms=(t:number)=>digits(1000*t,4)+' ms'
const readings=(a:Frame)=>[a.current,a.vr,a.vl,a.vc,a.source]

// 等待预测时只接表。电抗为 0 意味着旁路，图上这段就是导线。
function Meters({p,compact,zh}:SceneProps){
  const mark=useMark(),a=phasor(p,0),{w}=space(compact),d=compact?112:166,mid=w/2,y=compact?122:96,base=y+(compact?91:66)
  return <g>
    <path d={`M${mid-1.5*d} ${y}V${base}H${mid+1.5*d}V${y}`} stroke={print} strokeWidth={2.3} fill="none"/>
    {[a.ur,a.ul,a.uc].map((u,i)=>{
      const x=mid+(i-1)*d,c=colors[i+1]!,l=d/2
      return <g key={i} transform={`translate(${x} ${y})`} {...spot(ids[i+1]!,names[i+1]+' · '+volts(u))}>
        <g fill="none" stroke={print} strokeWidth={2.4}>
          {!u?<path d={`M${-l} 0H${l}`}/>:i===0?
            <><path d={`M${-l} 0H-23M23 0H${l}`}/><rect x={-23} y={-9} width={46} height={18} stroke={c}/></>:
            i===1?<><path d={`M${-l} 0H-24M24 0H${l}`}/>
              <path d="M-24 0q6 -22 12 0q6 -22 12 0q6 -22 12 0q6 -22 12 0" stroke={c}/></>:
            <><path d={`M${-l} 0H-6M6 0H${l}`}/><path d="M-6 -17V17M6 -17V17" stroke={c} strokeWidth={3.4}/></>}
          <path d={`M${-l} 0V-41H${l}V0`} stroke={muted} strokeWidth={1.5}/>
          <circle cy={-41} r={16} fill={paper} stroke={c}/>
        </g>
        <circle cx={-l} r={3.8} fill={print}/><circle cx={l} r={3.8} fill={print}/>
        <Txt x={0} y={-35} w={20} c={c} text="V" size={16} bold/>
        <Txt x={0} y={-68} w={d-6} c={c} text={volts(u)} size={21} bold/>
        <Txt x={0} y={39} w={d-6} c={c} text={names[i+1]!+(u?'':zh?' 旁路':' bypass')} size={18} bold/>
      </g>
    })}
    <g {...spot('source',zh?'交流电源':'AC source')}>
      <circle cx={mid} cy={base} r={21} stroke={blue} fill={paper} strokeWidth={2.6}/>
      <path d={`M${mid-14} ${base}q7 -16 14 0t14 0`} stroke={blue} strokeWidth={2.4} fill="none"/>
      <Txt x={mid} y={base+45} w={w-30} text={(zh?'电源有效值':'Source RMS')+'  ? V'} c={blue} size={22} bold/>
    </g>
    <Txt x={mid} y={compact?304:241} w={w-30} text={mark?.choice?(zh?'三块表都读有效值':'The three meters read RMS values'):zh?'在下方标出电源电压表读数':'Mark the source meter reading below'} c={muted}/>
  </g>
}

function Prediction({p,compact}:SceneProps){
  const m=useMark(),{w,h}=space(compact)
  if(!m)return null
  const x=33,y=h-34,d=w-x*2,max=meterTop(p),X=(v:number)=>x+d*v/max
  return <g>
    <Guide x={x} u={w-x} y={y} v={y} dash={false} color={blue} width={2.2}/>
    {seq(6).map(i=><g key={i}>
      <Guide x={X(max*i/5)} u={X(max*i/5)} y={y-6} v={y+6} color={blue} dash={false}/>
      <Txt x={X(max*i/5)} y={y+24} w={62} text={digits(max*i/5)+(i===5?' V':'')} c={blue} size={16}/>
    </g>)}
    {m.value!==undefined&&<g data-mark="">
      <Guide x={X(m.value)} y={y-16} u={X(m.value)} v={y+9} color={teal} dash={false} width={2}/>
      <Dot x={X(m.value)} y={y} c={teal} open r={8.5}/>
    </g>}
    {m.phase==='done'&&<circle data-answer="" cx={X(phasor(p,0).rms)} cy={y} r={5.5} fill={blue} stroke={paper} strokeWidth={1.5}/>}
    <PlaceOnAxis x={x-16} y={y-25} width={d+32} height={52} zero={x} unit={d/max}/>
  </g>
}

function Table({scene:v,a,marked}:{scene:SceneProps;a:Frame;marked:boolean}){
  const {compact,zh,p}=v,values=readings(a),rms=[a.ir,a.ur,a.ul,a.uc,a.rms]
  const row=compact?31:marked?21:27,y=compact?18:marked?218:236
  const quantities=zh?['电流','电阻分压','电感分压','电容分压','电源电压']:['Current','Across R','Across L','Across C','Source voltage']
  return <g>
    {[zh?'有效值':'RMS',zh?'瞬时值':'Now'].map((s,i)=>
      <Txt key={s} x={compact?272+i*83:44} y={compact?y:y+(i+1)*row} w={76} c={muted} size={16} text={s}/>)}
    {names.map((name,i)=>{
      const selected=p.probe===i,c=colors[i]!,x=compact?213:140+109*i,top=compact?y+row*(i+1):y
      const value=(n:number)=>digits(n,4)+(i?' V':' A')
      const label=quantities[i]!+' · '+value(values[i]!)
      return <g key={name}>
        {selected&&<path d={compact?`M${x-14} ${top-16}v20`:`M${x-12} ${top+4}h24`} stroke={c} strokeWidth={3.2}/>}
        <Txt x={x} y={top} w={24} text={name} c={c} size={18} bold id={ids[i]!} word={label}/>
        <Txt x={compact?272:x} y={compact?top:top+row} w={compact?74:103} text={value(rms[i]!)} c={c} bold={i===4}/>
        <Txt x={compact?355:x} y={compact?top:top+2*row} w={compact?82:103} text={value(values[i]!)} c={c} bold={selected||i===4}/>
        {i<4&&<Tap x={compact?296:x} y={compact?top-6:top+row-6} w={compact?201:103} h={compact?31:row*3-2}
          control="probe" value={i} at="keep" label={(zh?'对照波形 · ':'Compare wave · ')+quantities[i]!+(selected?(zh?' 已选':' selected'):'')}/>}
      </g>
    })}
  </g>
}

type Point=[number,number]
function Sum({a,scene:v,x,y,r,k,probeAt}:{a:Frame;scene:SceneProps;x:number;y:number;r:number;k:number;probeAt:Point}){
  const {p,zh,compact}=v
  const origin:Point=[x,y],R:Point=[x+a.rx*k,y-a.vr*k],L:Point=[R[0]+a.lx*k,R[1]-a.vl*k],S:Point=[x+a.sx*k,y-a.source*k]
  // L 与 C 严格共线且相反。平行移开两条笔画，细短联络线保持原首尾点可查。
  const gap=a.ul&&a.uc?6.7:0
  const shift=([u,b]:Point,f:number):Point=>[u-f*gap*Math.sin(a.theta),b-f*gap*Math.cos(a.theta)]
  const join=(q:Point,lo:number,hi:number)=>{
    const [x1,y1]=shift(q,lo),[x2,y2]=shift(q,hi)
    return <Guide x={x1} y={y1} u={x2} v={y2} color={muted} width={1.4} dash={false}/>
  }
  const vector=(q:Point,b:Point,i:number,width:number)=><g {...spot('arrow-'+names[i],names[i]+' · '+volts([0,a.ur,a.ul,a.uc,a.rms][i]!*Math.SQRT2),'line')}>
    <Arrow x1={q[0]} y1={q[1]} x2={b[0]} y2={b[1]} color={colors[i]!} width={width}/>
  </g>
  const [px,py]=probeAt,c=colors[p.probe!]!
  return <g>
    <circle cx={x} cy={y} r={a.peak*k} fill={blue} fillOpacity={.04} stroke={blue} strokeOpacity={.42} strokeDasharray="3 5"/>
    <Guide x={x-r-6} y={y} u={x+r+6} v={y} color={faint} dash={false}/>
    <Guide x={x} y={y-r-3} u={x} v={y+r+3} color={faint} dash={false}/>
    {seq(12).map(i=><path key={i} d={`M${x+r-3} ${y}h5`} transform={`rotate(${i*30} ${x} ${y})`} stroke={faint} strokeWidth={2}/>)}
    {!!a.phase&&<path d={`M${x} ${y}l${-18*Math.sin(a.theta)} ${-18*Math.cos(a.theta)}A18 18 0 0 ${a.phase>0?0:1} ${x-18*Math.sin(a.theta+a.phase)} ${y-18*Math.cos(a.theta+a.phase)}Z`}
      fill={blue} opacity={.18} {...spot('phase-arc','φ = '+digits(a.degrees,4)+'°')}/>}
    {gap>0&&<>{join(R,0,1)}{join(L,-1,1)}{join(S,-1,0)}</>}
    {p.probe!==1&&<Arrow x1={x} y1={y} x2={px} y2={py} color={c} width={1.8} dashed/>}
    {vector(origin,R,1,a.phase?3:6)}
    {vector(shift(R,1),shift(L,1),2,2.8)}
    {vector(shift(L,-1),shift(S,-1),3,2.8)}
    {vector(origin,S,4,3.4)}
    <Dot x={x} y={y} c={ink} r={3.8}/>
    <Dot x={S[0]} y={S[1]} c={blue} r={2.8} id="sum" name={(zh?'电源瞬时值 ':'Source now ')+volts(a.source)}/>
    {compact&&<><Guide x={S[0]} y={S[1]} u={x+r+4} v={S[1]} color={blue}/>
      <Dot x={x+r+4} y={S[1]} c={blue} r={3.8}/>
      <Guide x={px} y={py} u={x+r+4} v={py} color={c}/>
      <Dot x={x+r+4} y={py} c={c} r={3.8}/></>}
    <Txt x={x} y={18} w={x*2-4} text={(zh?'电源峰值 ':'Peak ')+volts(a.peak)} c={blue} bold id="peak"/>
  </g>
}

export function ACPhasor(v:SceneProps){
  const {p,t,zh,compact,counterpart}=v,m=useMark()
  if(waitingForMark(m))return <g><Meters {...v}/><Prediction {...v}/></g>
  const a=phasor(p,t),b=counterpart?phasor(counterpart,0):a,probe=p.probe!,c=colors[probe]!
  const end=Math.max(a.period,b.period),imax=niceTop(Math.SQRT2*Math.max(a.ir,b.ir)*1.05),vmax=niceTop(Math.max(a.radius,b.radius)*1.05)
  const x=compact?96:107,y=compact?107:m?102:109,r=compact?76:m?70:79,k=r/vmax
  const left=compact?51:276,right=compact?351:587,mid=compact?(m?267:290):y,h=compact?(m?49:66):r
  const X=(s:number)=>left+(right-left)*s/end,Y=(u:number)=>mid-h*u/vmax
  const P=(f:Frame)=>mid-h*readings(f)[probe]!/(probe?vmax:imax)
  const probeAt:Point=[x+[(-Math.SQRT2*a.ir*Math.sin(a.theta))*r/imax,a.rx*k,a.lx*k,a.cx*k][probe]!,
    y+(P(a)-mid)*r/h]
  // 把真实的峰、零点和当前时刻加入曲线。窄屏拖到附近时也能停在同一时刻。
  const events=[end,...seq(Math.ceil(end/a.period)).flatMap(i=>[0,.25,.5,.75].flatMap(f=>{
    const dt=f*a.period+a.voltagePeak
    return [(i+f)*a.period,i*a.period+(dt>=a.period?dt-a.period:dt)]
  }).filter(s=>s<=end))]
  const toTime=(px:number)=>{
    const nearest=events.reduce((u,s)=>Math.abs(X(u)-px)<Math.abs(X(s)-px)?u:s)
    return Math.abs(X(nearest)-px)<=3?nearest:end*(px-left)/(right-left)
  }
  const frames=[...seq(161).map(i=>end*i/160),...events,t].sort((u,b)=>u-b).map(s=>({t:s,a:phasor(p,s)}))
  const base=mid+h+9,header=compact?204:18
  return <g>
    <Sum scene={v} a={a} x={x} y={y} r={r} k={k} probeAt={probeAt}/>
    <Txt x={compact?100:300} y={header} w={189} c={print} text={'φ = '+(a.degrees>0?'+':'')+digits(a.degrees,4)+'°'} id="phase"/>
    <Txt x={compact?233:446} y={header} w={compact?93:120} c={muted} text={digits(a.f,4)+' Hz'}/>
    <Txt x={compact?338:566} y={header} w={116} bold text={ms(t)} id="time"/>
    {!compact&&<>
      <Guide x={x+a.sx*k} y={Y(a.source)} u={X(t)} v={Y(a.source)} color={blue}/>
      <Guide x={probeAt[0]} y={P(a)} u={X(t)} v={P(a)} color={c}/>
    </>}
    {[1,0,-1].map(n=><g key={n}>
      <Guide x={left} y={Y(n*vmax)} u={right} v={Y(n*vmax)} color={n?faint:muted} dash={false}/>
      <Txt x={left-7} y={Y(n*vmax)+5} w={compact?42:55} text={digits(n*vmax)+(n===1?' V':'')} c={blue} align="end" size={15}/>
      {!probe&&<Txt x={right+7} y={Y(n*vmax)+5} w={compact?40:45} text={digits(n*imax)+(n===1?' A':'')} c={ink} align="start" size={15}/>}
    </g>)}
    {seq(5).map(i=><g key={i}>
      <Guide x={X(i*end/4)} y={mid-h} u={X(i*end/4)} v={mid+h} color={faint} dash={false}/>
      <Txt x={X(i*end/4)} y={base+19} w={(right-left)/4-4} text={digits(i*end*250,4)+(i===4?' ms':'')} c={muted} size={15}/>
    </g>)}
    <Trace points={frames.map(f=>X(f.t)+','+Y(f.a.source)).join(' ')} width={3.6} c={blue} id="wave-U" name={zh?'电源电压':'Supply voltage'}/>
    <Trace points={frames.map(f=>X(f.t)+','+P(f.a)).join(' ')} width={2.5} dash="6 4" c={c} id="probe" name={names[probe]!}/>
    <Guide x={X(t)} y={mid-h} u={X(t)} v={base} color={muted} width={1.4} dash={false}/>
    <Dot x={X(t)} y={Y(a.source)} r={6} c={blue}/>
    <Dot x={X(t)} y={P(a)} r={4.5} c={c}/>
    <Guide x={left} y={base} u={right} v={base} color={muted} dash={false}/>
    <Dot x={X(t)} y={base} r={7} c={print}/>
    <Drag control="time" cx={X(t)} cy={base} r={22} value={toTime} fixed/>
    <Table scene={v} a={a} marked={!!m}/>
    <Prediction {...v}/>
  </g>
}
