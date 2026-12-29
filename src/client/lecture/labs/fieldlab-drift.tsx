import {driftAt,driftScale,orbitTime} from '../../../model/lecture/labs/fieldlab-drift.js'
import {Arrow,blue,Drag,faint,Guide,ink,muted,seq,spot,teal,useMark,waitingForMark,warm,type SceneProps} from './paper.js'
import {Dot,ochre,Pick,turn,Txt} from './p18-ink.js'
import {Tap} from './step-paper.js'
import {Measure,sign,value} from './fieldlab-paper.js'
import {add,Axes3,camera,FieldSpace,fit3,Orbit,type Extent3,type SpaceInk,type V3} from './fieldlab-space.js'

type Ion=ReturnType<typeof driftAt>
function envelope(p:SceneProps['p'],end:number):Extent3[]{
  const {rotate,u}=camera(p.yaw!,p.tilt!),a=driftAt(p,end),r=a.radius,h=Math.abs(r*u)
  const ends:V3[]=[[0,a.gy,0],[a.gx,a.gy,a.z]]
  const offsets=[rotate([0,0,0]),rotate([0,28*Math.sign(a.E),0]),rotate([0,0,28*Math.sign(a.B)])]
  const bounds:Extent3[]=[[-1,-1,29],[1,1,29]]
  for(const v of ends){
    const [x,y]=rotate(v)
    for(const [dx,dy] of offsets)bounds.push([x-r,y-h,8,dx,dy],[x+r,y+h,8,dx,dy])
  }
  const [x,y]=rotate([a.gx,a.gy,0])
  bounds.push([x-r,y-h,6],[x+r,y+h,6])
  return bounds
}

function Track({p,compact,zh,counterpart,a,waiting,time,end}:SceneProps&{a:Ion;waiting:boolean;time:number;end:number}){
  const w=compact?233:357,h=compact?166:147,yaw=p.yaw!,tilt=p.tilt!
  // 预判时摄像机只对准起点。演示时容纳对比双方的全部行程，不按当前帧缩放。
  const bounds:Extent3[]=waiting?[[-1,-1,15],[1,1,15]]:envelope(p,end)
  if(counterpart&&!waiting)bounds.push(...envelope(counterpart,end))
  const lens=fit3(yaw,tilt,w,h,bounds)
  function paint(g:SpaceInk){
    const O:V3=[0,0,0],C:V3=[a.gx,a.gy,a.z],P:V3=[a.x,a.y,a.z]
    const field=(origin:V3)=>{
      if(a.E)g.arrow(origin,add(origin,[0,Math.sign(a.E),0],28/lens.unit),'gold',1.6,8.5)
      g.arrow(origin,add(origin,[0,0,Math.sign(a.B)],28/lens.unit),'blue',1.65,8.5)
    }
    field(O)
    if(!waiting){
      const n=Math.max(1,Math.ceil(84*a.turns))
      const circle=(i:number):V3=>add(C,[Math.cos(turn*i/64),Math.sin(turn*i/64),0],a.radius)
      if(a.radius){
        for(let i=0;i<64;i++)g.tube(circle(i),circle(i+1),'faint',.94)
        g.dash(C,P,'muted',.87)
      }
      g.dash([0,a.gy,0],C,'green',1.65,9)
      const shadow=Math.abs(a.z*lens.v)*lens.unit>5
      if(shadow){
        const ground:V3=[a.x,a.y,0]
        g.dash(ground,P,'muted',.88)
        g.ball(ground,'muted',2.6)
      }
      let last=O
      for(let i=1;i<=n;i++){
        const q=driftAt(p,time*i/n),next:V3=[q.x,q.y,q.z]
        if(shadow&&i%4<2)g.tube([last[0],last[1],0],[q.x,q.y,0],'muted',.94)
        g.tube(last,next,'print',2.25);last=next
      }
      if(Math.hypot(...P)*lens.unit>44)field(P)
      g.ball(C,'green',4.4)
      g.ball(O,'ink',3)
    }
    g.ball(P,a.q<0?'red':'gold',6)
  }
  const left=compact?19:79,right=w-17,y=compact?224:204,now=left+(right-left)*time/end
  return <g>
    <g transform="translate(0 28)">
      <FieldSpace width={w} height={h} lens={lens} draw={paint} label={zh?'粒子与导引中心的三维运动':'Particle and guiding center in three dimensions'}/>
      <Orbit width={w} height={h} yaw={yaw} tilt={tilt} zh={zh}/>
    </g>
    <Axes3 x={36} y={compact?282:200} lens={lens} zh={zh} yaw={28} tilt={52}/>
    <Txt x={compact?115:210} y={compact?205:185} w={compact?202:241} text={'z '+(waiting?'?':sign(a.z))+' cm'} c={muted} size={15} id="height"/>
    {!waiting&&<g {...spot('clock',zh?'同一时刻比较粒子与中心':'Compare the particle and the center at one instant')}>
      <path d={`M${left} ${y}H${right}`} stroke={muted} strokeWidth={1.6}/>
      {seq(Math.ceil(4*end/a.T-1e-8)+1).map(j=>{
        const x=left+(right-left)*j*a.T/(4*end),size=j%4?3:6
        return x>right+.01?null:<path key={j} d={`M${x} ${y-size}v${2*size}`} stroke={muted} strokeWidth={1.5}/>
      })}
      <Dot x={now} y={y} r={6.3} c={teal}/>
      <Drag cx={now} cy={y} control="time" value={u=>end*(u-left)/(right-left)} r={16}
        label={zh?'拖动时间，每长格为一个回旋周期':'Drag time. Long ticks mark gyroperiods.'}/>
    </g>}
  </g>
}

// 同比例画 qE、qv×B 和合力。几乎重合的箭头平移，端点之间用短虚线对应。
function Components({a,compact,waiting,zh,other}:{a:Ion;compact:boolean|undefined;waiting:boolean;zh:boolean;other:Ion}){
  const x=compact?317:501,y=compact?119:101,r=compact?48:53
  const scale=r/(Math.max(a.force,Math.abs(a.Fe),other.force,Math.abs(other.Fe))||1)
  const e=-a.Fe*scale,u=a.Fbx*scale,v=-a.Fy*scale
  const split=Math.abs(u)<21?16:0,dir=u<0?-1:1,dx=dir*split
  const color=teal,line=compact?194:179
  const label=zh?'电场力、磁场力与合力，沿 −z 俯视':'Electric, magnetic and net forces, viewed from +z'
  return <g {...spot('force-vectors',label)}>
    <Txt x={x} y={compact?43:19} w={compact?156:241} text={zh?'受力 · xy 俯视':'Forces · xy view'} size={16} bold/>
    <Guide x={x-r-11} y={y} u={x+r+9} v={y} dash={false} color={faint}/>
    <Guide x={x} y={y+r+6} u={x} v={y-r-9} dash={false} color={faint}/>
    <Txt x={x+r+17} y={y+5} text="x" c={muted} size={14} w={16}/>
    <Txt x={x+12} y={y-r-4} text="y" c={muted} size={14} w={16}/>
    {!waiting&&<g transform={`translate(${x} ${y})`}>
      {!!split&&<>
        <Guide x={-dx} y={0} u={dx} v={0} color={muted}/>
        <Guide x={-dx} y={e} u={0} v={e} color={muted}/>
        <Guide x={u} y={v} u={u+dx} v={v} color={muted}/>
      </>}
      <Arrow x1={-dx} y1={0} x2={-dx} y2={e} color={ochre} width={3.4}/>
      <Arrow x1={0} y1={e} x2={u} y2={v} color={blue} width={3.4}/>
      <Arrow x1={dx} y1={0} x2={dx+u} y2={v} color={color} width={3.6}/>
      <Dot x={-dx} y={0} c={ink} r={3.7}/>
      {!!split&&<Dot x={dx} y={0} c={color} r={3.7}/>}
    </g>}
    <Txt x={x-34} y={line} text={zh?'电场力':'Electric'} w={64} c={ochre} bold size={16}/>
    <Txt x={x+39} y={line} text={zh?'磁场力':'Magnetic'} w={75} c={blue} bold size={16}/>
    <Txt x={x} y={line+24} text={(zh?'合力 ':'Net ')+(waiting?'?':value(a.force,5))+' aN'} w={compact?155:221} c={color} bold size={16} id="resultant"/>
  </g>
}

export function CrossDrift(scene:SceneProps){
  const {compact,p,zh,t,counterpart}=scene,waiting=waitingForMark(useMark()),time=waiting?0:t
  const a=driftAt(p,time),peer=counterpart??p,other=driftAt(peer,time),end=Math.max(a.T,orbitTime(peer),time)
  const A=driftScale(p),B=driftScale(peer),y=compact?266:236
  const flip=zh?'反转 B':'Flip B',choice=a.diff?(zh?'速度选择':'Match speed'):(zh?'偏离平衡':'Unbalance')
  return <g>
    <Track {...scene} a={a} time={time} end={end} waiting={waiting}/>
    <Components a={a} other={other} compact={compact} waiting={waiting} zh={zh}/>
    <Txt x={compact?99:89} y={19} w={compact?188:164} text={'Ey '+sign(a.E)+' V/m'} c={ochre} bold id="e"/>
    <Txt x={compact?294:267} y={19} w={compact?185:161} text={'Bz '+sign(a.B)+' mT'} c={blue} bold id="b"/>
    {[0,1].map(i=><Pick key={i} x={compact?134+144*i:63+119*i} y={y} w={106} control="charge"
      value={i} active={i===p.charge} text={i?(zh?'负电荷':'− charge'):(zh?'正电荷':'+ charge')} c={i?warm:ochre} size={16}/>)}
    <Txt x={compact?138:323} y={compact?310:y} text={flip} w={127} c={blue} bold size={16}/>
    <Tap x={compact?138:323} y={(compact?310:y)-6} w={119} h={32} label={flip} control="pole" value={1-p.pole!} at="keep"/>
    <Txt x={compact?288:504} y={compact?310:y} text={waiting?(zh?'速度选择':'Match speed'):choice} w={147} c={teal} bold size={16}/>
    {!waiting&&<Tap x={compact?288:504} y={(compact?310:y)-6} w={144} h={32} label={choice} control="vx"
      value={a.diff?a.u:a.u?0:10} at="keep"/>}
    <Measure compact={compact} range={A.max>B.max?A:B} reading={a.u} title={zh?'漂移':'Drift'} color={teal} unit="km/s"
      secondary={{reading:a.vx,title:zh?'粒子 vx':'vx',id:'vx'}}/>
  </g>
}
