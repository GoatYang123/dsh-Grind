import {fmt} from '../../../model/lecture/labs/lab-kit.js'
import {fluctuations,maxSites,peakTemp,perSite} from '../../../model/lecture/labs/lightlab-heat.js'
import {percent} from '../../../model/lecture/labs/lightlab-series.js'
import {blue,Drag,faint,Guide,ink,muted,paper,poly,seq,spot,teal,useMark,waitingForMark,type SceneProps} from './paper.js'
import {Dot,Hatch,ochre,print,Trace,Txt} from './p18-ink.js'
import {VerticalGuess} from './drive-paper.js'
import {NextShot} from './lightlab-bench.js'
import {Tap} from './step-paper.js'

type Sample=ReturnType<typeof fluctuations>
function Sites({a,zh,x,y,w}:{a:Sample;zh:boolean;x:number;y:number;w:number}){
  const step=Math.min(36,w/a.n)
  return <g transform={`translate(${x} ${y})`}>
    <Txt x={-14} y={5} w={22} text="Δ" size={16} c={print}/>
    <Txt x={-14} y={38} w={22} text="0" size={16} c={print}/>
    {seq(a.n).map(i=>{
      const v=a.up[i],color=v?ochre:teal,cx=w/2+(i-(a.n-1)/2)*step
      const title=(zh?'单元 ':'Site ')+(i+1)+(v===undefined?'':v?' · Δ':' · 0')
      return <g key={i} transform={`translate(${cx} 0)`} {...spot('site-'+i,title)}>
        <path d="M0 0V33" stroke={faint} strokeWidth={1.5} strokeDasharray="2 4"/>
        <path d="M-6 0H6M-6 33H6" stroke={print} strokeWidth={2.1}/>
        {v!==undefined&&<g transform={`translate(0 ${v?0:33})`}>
          <circle r={7.6} fill={paper}/>
          <circle r={6.1} fill={color} stroke={print} strokeWidth={.8}/>
          <path d="M-3-1q1-3 4-2" stroke={paper} strokeWidth={1.5} fill="none"/>
        </g>}
      </g>
    })}
  </g>
}
function ExcitationBins({a,zh,x,y,w,h,uid,waiting}:{a:Sample;zh:boolean;x:number;y:number;w:number;h:number;uid:string;waiting:boolean}){
  const dx=w/(maxSites+1),pattern=uid+'-prob',X=(k:number)=>x+(k+.5)*dx
  return <>
    <Hatch id={pattern} c={ochre} step={4}/>
    {[0,.5,1].map(p=><g key={p}>
      <Guide x={x} u={x+w} y={y-h*p} v={y-h*p} color={p?faint:muted} dash={!!p} width={1.3}/>
      <Txt x={x-5} y={y-h*p+4.5} w={39} size={13.5} text={p*100+'%'} align="end" c={muted}/>
    </g>)}
    <Txt x={x-15} y={y+21} w={22} text="K" c={muted} size={15}/>
    {a.probs.map((v,i)=>{
      const pick=i===a.bin,rate=a.k?a.tally[i]!/a.k:0,cx=X(i),label='K = '+i
      return <g key={i} {...spot('k-'+i,label)}>
        {pick&&<rect x={cx-dx*.48} y={y-h-4} width={dx*.96} height={h+31} rx={4} fill={blue} fillOpacity={.07} stroke={blue}/>}
        {!waiting&&<>
          {rate>0&&<rect x={cx-dx*.24} y={y-rate*h} width={dx*.48} height={rate*h} fill={`url(#${pattern})`} stroke={ochre}/>}
          {v>0&&<path d={`M${cx-dx*.32} ${y-h*v}h${dx*.64}`} stroke={blue} strokeWidth={2.8}/>}
        </>}
        <Txt x={cx} y={y+21} text={String(i)} size={14.5} c={pick?blue:i>a.n?muted:ink} bold={pick} w={dx}/>
        {i>a.n&&<path d={`M${cx-dx*.33} ${y+22}l${dx*.66} -12`} stroke={muted}/>}
        <Tap x={cx} y={y-h/2+10} w={dx-.5} h={h+27} control="bin" label={label} value={i} at="keep"/>
      </g>
    })}
  </>
}

export function LightHeat({p,t,zh,uid,compact}:SceneProps){
  const mark=useMark(),waiting=waitingForMark(mark),a=fluctuations(p,waiting?0:t)
  const x=compact?51:348,w=compact?315:263,bottom=compact?331:225,top=compact?244:81
  const X=(temp:number)=>x+w*temp/3,Y=(v:number)=>bottom-(bottom-top)*2*v
  const current=X(a.temp),barsY=compact?166:246,caption=compact?85:124
  const curve=poly(240,k=>[X(k*3),Y(perSite(k*3).c)])
  return <>
    <Sites a={a} zh={zh} x={31} y={compact?18:25} w={compact?211:256}/>
    <Txt x={compact?72:80} y={compact?85:91} w={compact?126:142} text={(zh?'本次 ':'Shot ')+'K = '+(a.last??'—')} size={16} c={print} id="last"/>
    <NextShot x={compact?321:224} y={compact?34:85} w={compact?131:123} k={a.k} zh={zh}/>
    <Txt x={compact?216:99} y={caption} w={compact?154:188} c={blue} size={16} bold align="middle" id="chance"
      text={`P(${a.bin}) = ${waiting?'?':percent(a.chance)}`}/>
    <Txt x={compact?343:244} y={caption} w={compact?94:104} c={ochre} size={16} bold
      text={a.k?`${a.tally[a.bin!]} / ${a.k}`:zh?'频数 —':'Hits —'}/>
    <ExcitationBins a={a} zh={zh} x={compact?47:44} y={barsY} w={compact?340:247} h={compact?59:92} uid={uid} waiting={waiting}/>
    {!compact&&<Txt x={159} y={302} w={274} size={16} c={print} text={waiting?`N = ${a.n}`:zh?`K = ${a.bin} · ${a.ways} 种排法`:`K = ${a.bin} · patterns ${a.ways}`}/>}
    <Txt x={compact?102:473} y={compact?219:26} w={compact?193:251} c={blue} bold size={17} id="output"
      text={'C/(N kB) = '+(waiting?'?':fmt(a.c,5))}/>
    <Txt x={compact?294:477} y={compact?219:55} w={compact?178:236} c={ochre} bold size={17} id="temperature"
      text={`θ = ${fmt(a.temp,5)}`}/>
    {[0,.25,.5].map(v=><g key={v}>
      <Guide x={x} u={x+w} y={Y(v)} v={Y(v)} color={v?faint:muted} width={1.3} dash={!!v}/>
      <Txt x={x-7} y={Y(v)+5} align="end" w={39} text={String(v)} c={muted} size={15}/>
    </g>)}
    {seq(7).map(i=><g key={i}>
      <path d={`M${X(i/2)} ${bottom}v5`} stroke={muted} strokeWidth={1.2}/>
      <Txt x={X(i/2)} y={bottom+21} w={37} size={14.5} c={muted} text={String(i/2)}/>
    </g>)}
    <Txt x={x+w+16} y={bottom+5} w={23} text="θ" c={muted}/>
    {!waiting&&<>
      <polygon points={`${x},${bottom} ${curve} ${x+w},${bottom}`} fill={blue} fillOpacity={.08}/>
      <Trace points={curve} id="curve" name={zh?'每单元热容随温度变化':'Capacity per site versus temperature'}/>
      <Guide x={current} u={current} y={bottom} v={Y(a.c)} color={ochre}/>
      <Dot x={current} y={Y(a.c)} c={ochre} r={6.8}/>
      <Drag cx={current} cy={Y(a.c)} r={22} control="temp" value={px=>(px-x)*3/w} label={zh?'热容曲线上的温度':'Temperature on heat curve'}/>
    </>}
    <VerticalGuess x={current} y={top} h={bottom-top} zero={bottom} unit={-2*(bottom-top)} value={a.c}/>
    <Txt x={compact?114:404} y={compact?383:292} w={compact?209:199} text={'Var(K) = '+(waiting?'?':fmt(a.variance,5))}
      size={16.5} c={print} id="variance"/>
    {!waiting&&<g>
      <Txt x={compact?311:574} y={compact?383:292} w={compact?145:115} text={zh?'定位热容峰':'Find peak'} c={blue} bold size={16}/>
      <Tap x={compact?311:574} y={compact?377:287} w={compact?143:118} h={36} control="temp" label={zh?'定位热容峰':'Find peak'} value={peakTemp} at="keep"/>
    </g>}
  </>
}
