import {pivotScale,strikeAt} from '../../../model/lecture/labs/fieldlab-percussion.js'
import {Arrow,blue,Drag,faint,Guide,ink,muted,paper,poly,seq,spot,teal,useMark,waitingForMark,warm,type SceneProps} from './paper.js'
import {Dot,ochre,print,Trace,Txt} from './p18-ink.js'
import {Tap} from './step-paper.js'
import {Grain,Measure,SplitDot,sign,value} from './fieldlab-paper.js'

type Rod=ReturnType<typeof strikeAt>
function Swing({p,a,compact,uid,zh,counterpart}:SceneProps&{a:Rod}){
  const size=compact?201:309,top=52,bottom=compact?222:165
  const A=strikeAt(p,.86),B=counterpart?strikeAt(counterpart,.86):A
  // 固定同一组完整行程的投影。配重或冲量改变时，同步容纳反转及越过水平线的轨迹。
  const angles=[A,B].flatMap(v=>seq(49).map(i=>v.theta*i/48))
  const left=Math.max(.24,...angles.map(v=>-Math.sin(v))),right=Math.max(.24,...angles.map(Math.sin))
  const upper=Math.max(0,...angles.map(v=>-Math.cos(v)))
  const L=Math.min((size-44)/(left+right),(bottom-top)/(1+upper))
  const X=(size+(left-right)*L)/2,Y=top+L*upper
  const c=Math.cos(a.theta),s=Math.sin(a.theta),D=L*a.cm/a.L,h=L*a.hit/a.L
  const cx=X+D*s,cy=Y+D*c,kick=p.kick!,shade=uid+'-arm'
  const name=zh?'沿杆选击点':'Slide the strike along the rod'
  const gap=a.after&&a.reaction!==0&&h<18?15:0,base=gap?X:X+Math.sign(a.reaction)*9
  const power=Math.sign(kick),scale=Math.min(18,(X-14)/3,(size-X-14)/3),J=kick*scale
  return <g>
    <Grain id={shade}/>
    <Txt x={size*.24} y={20} w={size*.49} text={'h '+value(p.hit!,4)+' cm'} c={warm} id="hit" bold/>
    <Txt x={size*.75} y={20} w={size*.49} text={'J '+sign(kick,4)+' N·s'} id="kick" bold/>
    <path d={`M${X} ${Y}v${L}`} strokeWidth={13} stroke={ink} strokeOpacity={.09}/>
    <Guide x={X} y={Y} u={X} v={Y+L} color={muted}/>
    {seq(7).map(i=><path key={i} d={`M${X-12} ${Y+L*i/6}h${i%3?6:11}`} stroke={muted} strokeWidth={1.3}/>)}
    {a.theta!==0&&<Trace points={poly(96,q=>[X+L*Math.sin(a.theta*q),Y+L*Math.cos(a.theta*q)])}
      c={blue} width={1.9} dash="4 4" id="sweep" name={zh?'杆端轨迹':'Path of rod tip'}/>}
    <g transform={`translate(${X} ${Y}) rotate(${-a.theta*180/Math.PI})`} {...spot('rod',zh?'绕 O 旋转的匀杆':'Uniform rod turning about O')}>
      <rect x={-8} y={0} width={16} height={L} rx={4} fill={paper} stroke={print} strokeWidth={2.4}/>
      <rect x={0} y={2} width={7} height={L-4} fill={`url(#${shade})`}/>
      <path d={`M-4 5V${L-5}`} stroke={blue} strokeWidth={2.3}/>
      {a.M>0&&<g {...spot('mass',(zh?'端部配重 ':'Added mass ')+a.M+' kg')}>
        <circle cy={L} r={8+3*Math.sqrt(a.M)} fill={ochre} stroke={print} strokeWidth={2}/>
        <circle cy={L} r={3} fill={paper}/>
      </g>}
    </g>
    {a.after&&a.bearing>0&&<g {...spot('radial',zh?'支点力朝向 O':'Radial pivot force points toward O')}>
      <Arrow x1={cx} y1={cy} x2={cx-s*D*.79} y2={cy-c*D*.79} color={teal} width={3.8}/>
      <Arrow x1={cx} y1={cy} x2={cx+c*Math.sign(a.speed)*29} y2={cy-s*Math.sign(a.speed)*29} color={blue} width={2.9}/>
    </g>}
    <SplitDot x={cx} y={cy} r={5.8}/>
    <circle cx={X} cy={Y} r={7} fill={paper} stroke={print} strokeWidth={2.6}/>
    <Dot x={X} y={Y} c={print} r={3.7}/>
    <Txt x={X+(a.reaction<0?1:-1)*17} y={Y-8} text="O" w={16} size={16}/>
    {!!gap&&<Guide x={X} y={Y-7} u={X} v={Y-gap} dash={false}/>}
    {a.after&&<Arrow x1={base} y1={Y-gap} x2={base+scale*a.reaction} y2={Y-gap} color={ochre} width={3.8}/>}
    {kick!==0&&<Arrow dashed={!a.after} x1={X-power*12-J} y1={Y+h} x2={X-power*12} y2={Y+h} color={warm} width={3.7}/>}
    <circle cx={X} cy={Y+h} r={11} stroke={warm} strokeWidth={2.6} fill="none" {...spot('strike',name)}/>
    <Drag cx={X} cy={Y+h} control="hit" fixed value={(_,v)=>120*(v-Y)/L} label={name} r={21}/>
  </g>
}

function ImpulsePlot({p,a,compact,zh,waiting}:SceneProps&{a:Rod;waiting:boolean}){
  const x=compact?239:368,r=compact?379:607,y=compact?108:81,H=compact?62:44,max=pivotScale(p).max
  const X=(v:number)=>x+(r-x)*v/120,Y=(v:number)=>y-H*v/max
  const z=X(a.sweet),active=X(p.hit!),id=zh?'支点给杆的冲量':'Impulse from pivot'
  return <g>
    <Txt x={(x+r)/2} y={20} text={zh?'支点冲量  N·s':'Pivot impulse  N·s'} bold w={r-x+32}/>
    {[-max,0,max].map(v=><g key={v}>
      <Guide x={x} y={Y(v)} u={r} v={Y(v)} color={v?faint:muted} dash={!!v}/>
      <Txt x={x-13} y={Y(v)+5} w={compact?29:52} text={value(v,3)} size={15} c={muted} align="end"/>
    </g>)}
    {[0,60,120].map(v=><g key={v}>
      <Guide x={X(v)} y={y-H} u={X(v)} v={y+H} color={faint} dash={false}/>
      <Txt x={X(v)} y={y+H+20} text={v===60?'h / cm':String(v)} w={58} size={15} c={muted}/>
    </g>)}
    {!waiting&&<>
      <path d={`M${x} ${Y(-p.kick!)}L${r} ${Y(p.kick!*(120/a.sweet-1))}`}
        stroke={ochre} strokeWidth={3} strokeLinecap="round" {...spot('linear',zh?'击距与支点冲量':'Pivot impulse versus strike distance','line')}/>
      {a.J!==0&&<Dot x={z} y={y} c={teal} r={5.3} id="sweet" name={(zh?'打击中心 ':'Center of percussion ')+value(a.sweet)+' cm'}/>}
      <Guide x={active} y={y+H} u={active} v={Y(a.reaction)} color={warm}/>
      <circle cx={active} cy={Y(a.reaction)} r={8.6} fill="none" stroke={warm} strokeWidth={2.7}/>
      <Drag cx={active} cy={Y(a.reaction)} control="hit" fixed value={u=>120*(u-x)/(r-x)} r={18} label={id}/>
    </>}
  </g>
}

export function Percussion(scene:SceneProps){
  const {compact,zh,p,t,counterpart}=scene,waiting=waitingForMark(useMark()),a=strikeAt(p,waiting?0:t)
  const shown=!waiting&&a.after,button=compact?260:194,row=compact?292:219
  const half=compact?200:320,x=compact?101:152,r=compact?299:479
  const point=(zh?'打击中心 ':a.J?'Zero at ':'h* ')+(waiting?'?':value(a.sweet,5))+' cm'
  const mass=a.M?(zh?'移除 ':'Remove ')+value(a.M,4)+' kg':zh?'加 1.5 kg':'Add 1.5 kg'
  const range=pivotScale(p),peer=counterpart?pivotScale(counterpart):range
  return <g>
    <Swing {...scene} a={a}/>
    <ImpulsePlot {...scene} a={a} waiting={!shown}/>
    <Txt x={compact?r:495} y={compact?218:169} text={(zh?'质心 ':'COM ')+value(100*a.cm,5)+' cm'} c={muted} id="com" w={half-20} size={16}/>
    <Txt x={x} y={button} text={point} c={teal} id="target" w={half-18} bold/>
    {!waiting&&<Tap x={x} y={button-4} w={half-12} h={29} control="hit" value={a.sweet} label={point} at="keep"/>}
    <Txt x={r} y={button} text={mass} c={ochre} w={half-20} bold/>
    <Tap x={r} y={button-4} label={mass} w={half-20} h={29} control="tip" value={a.M?0:1.5} at="keep"/>
    <Txt x={x} y={row} text={'ω '+(shown?sign(a.rate):'?')+' rad/s'} id="rate" w={half-14} size={16} c={blue}/>
    <Txt x={r} y={row} w={half-14} text={(zh?'转动中轴力 ':'Radial force ')+(shown?value(a.bearing,4):'?')+' N'} c={teal} size={16} id="radial-force"/>
    <Txt x={half} y={row+(compact?25:22)} w={half*2-15} text={(zh?'敲击结束时  Δpₓ ':'At impact  Δpₓ ')+(shown?sign(a.px):'?')+' kg·m/s'} id="post-p" size={16}/>
    <Measure compact={compact} range={range.max>peer.max?range:peer} reading={a.reaction} id="reaction"
      title={zh?'支点冲量 Jₒ':'Pivot impulse Jₒ'} unit="N·s" color={ochre}/>
  </g>
}
