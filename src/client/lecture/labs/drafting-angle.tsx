import {bracket} from '../../../model/lecture/labs/drafting-angle.js'
import {fmt} from '../../../model/lecture/labs/lab-kit.js'
import {blue,Drag,ink,muted,paper,PlaceOnAxis,spot,teal,useMark,waitingForMark,warm,type SceneProps} from './paper.js'
import {Tap} from './step-paper.js'
import {Pick,print,Txt} from './p18-ink.js'
import {Stage3D} from './drafting-stage.js'

type Body=ReturnType<typeof bracket>
type Drawing={body:Body;s:number;selected:number;zh:boolean;wait:boolean}
const axis='10 2.5 1.5 2.5',dash='4 3'
const mode=(k:number,zh:boolean)=>[zh?'底孔':'Bore',zh?'耳孔':'Eye',zh?'底座':'Base'][k]!

/** Both vertical views are taken at the same z datum. A through hole parallel
 * to the paper contributes the two hidden generators of its cylinder. */
function Elevation({body,s,selected,zh,wait,left}:{left:boolean}&Drawing){
  const {lug,length,depth,height,thick,bore,side,bevel}=body
  const cx=left?side:bore.u,width=left?depth:length
  const lo=left?depth-lug.back:lug.x-lug.r,hi=left?depth-lug.front:lug.x+lug.r
  const shoulder=height-lug.z,H=height-thick
  const base=selected===2?warm:print,eye=selected===1?warm:print,hole=selected===0?warm:print
  const title=left?(zh?'左视图':'Left view'):(zh?'主视图':'Front view')
  return <g fill="none" strokeWidth={2/s} stroke={print} {...spot(left?'draft-left':'draft-front',title)}>
    <g {...spot('draft-eye',zh?'横向耳孔':'Horizontal eye')}>
      <path d={left?`M${lo} ${H}V0H${hi}V${H}`:`M${lo} ${H}V${shoulder}A${lug.r} ${lug.r} 0 0 1 ${hi} ${shoulder}V${H}`}
        stroke={selected===1?eye:print} fill={eye} fillOpacity={selected===1?.09:.038}/>
      {left?<g>
        <path d={`M${lo} ${shoulder-lug.bore}H${hi}M${lo} ${shoulder+lug.bore}H${hi}`} strokeWidth={1.5/s} strokeDasharray={dash} stroke={eye}/>
        <path d={`M${lo-4} ${shoulder}H${hi+4}`} stroke={muted} strokeDasharray={axis} strokeWidth={1/s}/>
      </g>:<>
        <circle cx={lug.x} cy={shoulder} r={lug.bore} fill={paper} stroke={eye}/>
        <path d={`M${lug.x-lug.bore-3} ${shoulder}h${2*lug.bore+6}M${lug.x} ${shoulder-lug.bore-3}v${2*lug.bore+6}`}
          stroke={muted} strokeDasharray={axis} strokeWidth={1/s}/>
      </>}
      <Tap x={(lo+hi)/2} y={H/2} w={hi-lo+3} h={H} label={mode(1,zh)+' · '+title} control="feature" value={1} at="keep"/>
    </g>
    <g {...spot('draft-foot',zh?'倒角底座':'Chamfered foot')}>
      <rect y={H} width={width} height={thick} fill={base} fillOpacity={selected===2?.14:.036} stroke={base}/>
      <Tap x={width/2} y={H+thick/2} w={width} h={thick} label={mode(2,zh)+' · '+title} control="feature" value={2} at="keep"/>
    </g>
    {(!left||!wait)&&<g {...spot('draft-bore',zh?'竖孔两壁的不可见轮廓':'Hidden edges of the vertical bore')}>
      {[cx-bore.r,cx+bore.r].map(n=>n!==bevel&&n!==width-bevel&&<path key={n} d={`M${n} ${H+1}V${height-1}`}
        strokeWidth={(selected===0?1.85:1.45)/s} strokeDasharray={dash} stroke={hole}/>)}
      <path d={`M${cx} ${H-4}v${thick+8}`} stroke={selected===0?blue:muted} strokeDasharray={axis} strokeWidth={1.2/s}/>
      <Tap x={cx} y={H+thick/2} w={Math.max(17,2*bore.r)} h={thick+4} label={mode(0,zh)+' · '+title} control="feature" value={0} at="keep"/>
    </g>}
    <path d={`M${bevel} ${H}V${height}M${width-bevel} ${H}V${height}`} stroke={base} strokeWidth={1.5/s}/>
  </g>
}

function Plan({body,s,selected,zh,wait}:Drawing){
  const {length:L,depth:D,bevel:b,lug,bore,side}=body
  const x=bore.u,d=lug.back-lug.front,y=D-lug.back,base=selected===2?warm:print
  const c=selected===1?warm:print,hole=selected===0?warm:print
  return <g fill="none" strokeWidth={2/s} stroke={print} {...spot('draft-plan',zh?'俯视图':'Top view')}>
    <path d={`M${b} 0H${L-b}L${L} ${b}V${D-b}L${L-b} ${D}H${b}L0 ${D-b}V${b}Z`} stroke={base}
      fill={base} fillOpacity={selected===2?.14:.035}/>
    <g {...spot('draft-eye',zh?'沿前后方向贯通的耳孔':'Eye bored front to back')}>
      <rect x={lug.x-lug.r} y={y} width={2*lug.r} height={d} fill={c} fillOpacity={selected===1?.09:.04} stroke={c}/>
      <path d={`M${lug.x-lug.bore} ${y}v${d}M${lug.x+lug.bore} ${y}v${d}`} stroke={c} strokeWidth={1.5/s} strokeDasharray={dash}/>
      <path d={`M${lug.x} ${y-4}v${d+8}`} stroke={muted} strokeDasharray={axis} strokeWidth={1/s}/>
      <Tap x={lug.x} y={y+d/2} w={2*lug.r} h={d+4} control="feature" value={1} at="keep" label={zh?'俯视图中的耳孔':'Eye in top view'}/>
    </g>
    <g {...spot('draft-bore',zh?'底孔圆口':'Vertical opening')}>
      <circle cx={x} cy={side} r={bore.r} fill={paper} stroke={hole} strokeWidth={(selected===0?2.6:2)/s}/>
      <path d={`M${x-bore.r-3} ${side}h${2*bore.r+6}M${x} ${side-bore.r-3}v${2*bore.r+6}`}
        stroke={selected===0?blue:muted} strokeWidth={1/s} strokeDasharray={axis}/>
      {selected===0&&<circle cx={x} cy={side} r={3/s} stroke={paper} strokeWidth={1/s} fill={blue}/>}
      {!wait&&<Drag cx={x} cy={side} r={Math.max(19/s,bore.r+2)} control="edge" value={n=>n}
        vertical={{control:'front',value:(_x,v)=>D-v}} label={zh?'俯视图拖底孔，左右改左距，上下改前距':'Drag hole in top view, arrows adjust left and front offsets'}/>}
    </g>
  </g>
}

/** Plan and left view use one common depth. The 45° line transfers that
 * coordinate directly. During prediction the incomplete left view is kept blank. */
function Sheet({x,y,r,v,draw}:{x:number;y:number;r:number;v:number;draw:Drawing}){
  const {body,s,selected,zh,wait}=draw
  const {side,depth,lug,bore,height,thick}=body
  const mark=useMark(),g=mark?.value,level=y+s*height,end=r+s*depth
  const bx=x+s*bore.u,u=r+s*side,fy=v+s*side,axisY=level-thick*s/2
  const eye=selected===1,base=selected===2
  const xs=eye?[lug.x-lug.bore,lug.x+lug.bore]:base?[0,body.length]:[bore.u]
  const ys=eye?[depth-lug.back,depth-lug.front]:base?[0,depth]:[side]
  return <>
    <g stroke={selected===2?muted:blue} opacity={.56} strokeWidth={1.15} fill="none" strokeDasharray="3 3" {...spot('draft-transfer',zh?'三视图的投影对正线':'Projection guides','line')}>
      {xs.map(q=><path key={q} d={`M${x+q*s} ${level}V${v+(base?0:eye?(depth-lug.back)*s:side*s)}`}/>)}
      {(eye||base)&&[eye?y:level-s*thick,eye?level-s*thick:level].map(h=><path key={h} d={`M${x+(eye?lug.x:body.length)*s} ${h}H${r+(eye?depth-lug.front:0)*s}`}/>)}
      {!wait&&ys.map(q=><path key={q} d={`M${eye?x+(lug.x+lug.r)*s:base?x+body.length*s:bx} ${v+q*s}H${r+q*s}V${level+2}`}/>)}
    </g>
    <g transform={`translate(${x} ${y}) scale(${s})`}><Elevation {...draw} left={false}/></g>
    <g transform={`translate(${r} ${y}) scale(${s})`}><Elevation {...draw} left/></g>
    <g transform={`translate(${x} ${v}) scale(${s})`}><Plan {...draw}/></g>
    {!wait&&<>
      <path d={`M${r-3} ${v-3}L${end+3} ${v+depth*s+3}`} stroke={teal} strokeWidth={1.5} fill="none"/>
      {ys.map(q=><circle key={q} cx={r+q*s} cy={v+q*s} r={3.4} fill={blue} stroke={paper} strokeWidth={1.3}/>)}
      {!base&&<Txt x={end+8} y={v+depth*s-25} w={33} text="45°" c={teal} size={16}/>}
      <Txt x={end+6} y={axisY+5} w={34} align="start" text={zh?'前':'F'} c={teal} size={15} bold/>
      <Txt x={x+body.length*s+7} y={v+s*depth+2} w={40} align="start" text={zh?'前':'F'} c={teal} size={15} bold/>
      {!eye&&!base&&<g data-answer="" {...spot('draft-axis',zh?'竖孔在左视图中的轴线':'Vertical axis in the left view')}>
        <path d={`M${u-4} ${level+10}l4 -6 4 6Z`} fill={blue}/>
        <circle cx={u} cy={fy} r={4} stroke={paper} fill={blue} strokeWidth={1.4}/>
      </g>}
    </>}
    {wait&&<g>
      <path d={`M${r} ${level+3}H${end}`} stroke={blue} strokeWidth={1.4}/>
      {[0,10,20,30,40,50,60].map(n=><g key={n}>
        <path d={`M${r+s*n} ${level+3}v${n%30===0?7:4}`} stroke={blue} strokeWidth={1.6}/>
        {n%30===0&&<Txt x={r+s*n} y={level+24} w={30} size={15} text={String(n)} c={blue}/>}
      </g>)}
      {g===undefined&&<Txt x={(r+end)/2} y={axisY+6} w={40} text="?" c={blue} bold size={20}/>}
    </g>}
    {g!==undefined&&<g data-mark="" {...spot('guess',mark!.describe(g))}>
      <path d={`M${r+s*g} ${axisY-22}V${level+6}`} stroke={warm} strokeWidth={2.5} strokeDasharray="2 4"/>
      <circle cx={r+s*g} cy={axisY-22} r={4} stroke={warm} strokeWidth={2} fill={paper}/>
    </g>}
    <PlaceOnAxis x={r-8} y={axisY-26} width={end-r+16} height={68} zero={r} unit={s}/>
  </>
}

export function FirstAngle({p,t,zh,compact,still,trying,paired}:SceneProps){
  const mark=useMark(),wait=waitingForMark(mark),body=bracket(p),selected=p.feature!
  const s=compact?1.6:1.88,x=compact?51:313,r=compact?240:498,y=compact?186:35,v=compact?294:166
  const dim=`x=${fmt(p.edge!)}   y=${fmt(p.front!)}`
  const text=wait?(zh?'左缘起量':'From left'):selected===1?(zh?'横孔 ⌀16':'Eye ⌀16'):selected===2?'80 × 60 × 16':
    `${body.depth} − ${fmt(body.bore.v)} = ${fmt(body.side)}`
  const eye=selected===1
  return <>
    <Stage3D key={paired?'paired':'one'} x={compact?3:4} y={compact?1:23} w={compact?224:294} h={compact?139:211}
      solid={body.solid} selected={selected} accent={selected===2?'part':'opening'} label={zh?'有两个正交孔的支座':'Bracket with two perpendicular bores'}
      zh={zh} time={wait?0:t} still={still} trying={trying}
      tools={compact?{x:234,y:20,w:162,rows:true}:{x:4,y:252,w:292}}/>
    {!wait&&[0,1,2].map(k=><Pick key={k} x={(compact?234:8)+(k+.5)*(compact?54:94)} y={compact?98:299}
      w={compact?54:94} text={mode(k,zh)} control="feature" active={k===selected} value={k} c={warm}/>)}
    <Txt x={compact?113:150} y={compact?153:18} text={wait?(zh?'拖动旋转 · 双击复位':'Drag to orbit. 2× resets.'):paired&&!trying?dim:(zh?'拖转 · ':'Orbit · ')+dim}
      w={compact?217:282} c={muted} size={16} id="draft-xy"/>
    <Txt x={compact?314:539} y={compact?137:306} text={text} w={compact?160:171} c={eye?warm:blue} bold size={18} id="draft-u"/>
    <Sheet x={x} r={r} y={y} v={v} draw={{body,s,selected,zh,wait}}/>
    {[[x+s*body.length/2,y-11,zh?'主视图':'Front'],[r+s*body.depth/2,y-11,zh?'左视图':'Left'],
      [compact?24:x+s*body.length/2,compact?v+54:306,zh?'俯视图':'Top']].map(([cx,cy,name],i)=><g key={i}>
      <Txt x={+cx!} y={+cy!} w={compact&&i===2?47:112} text={String(name)} c={ink} bold size={16}/>
      <Tap x={+cx!} y={+cy!-5} w={compact&&i===2?46:92} h={28} label={String(name)} control="time" at="keep" value={[1,3,2][i]!}/>
    </g>)}
    {wait&&<Txt x={compact?313:150} y={compact?65:268} w={compact?155:267} text={zh?'标出底孔轴线':'Mark the bore axis'} c={blue} size={18} bold/>}
  </>
}
