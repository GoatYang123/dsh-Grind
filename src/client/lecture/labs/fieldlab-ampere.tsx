import {useMemo} from 'react'
import {ampereAt,amperePeak,ampereScale,circularB} from '../../../model/lecture/labs/fieldlab-ampere.js'
import {niceTop} from '../../../model/lecture/physics/controls.js'
import {Arrow,blue,Drag,Guide,ink,muted,paper,poly,seq,spot,teal,useMark,waitingForMark,warm,type SceneProps} from './paper.js'
import {Dot,Hatch,Pick,print,Trace,turn,Txt} from './p18-ink.js'
import {Tap} from './step-paper.js'
import {Measure,sign,tone,value} from './fieldlab-paper.js'
import {Strip} from './fieldlab-strip.js'

type Field=ReturnType<typeof ampereAt>
function viewport(p:SceneProps['p']){
  const a=p.wire!,R=p.radius!,d=p.offset!
  return {lo:Math.min(-a,d-R),hi:Math.max(a,d+R),height:Math.max(a,R)}
}

function PathView({a,waiting,p,compact,uid,zh,counterpart}:SceneProps&{a:Field;waiting:boolean}){
  const w=compact?231:357,h=compact?213:187,view=viewport(p),other=counterpart?viewport(counterpart):view
  const lo=Math.min(view.lo,other.lo),hi=Math.max(view.hi,other.hi),H=Math.max(view.height,other.height)
  const u=Math.min((w-66)/(hi-lo),(h-48)/(2*H))
  const O=w/2-u*(hi+lo)/2,C=O+u*a.d,y=h/2,R=a.R*u,r=a.a*u
  const X=O+a.x*u,Y=y-a.y*u,pickY=y-Math.max(38,R)
  const loop=uid+'-loop',hatch=uid+'-enclosed'
  const side=a.d>a.R?Math.acos(-a.R/a.d):Math.PI
  const direction=zh?'小箭头只标磁场方向':'Small arrows show field direction only'
  const geometry=zh?'斜纹为环路所包导线截面':'Hatching marks the enclosed part of the wire'
  const mark=zh?'环路圆心，左右拖':'Drag loop center left or right'
  const grab=zh?'上下拖动改变环路半径':'Drag up or down to change loop radius'
  return <g transform="translate(0 27)">
    <defs><clipPath id={loop}><circle cx={C} cy={y} r={R}/></clipPath></defs>
    <Hatch id={hatch} c={teal} step={6}/>
    <g {...spot('field-map',direction)} opacity={.58}>
      {!waiting&&!!a.I&&seq(Math.floor(w/28)).flatMap(i=>seq(Math.floor(h/28)).map(j=>{
        const x=15+(w-30)*i/(Math.floor(w/28)-1),v=14+(h-28)*j/(Math.floor(h/28)-1)
        if(Math.abs(Math.hypot(x-C,v-y)-R)<11||Math.abs(Math.hypot(x-O,v-y)-r)<9||
          Math.hypot(x-O,v-y)<13||Math.hypot(x-X,v-Y)<22)return null
        const {bx,by}=circularB(a.I,a.a,(x-O)/u,(y-v)/u),L=Math.hypot(bx,by)
        if(!L)return null
        return <Arrow key={i+'-'+j} x1={x-7*bx/L} y1={v+7*by/L} x2={x+7*bx/L} y2={v-7*by/L} color={blue} width={1.55}/>
      }))}
    </g>
    <circle cx={O} cy={y} r={r} stroke={print} strokeWidth={2.4} fill={blue} fillOpacity={.12}/>
    {!waiting&&<circle cx={O} cy={y} r={r} clipPath={`url(#${loop})`} fill={`url(#${hatch})`} {...spot('covered',geometry)}/>}
    <circle cx={C} cy={y} r={R} fill="none" stroke={muted} strokeWidth={2.8} strokeDasharray="6 4"/>
    <Guide x={O} y={y} u={C} v={y} color={muted}/>
    {!waiting&&[0,side,turn-side].map((from,i)=>{
      const end=Math.min(a.angle,[side,turn-side,turn][i]!)
      if(end<=from)return null
      const points=poly(Math.ceil((end-from)*20),v=>[C+R*Math.cos(from+v*(end-from)),y-R*Math.sin(from+v*(end-from))])
      const positive=(i===1?-1:1)*a.I>0
      return <Trace key={i} points={points} c={!a.I?muted:positive?teal:warm} width={4.4} id={'arc'+i}
        name={!a.I?'0':positive?(zh?'正贡献':'Positive contribution'):(zh?'负贡献':'Negative contribution')}/>
    })}
    <g {...spot('current-symbol',a.I>0?(zh?'电流出纸面':'Current out of page'):a.I<0?(zh?'电流入纸面':'Current into page'):'0 A')}>
      <circle cx={O} cy={y} r={Math.min(8,r*.75)} fill={paper} stroke={blue} strokeWidth={1.8}/>
      {a.I>0?<circle cx={O} cy={y} r={Math.min(3.8,r*.33)} fill={print}/>:a.I<0?
        <path d={`M${O-4} ${y-4}l8 8m0 -8l-8 8`} stroke={print} strokeWidth={2.7}/>:null}
    </g>
    <Guide x={C} y={y-10} u={C} v={pickY} color={muted}/>
    <circle cx={C} cy={y} r={11} stroke={print} strokeWidth={2.2} fill="none" {...spot('center',mark)}/>
    {a.d*u>15&&<Dot x={C} y={y} r={4.3} c={print}/>}
    <Dot x={C} y={pickY} r={6.7} c={print} open id="radius" name={grab}/>
    <g {...spot('path-direction',zh?'沿逆时针切线':'Counterclockwise tangent')}>
      <Arrow x1={X+10*a.c+11*a.s} y1={Y-10*a.s+11*a.c} x2={X+10*a.c-11*a.s} y2={Y-10*a.s-11*a.c} color={ink} width={2.7}/>
    </g>
    {!waiting&&a.B>0&&<g {...spot('local-field',zh?'此处磁场的方向':'Local field direction')}>
      <Arrow x1={X} y1={Y} x2={X+24*a.bx/a.B} y2={Y-24*a.by/a.B} color={blue} width={3}/>
    </g>}
    <Dot x={X} y={Y} r={5.3} c={waiting?print:a.tangent>0?teal:a.tangent<0?warm:ink}/>
    <Drag cx={C} cy={y} control="offset" fixed value={x=>(x-O)/u} r={19} label={mark}/>
    <Drag cx={C} cy={pickY} control="radius" fixed value={(_,v)=>a.R+(pickY-v)/u} r={18} label={grab}/>
  </g>
}

export function AmperePath(scene:SceneProps){
  const {compact,p,t,counterpart,zh}=scene,waiting=waitingForMark(useMark()),time=waiting?0:t
  const a=ampereAt(p,time),{a:wire,R,d,I}=a,range=ampereScale(p),peer=counterpart?ampereScale(counterpart):range
  const ruler=peer.max>range.max?peer:range
  const values=useMemo(()=>seq(97).map(i=>ampereAt({wire,radius:R,offset:d,amps:I},i/24).sum),[wire,R,d,I])
  const max=waiting?ruler.max:niceTop(Math.max(amperePeak(p),counterpart?amperePeak(counterpart):0))
  const plot=compact?315:496,y=compact?267:235
  const reverse=I?(zh?'反转电流':'Reverse I'):(zh?'通电 10 A':'Set 10 A')
  const names=zh?['外切','过轴心','同心']:['Tangent','Through axis','Concentric']
  return <g>
    <PathView {...scene} a={a} waiting={waiting}/>
    <Txt x={compact?97:87} y={19} w={compact?190:169} text={`I ${sign(I)} A · a ${value(wire)} cm`} c={blue} id="wire" bold/>
    <Txt x={compact?295:265} y={19} w={compact?202:175} text={`R ${value(R)} · d ${value(d)} cm`} c={print} id="loop" bold/>
    <Txt x={plot} y={compact?43:19} w={compact?150:211} text={zh?'累计积分 / μ₀ (A)':'Integral / μ₀ (A)'} c={teal} size={16} bold/>
    <Strip x={compact?269:407} right={compact?377:610} top={compact?64:45} bottom={compact?158:134}
      t={time} duration={4} labels={['0°','180°','360°']} max={max} waiting={waiting} zh={zh}
      label={zh?'沿路径累计积分除以 μ₀':'Running integral divided by μ₀'}
      lines={[{name:'Γ/μ₀',color:teal,values,current:a.sum}]}/>
    <Txt x={plot} y={compact?202:179} w={compact?157:241} id="bt" size={16} c={waiting?ink:tone(a.tangent)}
      text={'B∥ '+(waiting?'?':sign(a.tangent,5))+' μT'}/>
    <Txt x={plot} y={compact?226:202} w={compact?160:238} id="share" c={teal} size={16}
      text={(zh?'圈入截面 ':'Covered ')+(waiting?'?':value(a.share*100,5))+'%'}/>
    {[wire+R,R,0].map((offset,i)=><Pick key={i} x={compact?102+196*(i%2):78+158*i} y={compact&&i===2?311:y}
      w={compact?170:142} control="offset" value={offset} text={names[i]!} active={d===offset} size={16}/>)}
    <Txt x={compact?298:549} y={compact?311:y} text={reverse} w={149} c={blue} size={16} bold/>
    <Tap x={compact?298:549} y={(compact?311:y)-6} w={133} h={31} label={reverse} control="amps" value={I?-I:10} at="keep"/>
    <Measure compact={compact} range={ruler} reading={a.sum} title={zh?'累计积分 / μ₀':'Integral / μ₀'} unit="A"/>
  </g>
}
