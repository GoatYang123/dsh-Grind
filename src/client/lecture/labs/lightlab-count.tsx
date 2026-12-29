import {binName,fractionalFock,photonCount,tail} from '../../../model/lecture/labs/lightlab-count.js'
import {exposure,percent} from '../../../model/lecture/labs/lightlab-series.js'
import {blue,faint,Guide,ink,muted,seq,spot,useMark,waitingForMark,type SceneProps} from './paper.js'
import {Hatch,Pick,Txt,ochre,print} from './p18-ink.js'
import {Tap} from './step-paper.js'
import {VerticalGuess} from './drive-paper.js'
import {Detector,NextShot,Pulse,RecordTape,Source} from './lightlab-bench.js'

export function PhotonCount({p,t,uid,zh,compact}:SceneProps){
  const mark=useMark(),waiting=waitingForMark(mark)
  const W=compact?400:640,left=compact?55:65,dx=(W-left-12)/(tail+1),X=(n:number)=>left+(n+.5)*dx
  const bottom=compact?361:281,height=compact?165:136,Y=(v:number)=>bottom-height*v
  const y=compact?168:119,setting=compact?[54,130,207,323]:[92,233,367,539]
  const selector=(zh?['相干态','数态','热光','压缩真空']:['Coherent','Fock','Thermal','Squeezed vac.']).map((s,i)=>
      <Pick key={i} x={setting[i]!} y={22} w={compact?[85,58,86,129][i]!:134} text={s} control="state" value={i}
        active={p.state===i} size={compact?15.5:17}/>)
  if(fractionalFock(p))return <g data-constraint="">
    {selector}
    <Txt x={W/2} y={96} w={W-35} text={'μ = '+p.mean} c={ochre} size={21} bold/>
    <Txt x={W/2} y={140} w={W-35} text={zh?'数态每次给出同一整数。':'A Fock state always gives one fixed integer.'} c={print} size={18}/>
    <Txt x={W/2} y={175} w={W-32} text={zh?'切换光场保留均值，或点一个整数。':'Change the field or select an integer below.'} size={17}/>
    {[Math.floor(p.mean!),Math.ceil(p.mean!)].map((n,i)=>
      <Pick key={i} x={W/2+(i-.5)*146} y={237} w={132} active={false} control="mean" value={n} text={'μ = '+n} size={21}/>)}
  </g>
  const a=photonCount(p,waiting?0:t),colors=uid+'-tally',bin=binName(a.bin)
  const sourceX=compact?62:74,sourceY=compact?72:62,length=compact?103:114
  const gap=exposure(a.k+1)-exposure(a.k),progress=gap?(t-exposure(a.k))/gap:0
  const tape=compact?233:262,tapeWidth=compact?157:153
  const recent=waiting?[]:a.record.slice(-5).map(String)
  return <>
    <Hatch id={colors} c={ochre} tilt={27} step={5}/>
    {selector}
    <g transform={`translate(${sourceX} ${sourceY})`}>
      {p.mean!==0&&<Pulse length={length} progress={waiting?0:progress}/>}
      <Source id={uid+'-source'} label={zh?'独立制备单模光场':'Fresh single mode'}/>
      <g transform={`translate(${length} 0)`}>
        <Detector id={uid+'-detector'} label={zh?'光子数分辨探测器':'Number-resolving detector'} on={!!a.last}/>
        <path d={`M46 0H${tape-sourceX-length}`} stroke={print} strokeWidth={1.6}/>
      </g>
    </g>
    <g transform={`translate(${tape} ${sourceY})`}>
      <RecordTape values={recent} width={tapeWidth} label={zh?'最近五次光子数':'Last five photon counts'}/>
    </g>
    <Txt x={compact?55:469} y={compact?126:68} w={77} text={'μ = '+p.mean} c={print} size={19} bold id="mean"/>
    <NextShot x={compact?316:568} y={compact?120:62} k={a.k} zh={zh} w={compact?131:112}/>
    {compact&&<Txt x={168} y={126} w={132} text={waiting?'n = ?':a.k?`#${a.k}  ·  n = ${a.last}`:(zh?'等待测量':'Ready')} c={ochre} size={16} bold/>}
    <path d={`M${compact?13:21} ${y-6}h19`} stroke={blue} strokeWidth={3.5}/>
    <Txt x={compact?39:50} y={y} w={compact?167:268} align="start" size={17} id="output" c={blue} bold
      text={`P(${bin}) = ${waiting?'?':percent(a.chance)}`}/>
    <rect x={compact?222:349} y={y-14} width={14} height={14} fill={`url(#${colors})`} stroke={ochre}/>
    <Txt x={compact?243:375} y={y} w={compact?147:249} align="start" size={16} c={ochre} id="rate"
      text={a.k?`${a.hits} / ${a.k}  ·  ${percent(a.rate!)}`:zh?'样本频率 —':'Observed —'}/>
    {[0,.25,.5,.75,1].map(v=><g key={v}>
      <Guide x={left} y={Y(v)} u={W-10} v={Y(v)} color={v?faint:muted} width={1.2} dash={!!v}/>
      <Txt x={left-6} y={Y(v)+4.5} w={left-10} text={v*100+'%'} c={muted} align="end" size={15}/>
    </g>)}
    <Txt x={left-17} y={bottom+24} text="n" w={23} c={muted}/>
    {seq(tail+1).map(i=>{
      const x=X(i),hit=i===a.bin,v=a.probs[i]!,rate=a.k?a.tally[i]!/a.k:0
      return <g key={i}>
        {hit&&<rect x={x-dx*.46} y={Y(1)-5} width={dx*.92} height={height+35} rx={6} fill={blue} fillOpacity={.065}
          stroke={blue} strokeWidth={1.3} strokeOpacity={.6}/>}
        {!waiting&&<g {...spot('bin-'+i,`${binName(i)} · ${percent(v)}`)}>
          {!!rate&&<rect x={x-dx*.28} y={Y(rate)} width={dx*.56} height={height*rate} stroke={ochre} strokeWidth={1.25}
            fill={`url(#${colors})`}/>}
          {v>0?<path d={`M${x-dx*.34} ${Y(v)}h${dx*.68}`} stroke={blue} strokeWidth={3.4} strokeLinecap="round"/>:
            <circle cx={x} cy={bottom} r={2.3} fill={blue}/>}
        </g>}
        <Txt x={x} y={bottom+23} w={dx} text={i===tail?'≥10':String(i)} size={16} c={hit?blue:ink} bold={hit}/>
        {!waiting&&<Tap x={x} y={bottom-height*.5+10} w={dx-1} h={height+32} label={binName(i)} control="bin" value={i} at="keep"/>}
      </g>
    })}
    <VerticalGuess x={X(a.bin)} y={Y(1)} h={height} zero={bottom} unit={-height/100} value={100*a.chance} reach={Math.min(dx,25)}/>
  </>
}
