import {useMemo} from 'react'
import {element,loopAt,loopScale,tau} from '../../../model/lecture/labs/fieldlab-biot.js'
import {blue,Drag,seq,teal,useMark,waitingForMark,warm,type SceneProps} from './paper.js'
import {Pick,Txt} from './p18-ink.js'
import {Tap} from './step-paper.js'
import {Measure,sign,value} from './fieldlab-paper.js'
import {add,Axes3,camera,FieldSpace,fit3,Orbit,type Extent3,type SpaceInk,type V3} from './fieldlab-space.js'
import {Strip} from './fieldlab-strip.js'

type Loop=ReturnType<typeof loopAt>
const circle=(radius:number,a:number):V3=>[radius*Math.cos(a),radius*Math.sin(a),0]
function envelope(p:SceneProps['p'],cap:number):Extent3[]{
  const {rotate,u}=camera(p.yaw!,p.tilt!),R=p.radius!,d=p.rho!,z=p.height!
  const [x,y]=rotate([d,0,z]),[U,V]=rotate([d,0,0]),h=Math.abs(R*u)
  return [[-R,-h,13],[R,h,13],[x,y,cap+5],[U,V,6]]
}

function LoopWire({p,compact,zh,a,waiting,counterpart,max}:SceneProps&{a:Loop;waiting:boolean;max:number}){
  const width=compact?230:351,height=compact?211:184,cap=compact?56:61,yaw=p.yaw!,tilt=p.tilt!
  const limits=envelope(p,cap)
  const lens=fit3(yaw,tilt,width,height,counterpart?[...limits,...envelope(counterpart,cap)]:limits)
  const O:V3=[0,0,0],P:V3=[a.d,0,a.z],foot:V3=[a.d,0,0],unit=lens.unit
  const [x,y]=lens.project(P)
  function draw(g:SpaceInk){
    const R=a.R,step=tau/144
    g.dash(O,foot,'muted')
    g.dash(foot,P,'muted')
    for(let i=0;i<4;i++){
      const dir=i*Math.PI/2
      g.dash(circle(R*.02,dir),circle(R*.93,dir),'faint',.72)
    }
    g.ball(O,'print',2.6)
    if(a.d>0)g.ball(foot,'red',2.8)
    for(let i=0;i<144;i++){
      const start=i*step,end=(i+1)*step
      const cut=a.angle+(a.paired&&i>=72?Math.PI:0)
      if(start<cut)g.tube(circle(R,start),circle(R,Math.min(cut,end)),'print',4.2)
      if(end>cut)g.tube(circle(R,Math.max(start,cut)),circle(R,end),'faint',3.4)
    }
    if(a.I){
      // 电流方向标在两处切向最清楚的弧上。留出与导线的间隙，转至侧视时仍使用三维遮挡。
      const sign=Math.sign(a.I),rim=R-Math.min(13/(unit*Math.max(.1,Math.abs(lens.u))),R*.34)
      for(let j=0;j<2;j++){
        const t=yaw*Math.PI/180+(j+.5)*Math.PI,h=Math.min(.52,15/(rim*unit))
        g.arrow(circle(rim,t-sign*h),circle(rim,t+sign*h),'blue',2,11)
      }
    }
    if(!waiting){
      for(const t of (a.paired?[a.angle,a.angle+Math.PI]:[a.angle])){
        const from=circle(R,t),v=element(p,t)
        g.ball(from,'gold',5.3)
        g.dash(from,P,'gold',.93)
        if(a.I)g.arrow(P,add(P,v,cap*.76/(unit*Math.hypot(...v))),'gold',1.38,8.5)
      }
      g.arrow(P,add(P,[a.x,a.y,a.bz],cap/(max*unit)),'green',2.7,12)
    }
    g.ball(P,'red',6.1)
  }
  // 从投影反算探针平面 xz 中的坐标。接近侧视或正俯视时改用两个独立屏幕方向。
  const edge=Math.abs(lens.c)<.25||lens.v<.25
  const offset=(u:number)=>Math.min(20,Math.max(0,a.d+(u-x)/(unit*(edge?1:lens.c))))
  const up=(u:number,v:number)=>a.z+(edge?(y-v)/unit:((y-v)/unit+lens.s*lens.u*(offset(u)-a.d))/lens.v)
  const label=zh?'三维圆电流。拖线圈转视角，拖红点移动探针':'3D current loop. Drag to orbit or move the red probe.'
  return <g transform="translate(0 28)">
    <FieldSpace width={width} height={height} lens={lens} draw={draw} label={label}/>
    <Orbit width={width} height={height} yaw={yaw} tilt={tilt} zh={zh}/>
    <Axes3 x={compact?36:598} y={compact?251:205} lens={lens} zh={zh} yaw={32} tilt={18}/>
    <Drag cx={x} cy={y} r={20} fixed control="rho" value={offset} vertical={{control:'height',value:up}}
      label={zh?'拖红点改变离轴距离和高度':'Drag the red probe to change offset and height'}/>
  </g>
}

export function BiotLoop(scene:SceneProps){
  const {compact,p,counterpart,zh,t}=scene,waiting=waitingForMark(useMark()),time=waiting?0:t
  const a=loopAt(p,time),range=loopScale(p),peer=counterpart?loopScale(counterpart):range
  const ruler=peer.max>range.max?peer:range
  const {R,d,z,I,paired}=a
  const curves=useMemo(()=>seq(73).map(i=>loopAt({radius:R,rho:d,height:z,amps:I,pair:Number(paired)},4*i/72)),[R,d,z,I,paired])
  const plot=compact?315:499,y=compact?267:236
  const read=(v:number)=>waiting?'?':sign(v,5)
  const move=d?(zh?'回轴上':'To axis'):(zh?'移到环上方':'Over wire')
  const reverse=I?(zh?'电流反向':'Reverse I'):(zh?'通电 5 A':'Set 5 A')
  return <g>
    <LoopWire {...scene} a={a} max={ruler.max} waiting={waiting}/>
    <Txt x={compact?90:86} y={19} w={compact?177:165} text={`R ${value(R)} cm · ${sign(I)} A`} c={blue} id="current" bold/>
    <Txt x={compact?286:265} y={19} w={compact?214:175} text={`P (${value(d)}, 0, ${value(z)}) cm`} c={warm} id="probe" bold/>
    <Txt x={plot} y={compact?43:19} w={compact?147:229} size={16} text={zh?'累计场 / μT':'Sum / μT'} bold c={teal} id="sum"/>
    <Strip x={compact?269:407} right={compact?377:610} top={compact?64:45} bottom={compact?158:148}
      t={time} duration={4} labels={['0°','180°','360°']} max={ruler.max} waiting={waiting}
      label={zh?'磁场三个分量的累加过程':'Running components of the field'} zh={zh}
      lines={[{name:'Bx',color:warm,values:curves.map(b=>b.x),current:a.x,width:3.1},
        {name:'By',color:blue,values:curves.map(b=>b.y),current:a.y,dash:'5 4'},
        {name:'Bz',color:teal,values:curves.map(b=>b.bz),current:a.bz}]}/>
    <Txt x={compact?plot:431} y={compact?202:194} w={compact?163:139} text={'Bx '+read(a.x)+' μT'} c={warm} id="sum-x" size={16}/>
    <Txt x={compact?plot:567} y={compact?226:194} w={compact?163:139} text={'By '+read(a.y)+' μT'} c={blue} id="sum-y" size={16}/>
    <Pick x={compact?132:55} y={y} w={105} text={zh?'沿环':'Around'} active={!paired} control="pair" value={0}/>
    <Pick x={compact?265:175} y={y} w={125} text={zh?'对径成对':'In pairs'} active={paired} control="pair" value={1}/>
    <Txt x={compact?142:310} y={compact?311:y} w={132} text={move} c={warm} bold size={16}/>
    <Tap x={compact?142:310} y={(compact?311:y)-6} w={126} h={31} label={move} control="rho" value={d?0:R} at="keep"/>
    <Txt x={compact?296:467} y={compact?311:y} w={138} text={reverse} c={blue} bold size={16}/>
    <Tap x={compact?296:467} y={(compact?311:y)-6} w={133} h={31} label={reverse} control="amps" value={I?-I:5} at="keep"/>
    <Measure compact={compact} range={ruler} reading={a.bz} title={zh?'累计 Bz':'Sum Bz'} unit="μT" color={teal}/>
  </g>
}
