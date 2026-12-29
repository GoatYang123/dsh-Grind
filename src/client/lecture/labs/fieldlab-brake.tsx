import {brakeEnd,brakeScale,rodAt,rodTime,startX} from '../../../model/lecture/labs/fieldlab-brake.js'
import {Arrow,blue,Drag,faint,Guide,ink,muted,paper,seq,spot,teal,useMark,waitingForMark,warm,type SceneProps} from './paper.js'
import {Dot,ochre,Pick,print,Txt} from './p18-ink.js'
import {Tap} from './step-paper.js'
import {Grain,Measure,sign,value} from './fieldlab-paper.js'

type Rod=ReturnType<typeof rodAt>

function Rails({compact,zh,p,uid,a,other,waiting}:SceneProps&{a:Rod;other:Rod;waiting:boolean}){
  const w=compact?235:365,c=compact?122:114,h=68+50*(a.L-.5)
  const top=c-h/2,bottom=c+h/2,x=22,k=(w-72)/(startX+brakeEnd*Math.max(a.v0,other.v0)),X=x+k*a.x
  const id=uid+'-rod',sw=c-h*.255,gap=h*.28,dy=h*.4,polarity=Math.sign(a.emf)
  const high=Math.max(Math.abs(rodAt(p,0).F),other.open?0:(other.B*other.L)**2*other.v0/other.R,1)
  const rodLabel=zh?'拖棒回看运动':'Drag the rod to replay its motion'
  const switchLabel=zh?a.open?'从释放时闭合开关':'从释放时断开开关':a.open?'Close from release':'Open from release'
  const field=zh?(a.B>0?'磁场向纸外':'磁场向纸内'):(a.B>0?'Field out of page':'Field into page')
  return <g>
    <Grain id={id}/>
    {a.B!==0&&<g {...spot('magnetic-region',field)} opacity={.65}>
      {seq(Math.floor((w-27)/31)).flatMap(i=>seq(3).map(j=>{
        const u=x+25+i*31,v=c+(j-1)*h*.30
        if(Math.abs(u-X)<25)return null
        return <g key={i+'-'+j} transform={`translate(${u} ${v})`}>
          <circle r={6.5} fill="none" stroke={muted} strokeWidth={1.45}/>
          {a.B>0?<circle r={2.35} fill={print}/>:<path d="M-3 -3L3 3M3 -3L-3 3" stroke={print} strokeWidth={2}/>}
        </g>
      }))}
    </g>}
    <rect x={x} y={top} width={X-x} height={h} fill={blue} opacity={a.B ? .065 : 0}/>
    {[top,bottom].map(v=><g key={v}>
      <path d={`M${x} ${v}H${w-4}`} stroke={print} strokeWidth={5} strokeLinecap="round"/>
      <path d={`M${x} ${v-1}H${w-4}`} stroke={paper} strokeOpacity={.52} strokeWidth={1.5}/>
    </g>)}
    <path d={`M${x} ${top}V${sw-gap/2}M${x} ${sw+gap/2}V${c+h*.04}M${x} ${c+h*.44}V${bottom}`}
      fill="none" stroke={print} strokeWidth={2.7}/>
    <polyline points={seq(9).map(i=>[x+(i===0||i===8?0:i%2?7:-7),c+h*.04+i*dy/8].join(',')).join(' ')}
      stroke={!waiting&&a.I?warm:ink} strokeLinejoin="round" fill="none" strokeWidth={2.6}
      {...spot('resistance',zh?'回路电阻':'Circuit resistor')}/>
    <path d={`M${x} ${sw+gap/2}L${a.open?x-16:x} ${a.open?sw-gap*.24:sw-gap/2}`}
      stroke={a.open?ochre:print} strokeWidth={3.4} strokeLinecap="round"/>
    {[-1,1].map(i=><Dot key={i} x={x} y={sw+i*gap/2} c={print} r={4.6} open/>)}
    <Tap x={18} y={sw} w={35} h={39} control="open" value={a.open?0:1} label={switchLabel} at="keep"/>
    {a.travel>0&&<Guide x={x+k} y={top-5} u={x+k} v={bottom+5} color={muted}/>}
    <g {...spot('rod',rodLabel)}>
      <rect x={X-7} y={top-7} width={14} height={h+14} rx={4} stroke={print} strokeWidth={2} fill={paper}/>
      <rect x={X-5} y={top-4} width={9} height={h+8} fill={`url(#${id})`}/>
      {[top,bottom].map(v=><rect key={v} x={X-10} y={v-5} width={20} height={10} fill={ochre} stroke={print} strokeWidth={1.7} rx={3}/>)}
    </g>
    {!waiting&&polarity!==0&&<g {...spot('polarity',zh?'棒两端的动生电势差':'Motional polarity across rod')}>
      {[-1,1].map(i=><Txt x={X+17} key={i} y={c+i*h*.28+5} w={16} size={17}
        text={polarity===i?'−':'+'} c={ink} bold/>)}
    </g>}
    {!waiting&&a.I!==0&&<g {...spot('conventional',a.I>0?(zh?'逆时针电流':'Counterclockwise current'):(zh?'顺时针电流':'Clockwise current'))}>
      <Arrow x1={X} y1={c+Math.sign(a.I)*h*.28} x2={X} y2={c-Math.sign(a.I)*h*.28} color={teal} width={4.5}/>
      {X-x>41&&[-1,1].map(i=>{
        const half=i*Math.sign(a.I)*(X-x-21)/2,mid=(X+x)/2
        return <Arrow key={i} x1={mid-half} y1={c+i*h/2} x2={mid+half} y2={c+i*h/2} color={teal} width={3.7}/>
      })}
    </g>}
    <Arrow x1={X} y1={top-17} x2={X+14*a.v} y2={top-17} color={blue} width={3}/>
    {!waiting&&<Arrow x1={X} y1={bottom+17} x2={X+38*a.F/high} y2={bottom+17} color={warm} width={3.4}/>}
    {a.v0>0&&<Drag cx={X} cy={c} control="time" fixed value={u=>rodTime(p,(u-x)/k)} r={20} label={rodLabel}/>}
  </g>
}

function Account({a,other,compact,zh,waiting}:{a:Rod;other:Rod;compact:boolean|undefined;zh:boolean;waiting:boolean}){
  const x=compact?316:500,w=compact?149:234,left=x-w/2,dy=compact?17:0
  const max=Math.max(a.initial,other.initial)||1,k=w/max
  const read=(n:number,signed=false)=>waiting?'?':signed?sign(n):value(n)
  return <g>
    <Txt x={x} y={35+dy} w={w} text={'v '+value(a.v,5)+' m/s'} c={blue} id="velocity" size={17} bold/>
    <Txt x={x} y={62+dy} w={w} text={'ℰ '+read(a.emf,true)+' V'} c={ink} id="emf" size={17}/>
    <Txt x={x} y={89+dy} w={w} text={'Fx '+read(a.F,true)+' N'} c={warm} id="force" size={17} bold/>
    <Txt x={x} y={126+dy} w={w+8} text={(zh?'动能 ':'Kinetic ')+value(a.kinetic)+' J'} c={blue} id="kinetic" size={16}/>
    <g transform={`translate(${left} ${138+dy})`} {...spot('balance',zh?'初动能转为焦耳热的份额':'Initial kinetic energy converted to heat')}>
      <rect width={w} height={19} fill={faint}/>
      <rect width={k*a.kinetic} height={19} fill={blue}/>
      <rect x={k*a.kinetic} width={k*a.heat} height={19} fill={ochre}/>
      {seq(9).map(i=><path key={i} d={`M${w*(i+1)/10} 13v6`} stroke={paper} strokeWidth={1.3}/>)}
    </g>
    <Txt x={x} y={181+dy} w={w+9} text={(zh?'焦耳热 ':'Heat ')+read(a.heat)+' J'} c={ochre} id="heat" size={16}/>
  </g>
}

export function LenzBrake(scene:SceneProps){
  const {p,t,zh,compact,counterpart}=scene,waiting=waitingForMark(useMark()),time=waiting?0:t
  const a=rodAt(p,time),other=rodAt(counterpart??p,time),top=compact?274:232
  const A=brakeScale(p),B=brakeScale(counterpart??p)
  const flip=a.B?(zh?'反转 B':'Reverse B'):(zh?'恢复 B':'Restore B')
  return <g>
    <Rails {...scene} a={a} other={other} waiting={waiting}/>
    <Account compact={compact} a={a} other={other} waiting={waiting} zh={zh}/>
    <Txt x={compact?94:79} y={19} w={compact?180:153} text={'Bz '+sign(a.B,4)+' T'} c={print} id="field" bold/>
    <Txt x={compact?290:252} y={19} w={compact?205:188} text={`L ${value(a.L)} m · R ${value(a.R)} Ω`} c={muted} id="dimensions"/>
    {[0,1].map(i=><Pick key={i} x={compact?102+196*i:85+151*i} y={top} w={compact?182:147} control="open" value={i}
      text={zh?(i?'全程开路':'全程闭路'):(i?'Open':'Closed')} active={p.open===i} c={i?ochre:teal}/>)}
    <Txt x={compact?102:404} y={compact?312:top} w={150} text={flip} c={blue} size={16} bold/>
    <Tap x={compact?102:404} y={(compact?312:top)-6} w={147} h={32} control="field" value={p.field?-p.field:1000} label={flip} at="keep"/>
    <Pick x={compact?298:550} y={compact?312:top} text="B = 0" w={117} control="field" value={0} active={!a.B} size={16}/>
    <Measure compact={compact} range={A.max>B.max?A:B} reading={a.I} title={zh?'电流 I':'Current I'} unit="A"/>
  </g>
}
