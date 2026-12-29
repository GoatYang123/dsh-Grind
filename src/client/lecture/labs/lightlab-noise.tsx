import {fmt} from '../../../model/lecture/labs/lab-kit.js'
import {gaussianDensity,homodyne} from '../../../model/lecture/labs/lightlab-noise.js'
import {blue,Drag,Guide,ink,muted,paper,poly,seq,spot,teal,useMark,waitingForMark,type SceneProps} from './paper.js'
import {Dot,Hatch,ochre,Pick,print,Trace,Txt} from './p18-ink.js'
import {HorizontalGuess} from './drive-paper.js'
import {NextShot} from './lightlab-bench.js'

type Reading=ReturnType<typeof homodyne>
type Given={a:Reading;waiting:boolean;zh:boolean}
const pi=Math.PI

function PhaseDial({a,r,zh,waiting,uid}:{r:number;uid:string}&Given){
  const unit=(r-13)/1.5,hx=r*a.x,hy=-r*a.y,proj=unit*a.sigma,fillet=uid+'-shade'
  return <>
    <Hatch id={fillet} c={blue} step={5} tilt={-25}/>
    <path d={`M-${r} 0a${r} ${r} 0 1 1 ${2*r} 0`} fill="none" stroke={print} strokeWidth={2}/>
    {seq(37).map(i=><path key={i} transform={`rotate(${-i*5})`} d={`M${r} 0h-${i%3?4:i%9?7:10}`}
      stroke={print} strokeWidth={i%3?.9:1.9}/>)}
    <Guide x={-r+8} u={r-8} y={0} v={0} dash={false} color={muted} width={1.1}/>
    <Guide x={0} u={0} y={-r+6} v={r-4} dash={false} color={muted} width={1.1}/>
    <Txt x={r-10} y={23} w={20} text="X" c={muted} size={15}/>
    <Txt x={15} y={r-5} w={20} text="Y" c={muted} size={15}/>
    <circle r={unit*.5} stroke={muted} strokeWidth={1.6} fill="none" strokeDasharray="4 4"
      {...spot('vacuum',zh?'真空参考，标准差 0.5':'Vacuum, σ = 0.5','line')}/>
    {!waiting&&<g {...spot('ellipse',zh?'正交分量的协方差椭圆':'Quadrature covariance ellipse')}>
      <ellipse rx={unit*Math.sqrt(a.vx)} ry={unit*Math.sqrt(a.vy)} fill={`url(#${fillet})`} fillOpacity={.36} stroke={blue} strokeWidth={2.2}/>
      {[-1,1].map(s=><g key={s}>
        <Guide x={unit*s*a.pointX} y={-unit*s*a.pointY} u={s*proj*a.x} v={-s*proj*a.y} color={print} width={1.6}/>
        <Dot x={unit*s*a.pointX} y={-unit*s*a.pointY} c={blue} r={3.8}/>
      </g>)}
    </g>}
    <g transform={`rotate(${Math.atan2(hy,hx)*180/pi})`}>
      <path d={`M-${r-7} 0H${r}`} stroke={ochre} strokeWidth={1.8} strokeDasharray="5 4"/>
      {!waiting&&<g stroke={ochre} {...spot('projection',zh?'投影的两端相隔 2σ':'Projection spans 2σ','line')}>
        <path d={`M-${proj} 0H${proj}`} strokeWidth={4.5}/>
        {[-1,1].map(s=><path key={s} d={`M${s*proj} -6v12`} strokeWidth={2.2}/>)}
      </g>}
      <g transform={`translate(${r} 0)`}>
        <circle r={10.8} stroke={ochre} fill={paper} strokeWidth={2}/>
        <circle r={7.2} fill={ochre}/>
        <path d="M-4 0H4M-1-3L3 0L-1 3" fill="none" stroke={paper} strokeWidth={1.8}/>
      </g>
    </g>
    <Dot x={0} y={0} r={3.5} c={ink}/>
    <Drag cx={hx} cy={hy} control="angle" label={zh?'本振相位':'Local oscillator phase'} r={22}
      value={(x,y)=>Math.atan2(Math.max(0,-y),x)*180/pi}/>
  </>
}

function Marginal({a,zh,waiting,x,y,w,h}:{x:number;y:number;w:number;h:number}&Given){
  const X=(v:number)=>x+w*(v+2)/4,Y=(v:number)=>y-h*v/2.5
  const curve=(s:number)=>poly(144,f=>[X(f*4-2),Y(gaussianDensity(f*4-2,s))])
  const recent=a.record.slice(-32)
  return <g>
    <path d={`M${x} ${y}h${w}M${X(0)} ${y}v-${h}`} fill="none" stroke={muted} strokeWidth={1.1}/>
    {!waiting&&<>
      <polygon points={`${x},${y} ${curve(a.sigma)} ${x+w},${y}`} fill={blue} fillOpacity={.08}/>
      <Trace points={curve(a.sigma)} id="curve" name={zh?'本振选定分量的概率密度':'Quadrature probability density'}/>
      <path d={`M${X(-a.sigma)} ${y-4}V${y+3}H${X(a.sigma)}V${y-4}`} fill="none" stroke={ochre} strokeWidth={2.5}/>
    </>}
    <Trace points={curve(.5)} c={muted} width={1.6} dash="4 5" name={zh?'真空密度':'Vacuum density'} id="reference"/>
    {[-2,-1,0,1,2].map(v=><g key={v}>
      <path d={`M${X(v)} ${y}v4`} stroke={muted}/>
      <Txt x={X(v)} y={y+24} w={32} text={String(v)} size={14.5} c={muted}/>
    </g>)}
    <Txt x={x} y={y-h+9} w={90} align="start" text={zh?'概率密度':'Density'} size={15} c={muted}/>
    <Txt x={x+w-2} y={y-h+9} w={32} align="end" text="Xθ" c={muted} size={15}/>
    {!waiting&&<g {...spot('sample',zh?'最近至多 32 次，箭头表示超出范围':'Last 32 at most, arrows for off-scale readings','line')}>
      {recent.map((v,i)=>{
        const last=i===recent.length-1,beyond=Math.abs(v)>2,x0=X(Math.max(-2,Math.min(v,2)))
        return <path key={i} transform={`translate(${x0} ${y-2})`}
          d={beyond?`M0 0l${Math.sign(v)*9} -5l${-Math.sign(v)*9} -5Z`:last?'M0 0v-20':'M0 0v-10'}
          stroke={last?ochre:teal} strokeWidth={last?3:1.7} strokeOpacity={last?1:.62} fill={beyond?last?ochre:teal:'none'}/>
      })}
    </g>}
  </g>
}

export function LightNoise({p,t,zh,uid,compact}:SceneProps){
  const mark=useMark(),waiting=waitingForMark(mark),a=homodyne(p,waiting?0:t),given={a,zh,waiting}
  const dial=compact?'translate(109 109)':'translate(145 143)',right=compact?305:468
  const left=compact?34:327,w=compact?332:284,rulerY=compact?363:277,ruler=(s:number)=>left+w*s/1.5
  const angle=fmt(p.angle!,3)+'°',eff=fmt(p.eff!,3)+'%'
  return <>
    <g transform={dial}><PhaseDial {...given} r={compact?93:123} uid={uid}/></g>
    <Txt x={compact?right:65} y={compact?25:296} w={compact?165:119} c={ochre} size={18} bold text={(zh?'本振 ':'LO ')+angle} id="phase"/>
    {[0,45,90].map((v,i)=><Pick key={v} x={right+(i-1)*(compact?56:88)} y={compact?56:23} w={compact?55:86}
      value={v} control="angle" active={p.angle===v} text={v+'°'} c={ochre} size={17}/>)}
    <Txt x={right} y={compact?91:58} w={compact?171:280} size={16} text={`G = ${fmt(p.gain!)}   ·   η = ${eff}`} c={print} id="loss"/>
    <Txt x={compact?right:391} y={compact?120:89} w={compact?169:144} size={18} bold text={'σ = '+(waiting?'?':fmt(a.sigma,4))} c={blue} id="output"/>
    <Txt x={compact?right:553} y={compact?147:89} w={compact?176:152} size={16}
      text={(zh?'本次 ':'Shot ')+(a.last===undefined?'—':fmt(a.last,3))} c={a.last===undefined?muted:ochre} id="reading"/>
    <NextShot x={compact?right:206} y={compact?178:290} zh={zh} w={126} k={a.k}/>
    <Marginal {...given} x={left} w={w} y={compact?300:212} h={compact?89:102}/>
    <path d={`M${left} ${rulerY}h${w}`} stroke={blue} strokeWidth={2}/>
    {[0,.25,.5,.75,1,1.25,1.5].map(v=><g key={v}>
      <path d={`M${ruler(v)} ${rulerY-6}v12`} stroke={blue} strokeWidth={1.5}/>
      <Txt x={ruler(v)} y={rulerY+25} w={w/6-2} text={String(v)} c={blue} size={14.5}/>
    </g>)}
    <Txt x={left-21} y={rulerY+5} w={21} text="σ" c={blue} size={18} bold/>
    {!waiting&&!mark&&<Dot x={ruler(a.sigma)} y={rulerY} r={6.5} c={teal} id="sigma" name={'σ = '+fmt(a.sigma,5)}/>}
    <HorizontalGuess x={left} y={rulerY} w={w} zero={left} unit={w/1.5} value={a.sigma}/>
  </>
}
