import {clockTrace,sampled} from '../../../model/lecture/labs/digital.js'
import {binarySum,exactRatio} from '../../../model/lecture/labs/digital-float.js'
import {fmt} from '../../../model/lecture/labs/lab-kit.js'
import {Tag,Guide,Drag,Arrow,PlaceOnAxis,useMark,waitingForMark,MathLine,spot,blue,teal,warm,muted,faint,paper,amber,ink,seq,type SceneProps} from './paper.js'
import {Label,Tap} from './step-paper.js'
import {space} from './plot-paper.js'

// Compare the displayed shortest decimal with the model's fraction without rounding either back to a double.
function bias(x:number,ratio:string){
  const [top,bottom='1']=ratio.split('/'),[digits,e='0']=String(x).split('e')
  const [whole,frac='']=digits!.split('.'),power=Number(e)-frac.length
  const delta=BigInt(top!)*10n**BigInt(Math.max(0,-power))-BigInt(whole+frac)*BigInt(bottom)*10n**BigInt(Math.max(0,power))
  return delta===0n?0:delta<0n?-1:1
}

export function FloatView({p,t,compact,zh}:SceneProps){
  const {w,h}=space(compact),s=binarySum(p),left=w/4,right=3*w/4,y=compact?222:171
  const X=left+s.f*(right-left),chosen=s.result===s.low?left:right
  const detail=zh?'完整精确值见读数':'Full values in Readings'
  const input=s.a+' + '+(s.b<0?'('+s.b+')':s.b)+' = '+s.target
  const nearer=chosen===left?(zh?'左格':'left'):(zh?'右格':'right')
  const caption=t<3?(zh?'看橙线离哪一格近':'Which neighbor is closest?'):s.half?
    (zh?'等距，取末位为 0 的格':'Equal distance · choose the even last bit'):
    s.exact?(zh?'落在格上，无需再舍入':'Already on the grid'):
    (zh?nearer+'更近，舍入到'+nearer:'Round to the nearer value on the '+nearer)
  const stamp=s.half?(zh?'正中间':'halfway'):s.exact?(zh?'正好落格':'exact fit'):(zh?'更靠近一端':'off center')
  return <g>
    <Label x={w/2} y={24} width={w-16} size={19} strong id="input"
      text={input.length>36?detail:(zh?'十进制　':'Decimal　')+input}/>
    {[s.a,s.b].map((v,i)=>{
      const x=i?right:left,top=compact?64:54,f=exactRatio(v),d=bias(v,f)
      const shift=(zh?['↓ 略小','= 精确','↑ 略大']:['↓ below','= exact','↑ above'])[d+1]!
      const [num,den]=f.split('/')
      return <g key={i}>
        <Label x={x} y={top} width={w*.47} size={17} id={'input'+i}
          text={(i?'b':'a')+' = '+v+(t>=1?'　'+shift:'')} tone={t>=1&&d<0?teal:blue} strong/>
        {t>=1&&<Label x={x} y={top+(compact?33:25)} width={w*.47} text={v.toPrecision(17)}
          id={'stored'+i} size={16} tone={muted}/>}
        {t>=1&&t<2&&(f.length<43?<MathLine x={x} y={h*.46} w={w*.49} h={74} size={Math.min(compact?17:20,w*.72/Math.max(num!.length,den?.length??1))}
          math={den?'\\dfrac{'+num+'}{'+den+'}':num!}/>:<Label x={x} y={h*.46} width={w*.47} text={detail} size={16}/>)}
      </g>
    })}
    {t<2?<g>
      <Guide x={w/2} y={42} u={w/2} v={h*.59} color={faint}/>
      <Label x={w/2} y={h*.71} width={w-20} size={17} tone={muted}
        text={t<1?(zh?'下一步，分别存入 a 和 b。':'Next, store a and b separately.'):
          (zh?'分数表示存入的精确值':'Stored values as exact fractions')}/>
    </g>:<g>
      <Label x={w/2} y={y-(compact?73:55)} width={w-14} size={17} tone={warm} id="tie"
        text={(zh?'舍入前　':'Before rounding · ')+stamp}/>
      <Guide x={left} y={y} u={right} v={y} dash={false} color={muted} width={2}/>
      <Guide x={w/2} y={y-33} u={w/2} v={y+8} color={faint}/>
      <path d={'M'+X+' '+(y-37)+'v32l-5-8h10l-5 8'} stroke={warm} fill={warm} strokeWidth={2} {...spot('raw',stamp)}/>
      {t>=3&&X!==chosen&&<Arrow x1={X} y1={y-23} x2={chosen} y2={y-23} color={teal} width={2.4}/>}
      {[s.low,s.high].map((v,i)=>{
        const x=i?right:left,on=t>=3&&s.result===v,bits=i?s.highBits:s.lowBits,dy=compact?76:60
        const tone=on?teal:muted
        return <g key={i}>
          <circle cx={x} cy={y} r={on?8:5} fill={on?teal:paper} stroke={tone} strokeWidth={2}/>
          <Label x={x} y={y+(compact?36:28)} width={w*.476} size={17} text={String(v)} id={on?'rounded':'neighbor'+i}
            tone={on?teal:ink} strong={on}/>
          {seq(8).map(j=>{
            const dx=compact?20:23,u=x+(j-3.5)*dx,lone=j===7
            return <g key={j}>
              <rect x={u-dx/2+.8} y={y+dy-15} width={dx-1.6} height={26} rx={3}
                fill={on&&lone?amber:paper} stroke={lone?tone:faint} strokeWidth={lone?2:1}/>
              <Tag x={u} y={y+dy+4} size={16} strong={lone} color={lone?ink:tone}>{bits[j]}</Tag>
            </g>
          })}
        </g>
      })}
      <Label x={w/2} y={h-60} width={w-16} size={16} tone={t>=3?teal:muted}
        text={caption}/>
    </g>}
    {[.1,.3,.5].map((v,i)=>{
      const x=(i+1)*w/4,y=h-22
      return <g key={v}>
        <Tag x={x} y={y} size={17} color={v===p.a?blue:muted} strong={v===p.a}>a = {v}</Tag>
        {v===p.a&&<Guide x={x-16} u={x+16} y={y+8} v={y+8} color={blue} width={2.5} dash={false}/>}
        <Tap x={x} y={y-6} w={w/4} h={38} control="a" label={'a = '+v} value={v}/>
      </g>
    })}
  </g>
}

// 时间差大时，上方仍用同一把尺；下方把本组的五个周期展开。连接线从真实终点出发。
function ClockRange({end,limit,span,zh}:{end:number;limit:number;span:number;zh:boolean}){
  const right=56+span,at=56+span*end/limit,mid=56+span/2
  const detail=end<limit
  const label=fmt(limit,8)
  const legend=detail?(zh?'放大 ×':'Zoom ×')+fmt(limit/end,3)+'　0–'+fmt(end,8)+' ns':
    (zh?'原比例 · 5 个周期':'Original scale · 5 cycles')
  return <g>
    <Tag x={56} y={49} size={16} color={muted}>0</Tag>
    <Tag x={mid} y={49} size={16} color={muted}>{zh?'共用时间轴':'Shared time'}</Tag>
    <Tag x={right} y={49} size={16} color={muted} anchor="end">{label.length>9?fmt(limit,3):label} ns</Tag>
    <Guide x={56} y={60} u={right} v={60} dash={false} color={faint} width={4}/>
    <rect x={56} y={57} width={at-56} height={6} fill={blue}/>
    {detail&&<path d={`M${at} 60l-5 -7h10Z`} fill={blue}/>}
    <path d={`M56 60H${at}L${right} 76H56Z`} fill={blue} opacity={.11}/>
    <path d={`M56 76V60M${at} 60L${right} 76`} fill="none" stroke={blue} strokeWidth={1.5}/>
    <Label x={mid} y={96} width={span-16} size={17} text={legend} tone={detail?blue:muted} strong={detail} id="clockRange"/>
  </g>
}

/** 预测的是采到 1 的次数，标记只落在 0 到 5 的整数上。X 不作 0 或 1 处理。 */
function SampleCount({w,zh,count}:{w:number;zh:boolean;count:number}){
  const mark=useMark()
  if(!mark)return null
  if(mark.choice)return <Label x={w/2} y={24} width={w-16} text={zh?'只在 CLK 上升沿采样':'Sample on each rising edge of CLK'} tone={ink} size={16} strong/>
  const left=w<500?144:211,right=w-23,unit=(right-left)/5,pos=(v:number)=>left+v*unit
  const answer=mark.phase==='done'
  return <g data-sample-count="">
    <Label x={(left-16)/2} y={24} width={left-19} text={zh?'稳读到 1 的次数':'Certain 1s'} tone={ink} size={16} strong/>
    <path d={`M${left} 18H${right}`} stroke={faint} strokeWidth={1.8}/>
    {seq(6).map(n=><g key={n}>
      <circle cx={pos(n)} cy={18} r={13} stroke={answer&&n===count?teal:faint}
        strokeWidth={answer&&n===count?2.3:1.2} fill={paper}/>
      <Tag x={pos(n)} y={24} size={16} color={answer&&n===count?teal:ink} strong={answer&&n===count}>{n}</Tag>
    </g>)}
    {answer&&<path data-answer="" d={`M${pos(count)} 31l6 7h-12Z`} fill={teal} {...spot('ones',zh?`采到 1 共 ${count} 次`:`Certain high samples: ${count}`)}/>}
    {mark.value!==undefined&&<circle data-mark="" cx={pos(mark.value)} cy={18} r={16.5} stroke={warm} fill="none" strokeWidth={2} strokeDasharray="5 3"/>}
    <PlaceOnAxis x={left-19} y={0} width={right-left+38} height={40} zero={left} unit={unit}/>
  </g>
}
export function Flip({p,t,compact,zh,counterpart}:SceneProps){
  const mark=useMark(),wait=waitingForMark(mark)
  const {w,h}=space(compact),q=clockTrace(p),a=sampled(p,t)
  const other=counterpart?clockTrace(counterpart).end:q.end
  const limit=Math.max(q.end,other),span=w-82
  // 若共用刻度会挤掉任一组的沿时刻，两组同时显示总览。
  const expand=span*Math.min(q.end,other)/limit/5<48
  const domain=expand?q.end:limit,step=span*p.period!/domain
  const X=(n:number)=>56+span*n/domain,from=(x:number)=>(x-56)*domain/span
  const top=expand?103:40
  const bands=expand?[h*.34,h*.53,h*.78]:[h*.23,h*.47,h*.77],amp=expand?(compact?20:15):compact?25:19
  const Y=(i:number,v:string|number)=>bands[i]!+(v==='X'?0:Number(v)?-amp:amp)
  const trace=(i:number,list:{x:number;value:string}[])=>{
    let path='M'+X(0)+' '+Y(i,0)
    for(const k of list)if(k.x<=q.end)path+='H'+X(k.x)+'V'+Y(i,k.value)
    return path+'H'+X(q.end)
  }
  const clk=seq(10).map(i=>({x:(i+1)*p.period!/2,value:String((i+1)%2)}))
  const pulse=[{x:q.up,value:'1'},{x:q.down,value:'0'}]
  const head=(zh?'上升沿采样':'Sample on rise')+'　D = '+a.d+'　Q = '+a.q
  return <g>
    {mark?<SampleCount w={w} zh={zh} count={a.ones}/>:<Label x={w/2} y={24} width={w-16} size={18} text={head} strong id="out"/>}
    {expand&&<ClockRange end={q.end} limit={limit} span={span} zh={zh}/>}
    <g opacity={.1}>
      {q.edges.map(({x,value},i)=>{
        const lo=X(Math.max(0,x-p.margin!)),hi=X(Math.min(q.end,x+p.margin!))
        return <rect key={i} x={lo} y={top} width={hi-lo} height={expand?h-58-top:h*.728} fill={!wait&&x<=t&&value==='X'?warm:muted}/>
      })}
    </g>
    {q.edges.map(({x,value},i)=>{
      const xx=X(x),on=!wait&&x<=t,bad=value==='X',end=X(Math.min(t,x+p.period!)),tone=bad?warm:teal
      const yy=Y(2,value),base=Y(1,q.level(x)),prior=Y(2,i?q.edges[i-1]!.value:'0')
      return <g key={i} {...spot('sample'+i,fmt(x,8)+' ns'+(on?' · Q = '+value:''))}>
        <Guide x={xx} y={top} u={xx} v={h-45} color={faint}/>
        <Label x={xx} y={h-17} size={16} tone={on?ink:muted} width={step-2} text={fmt(x,8)}/>
        {on&&<g>
          <rect x={xx} y={Y(2,1)-5} width={end-xx} height={amp*2+10} fill={tone} opacity={.1}/>
          <Arrow x1={xx} y1={base+5} x2={xx} y2={Math.min(prior,yy)-7} color={tone} width={2} dashed={bad}/>
          <circle cx={xx} cy={base} r={5} fill={paper} stroke={tone} strokeWidth={2}/>
          <Guide x={xx} y={yy} u={end} v={yy} color={tone} width={3.4} dash={bad}/>
          <Guide x={xx} y={prior} u={xx} v={yy} color={tone} width={2.4} dash={false}/>
          <Tag x={xx+14} y={bands[2]!+6+(bad?-13:0)} color={tone} size={16} strong>{value}</Tag>
        </g>}
      </g>
    })}
    {!wait&&<Guide x={X(0)} y={Y(2,0)} u={X(Math.min(t,q.edges[0]!.x))} v={Y(2,0)} color={teal} width={3} dash={false}/>}
    {['CLK','D','Q'].map((k,i)=><g key={k}>
      <Tag x={24} y={bands[i]!+6} size={17} color={[muted,blue,teal][i]!}>{k}</Tag>
      {i<2&&<path d={trace(i,i?pulse:clk)} fill="none" stroke={i?blue:muted} strokeWidth={2.6}/>}
    </g>)}
    <Tag x={24} y={h-17} size={16} color={muted}>ns</Tag>
    <Guide x={X(t)} y={top} u={X(t)} v={h-42} dash={false} color={warm} width={1.8}/>
    {q.up>q.end&&<Label x={56+span/2} y={bands[1]!-3} width={span} size={16} tone={muted}
      text={zh?'脉冲在图外':'Pulse beyond view'}/>}
    <circle cx={X(t)} cy={Y(1,a.d)} r={4.6} stroke={paper} strokeWidth={1.4} fill={blue}/>
    {wait?<Tag x={w/2} y={bands[2]!+6} size={20} color={muted}>?</Tag>:<circle cx={X(t)} cy={Y(2,a.q)} r={7} fill={a.q==='X'?warm:teal} stroke={paper} strokeWidth={2}/>}
    <Drag cx={X(t)} cy={Y(2,a.q)} control="time" value={from}/>
    {q.up<=q.end&&<g>
      <rect x={X(q.up)-7} y={Y(1,1)-7} width={14} height={14} rx={2} fill={blue} stroke={paper} strokeWidth={1.5}/>
      <Drag cx={X(q.up)} cy={Y(1,1)} r={27} control="rise" fixed value={from} at="end"/>
    </g>}
  </g>
}
