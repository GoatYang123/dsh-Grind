import {gasAt,gasScale,sameTemp} from '../../../model/lecture/labs/fieldlab-gas.js'
import {Arrow,blue,Drag,faint,Guide,ink,muted,paper,seq,spot,teal,useMark,waitingForMark,warm,type SceneProps} from './paper.js'
import {Dot,Hatch,ochre,Pick,print,Trace,Txt} from './p18-ink.js'
import {Tap} from './step-paper.js'
import {Grain,Measure,sign,value} from './fieldlab-paper.js'

type Gas=ReturnType<typeof gasAt>
type Point=[number,number]
function Route({a,p,compact,uid,zh,waiting}:SceneProps&{a:Gas;waiting:boolean}){
  const x=compact?38:49,r=compact?207:323,b=compact?207:178,top=compact?52:43
  const X=(v:number)=>x+(r-x)*v/40,Y=(P:number)=>b-(b-top)*P/250
  const points=seq(81).map(i=>{
    const q=gasAt(p,i/20)
    return [X(q.V),Y(q.P)] as Point
  })
  const end=points[80]!,first=points[0]!,now:Point=[X(a.V),Y(a.P)]
  const trace=[...points.slice(0,Math.ceil(a.f*80)),now]
  const area=uid+'-work',tone=a.work<0?warm:teal
  const label=zh?'拖终点改变最终体积和压强':'Drag the endpoint to change final volume and pressure'
  const animation=zh?'沿路径拖动进度':'Scrub along the path'
  const nearest=(u:number,v:number)=>{
    let best=Infinity,t=4*a.f
    for(let j=0;j<80;j++){
      const [x,y]=points[j]!,[X,Y]=points[j+1]!,dx=X-x,dy=Y-y,len=dx*dx+dy*dy
      if(!len)continue
      const q=Math.min(1,Math.max(0,((u-x)*dx+(v-y)*dy)/len)),d=(u-x-dx*q)**2+(v-y-dy*q)**2
      if(d<best){best=d;t=(j+q)/20}
    }
    return t
  }
  const mid=points[40]!,arrow=(lo:Point,hi:Point,key:number)=>{
    const dx=hi[0]-lo[0],dy=hi[1]-lo[1],distance=Math.hypot(dx,dy)
    if(distance<17)return null
    const span=Math.min(.37,9/distance)
    return <Arrow key={key} x1={lo[0]+dx*(.5-span)} y1={lo[1]+dy*(.5-span)}
      x2={lo[0]+dx*(.5+span)} y2={lo[1]+dy*(.5+span)} color={print} width={2.7}/>
  }
  const tangent=()=>{
    const i=Math.round(40*a.f),m=points[i]!,pre=points[i-1]!,post=points[i+1]!
    const dx=post[0]-pre[0],dy=post[1]-pre[1],len=Math.hypot(dx,dy)
    if(!len||Math.min(Math.hypot(m[0]-first[0],m[1]-first[1]),Math.hypot(m[0]-now[0],m[1]-now[1]))<13)return null
    return <Arrow x1={m[0]-7*dx/len} y1={m[1]-7*dy/len} x2={m[0]+7*dx/len} y2={m[1]+7*dy/len} color={print} width={2.7}/>
  }
  return <g>
    <Hatch id={area} c={tone} step={7} tilt={a.work<0?-40:40}/>
    <Txt x={compact?46:56} y={compact?25:19} w={83} text="p / kPa" c={muted} size={16}/>
    <Txt x={r+30} y={b+19} w={41} text="V/L" c={muted} size={15}/>
    {[0,50,100,150,200,250].map(P=><g key={P}>
      <Guide x={x} y={Y(P)} u={r+10} v={Y(P)} dash={false} color={P?faint:ink}/>
      <Txt x={x-7} y={Y(P)+5} w={compact?30:39} text={String(P)} align="end" c={muted} size={15}/>
    </g>)}
    {[0,10,20,30,40].map(V=><g key={V}>
      <Guide x={X(V)} y={b} u={X(V)} v={top-7} dash={false} color={V?faint:ink}/>
      {V!==40&&<Txt x={X(V)} y={b+19} w={36} text={String(V)} c={muted} size={15}/>}
    </g>)}
    <Txt x={r} y={b+19} w={21} text="40" c={muted} size={15}/>
    {!waiting&&a.path<2&&a.v!==a.w&&a.i!==a.j&&
      <Trace points={[first,a.path===0?[first[0],end[1]]:[end[0],first[1]],end].join(' ')} c={ochre} dash="4 5"
        width={2.1} id="alternate" name={zh?'交换两段顺序的路径':'Path with the two steps exchanged'}/>}
    {!waiting&&a.work!==0&&<polygon points={[[first[0],b],...trace,[now[0],b]].join(' ')}
      fill={`url(#${area})`} {...spot('work-area',zh?'有符号的体积功':'Signed volume work')}/>}
    <Trace points={points.join(' ')} c={muted} width={2} dash="6 4" id="route" name={zh?'给定路径':'Prescribed path'}/>
    {!waiting&&<>
      <Trace points={trace.join(' ')} c={print} width={3.2} id="traversed" name={animation}/>
      {a.path===0||a.path===1?<>
        {arrow(first,a.f<.5?now:mid,0)}
        {a.f>.5&&arrow(mid,now,1)}
      </>:a.f>.1&&tangent()}
    </>}
    <Dot x={first[0]} y={first[1]} c={print} r={5.2} id="start" name={zh?'初态':'Start'}/>
    <circle cx={end[0]} cy={end[1]} r={9.2} fill="none" stroke={warm} strokeWidth={2.8} {...spot('destination',label)}/>
    <Dot x={now[0]} y={now[1]} c={waiting?print:tone} r={5.6} id="state" name={zh?'当前状态':'Current state'}/>
    {!waiting&&<Drag cx={now[0]} cy={now[1]} control="time" fixed r={Math.hypot(end[0]-now[0],end[1]-now[1])>28?16:0}
      value={nearest} label={animation}/>}
    <Drag cx={end[0]} cy={end[1]} control="finalv" fixed r={19} label={label} value={u=>40*(u-x)/(r-x)}
      vertical={{control:'finalp',value:(_,v)=>250*(b-v)/(b-top)}}/>
  </g>
}

function Piston({compact,a,zh,uid,waiting}:SceneProps&{a:Gas;waiting:boolean}){
  const x=compact?321:505,y=compact?161:141,h=compact?104:91,w=compact?83:115,id=uid+'-shade'
  const Y=(V:number)=>y-h*V/40,L=x-w/2,wall=Y(40)-7,head=Y(a.V),tone=a.U>0?warm:a.U<0?blue:muted
  const phase=(v:number)=>{
    const target=Math.max(5,Math.min(40,40*(y-v)/h))
    const progress=a.path===3?Math.log(target/a.v)/Math.log(a.w/a.v):(target-a.v)/(a.w-a.v)
    const fraction=Math.min(1,Math.max(0,progress))
    return a.path===0?2*fraction:a.path===1?2+2*fraction:4*fraction
  }
  const label=zh?'拖活塞回看变体积的阶段':'Drag the piston through the moving part of the path'
  return <g>
    <Grain id={id} c={tone}/>
    <Txt x={x} y={compact?25:19} w={compact?148:225} size={17} text={value(a.T,5)+' K'} c={tone} bold id="temp"/>
    <g {...spot('piston',label)}>
      <rect x={L} y={head} width={w} height={y-head} fill={tone} fillOpacity={.14}/>
      <rect x={L} y={head} width={w} height={y-head} fill={`url(#${id})`}/>
      <path d={`M${L} ${wall}V${y}h${w}V${wall}`} stroke={print} strokeWidth={3.4} strokeLinecap="round" fill="none"/>
      <Guide x={L-10} y={Y(a.v)} u={L+w+13} v={Y(a.v)} color={muted}/>
      <rect x={x-4} y={head-16} width={8} height={14} fill={muted}/>
      <rect x={L+1} y={head-5} width={w-2} height={7} rx={2} stroke={print} strokeWidth={2.2} fill={paper}/>
      <path d={`M${x-14} ${head-16}h28`} stroke={print} strokeWidth={3.1} strokeLinecap="round"/>
      {a.V!==a.v&&<Arrow x1={L-14} y1={Y(a.v)} x2={L-14} y2={head} color={a.V>a.v?teal:warm} width={2.6}/>}
      {a.v!==a.w&&<Drag cx={x} cy={head} r={18} control="time" fixed value={(_,v)=>phase(v)} label={label}/>}
    </g>
    <Txt x={x} y={y+25} w={compact?150:223} text={'ΔU '+(waiting?'?':sign(a.U))+' J'} c={ink} id="internal" size={16}/>
    <Txt x={x} y={y+49} w={compact?151:223} text={'Q '+(waiting?'?':sign(a.Q))+' J'} c={a.Q<0?blue:a.Q>0?warm:muted} id="heat" size={16} bold/>
  </g>
}

export function HeatPaths(scene:SceneProps){
  const {p,t,counterpart,compact,zh}=scene,waiting=waitingForMark(useMark()),a=gasAt(p,waiting?0:t)
  const other=gasScale(counterpart??p),first=gasScale(p),target=sameTemp(p)
  const names=zh?['先等压','先等容','直线',a.iso?'等温':'幂律']:['Fixed p first','Fixed V first','Straight',a.iso?'Isothermal':'Power law']
  const same=zh?'同温终点':'Same end T'
  return <g>
    <Route {...scene} a={a} waiting={waiting}/>
    <Piston {...scene} a={a} waiting={waiting}/>
    <Txt x={compact?169:232} y={compact?25:19} w={compact?151:251} text={value(a.V,4)+' L · '+value(a.P,4)+' kPa'} c={print} bold size={16} id="state-pv"/>
    {seq(4).map(i=><Pick key={i} x={compact?[97,295,64,192][i]!:69+i*124} y={compact?(i<2?264:309):232}
      w={compact?(i<2?182:120):121} text={names[i]!} value={i} active={a.path===i} control="path" size={16}/>)}
    <Txt x={compact?324:562} y={compact?309:232} text={same} c={warm} w={compact?137:135} size={16} bold/>
    <Tap x={compact?324:562} y={compact?303:226} w={131} h={31} label={same} control="finalv" value={target.V}
      second={{key:'finalp',value:target.P}} at="keep"/>
    <Measure compact={compact} range={first.max>=other.max?first:other} reading={a.work} title={zh?'气体做功 W':'Work W'}
      unit="J" color={!waiting&&a.work<0?warm:teal}/>
  </g>
}
