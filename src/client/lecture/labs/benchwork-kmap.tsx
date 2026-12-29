import {bits,gray,mapState,minterms,truth,type Implicant} from '../../../model/lecture/labs/benchwork-kmap.js'
import {Guide,Tag,blue,faint,ink,muted,paper,spot,teal,useMark,waitingForMark,warm,type SceneProps} from './paper.js'
import {Label,Tap} from './step-paper.js'
import {Wire,navy,sky} from './devices-paper.js'
import {Scale} from './benchwork-paper.js'

const palette=[teal,warm,blue,'var(--lab-ochre)']
type State=ReturnType<typeof mapState>
type Plan={l:number;r:number;u:number;b:number;cw:number;rh:number}
const tone=(i:number)=>palette[i%4]!
const names=(g:Implicant)=>`${g.term}  {${g.cells.join(', ')}}`

// 首尾列相邻时，圆角框在两侧留出开口，向外的短箭头表示另一半在对边。
function Loop({group,box,k}:{group:Implicant;box:Plan;k:number}){
  const {l,cw,u,rh}=box,c=tone(k),inset=5+3*k
  const rows=group.cells.map(i=>i>>2),cols=group.cells.map(i=>gray.indexOf(i&3))
  const y=u+Math.min(...rows)*rh+inset,h=rh*(1+Math.max(...rows)-Math.min(...rows))-inset*2
  const x=l+Math.min(...cols)*cw+inset,w=cw*(1+Math.max(...cols)-Math.min(...cols))-inset*2
  const radius=Math.min(13,h/2,w/2)
  return <g pointerEvents="none" {...spot('loop'+k,names(group))}>
    {group.wrap?[-1,1].map(side=>{
      const span=cw-inset
      return <g key={side} transform={`translate(${side===-1?l:box.r} ${y}) scale(${-side} 1)`}>
        <path d={`M-4 0H${span-radius}q${radius} 0 ${radius} ${radius}V${h-radius}q0 ${radius} ${-radius} ${radius}H-4`}
          stroke={c} strokeWidth={3.4} fill={c} fillOpacity={.09} strokeLinecap="round"/>
        <Wire d={`M-3 ${h/2-5}l-6 5 6 5`} tone={c} width={2.8}/>
      </g>
    }):<rect x={x} y={y} width={w} height={h} rx={radius} stroke={c} strokeWidth={3.4} fill={c} fillOpacity={.09}/>}
  </g>
}
function Formula({a,zh,trying,hide,x,y,width}:{a:State;zh:boolean;trying:boolean;hide:boolean;x:number;y:number;width:number}){
  if(hide||a.stage<2)return <Label x={x} y={y} width={width} size={18} strong text={zh?'每个 1 至少覆盖一次':'Cover each 1 at least once'} tone={navy}/>
  if(!a.terms)return <Label x={x} y={y} width={width} size={21} strong text="F = 0" tone={navy} id="formula"/>
  const w=Math.min(86,(width-35)/a.terms),l=x-(35+w*a.terms)/2
  return <g {...spot('formula','F = '+a.expr)}>
    <Tag x={l+13} y={y} size={19} color={ink} strong>F =</Tag>
    {a.groups.map((g,j)=>{
      const cx=l+35+w*(j+.5),highlight=a.index<0||a.index===j,c=highlight?tone(j):muted
      return <g key={g.mask}>
        {j>0&&<Tag x={cx-w/2} y={y} size={19} color={ink}>+</Tag>}
        <Label x={cx} y={y} text={g.term} width={w-18} size={22} tone={c} strong id={'term'+j}/>
        {trying&&<g>
          <Guide x={cx-19} u={cx+19} y={y+5} v={y+5} color={c} dash={false} width={a.index===j?3.2:1.6}/>
          <Tap x={cx} y={y-7} w={w-4} h={36} label={a.index===j?(zh?'全部积项':'All terms'):names(g)} control="time" value={a.index===j?6:2+j}/>
        </g>}
      </g>
    })}
  </g>
}
function Reason({a,zh,compact,hide}:{a:State;zh:boolean;compact:boolean;hide:boolean}){
  const x=compact?262:564,y=compact?214:61,w=compact?252:141,g=a.group
  const inf=hide||a.stage<2,full=a.stage===6
  const edge=a.groups.some(g=>g.wrap),c=g?tone(a.index):navy
  const desc=hide?(zh?'按行列定位':'Locate a cell'):inf?(zh?'相邻列只差一位':'One bit differs'):
    g?(g.wrap?(zh?'跨边圈组':'Wraparound'):(zh?`${g.cells.length} 格一组`:`${g.cells.length} ${g.cells.length===1?'cell':'cells'}`)):
    edge?(zh?'两侧边缘相邻':'Edges meet'):(zh?'变量出现次数':'Literal count')
  const why=hide?'A  /  BC':inf?'00 ↔ 10':g?(g.free?(zh?'消去 '+g.free:'Drop '+g.free):(zh?'保留 A, B, C':'Keep A, B, C')):
    full&&edge?'00 ↔ 10':String(a.literals)
  return <g>
    <Label x={x} y={y} width={w} size={17} text={desc} strong tone={c} id="rule"/>
    <Label x={x} y={y+29} width={w} size={18} text={why} strong tone={c} id="reason"/>
  </g>
}
export function Kmap(props:SceneProps){
  const {p,t,zh,trying}=props,compact=!!props.compact,hide=waitingForMark(useMark())
  const a=mapState(p,hide?0:t),single=a.group,visible=!hide&&a.stage>=2
  const h=compact?400:320,tx=compact?8:21,tw=compact?95:127,dy=compact?29:32
  const l=compact?151:207,r=compact?375:472,u=56,b=compact?178:183,cw=(r-l)/4,rh=(b-u)/2
  const color=(j:number)=>single?.cells.includes(j)?tone(a.index):a.index>=0?muted:truth(p,j)?navy:muted
  const button=(i:number,x:number,y:number,w:number,h:number)=>trying&&
    <Tap x={x} y={y} w={w} h={h} control={'m'+i} value={1-truth(p,i)} label={bits(i)+' → '+(1-truth(p,i))}/>
  const word=(zh?'最少积项数  ':'Min terms  ')+(hide?'?':a.terms)
  return <g>
    <g>
      {['m','ABC','F'].map((s,i)=><Tag x={tx+tw*[.1,.49,.88][i]!} y={22} key={s} strong color={navy} size={16}>{s}</Tag>)}
      <Guide x={tx} u={tx+tw} y={31} v={31} dash={false} width={1.9} color={navy}/>
      {minterms.map(i=>{
        const y=32+(i+.5)*dy,live=single?.cells.includes(i),c=color(i),n=truth(p,i)
        return <g key={i} {...spot('truth'+i,`ABC = ${bits(i)}, F = ${n}`)}>
          <rect x={tx} y={y-dy/2} width={tw} height={dy} fill={live?c:sky} opacity={live?.15:i%2?.48:.05}/>
          <Tag x={tx+tw*.1} y={y+6} size={15.5} color={muted}>{i}</Tag>
          <Tag x={tx+tw*.49} y={y+6} size={17} color={c}>{bits(i)}</Tag>
          <Tag x={tx+tw*.88} y={y+6} size={18} strong color={c}>{n}</Tag>
          {button(i,tx+tw/2,y,tw,dy)}
        </g>
      })}
      <Guide x={tx} u={tx+tw} y={32+8*dy} v={32+8*dy} dash={false} width={1.6}/>
    </g>
    <g>
      <Tag x={l-14} y={20} size={16} color={navy} strong>BC</Tag>
      <Guide x={l-37} u={l} y={20} v={u} color={muted} width={1.8} dash={false}/>
      <Tag x={l-29} y={u-2} size={16} color={navy} strong>A</Tag>
      {[0,1].map(row=><Tag key={row} x={l-26} y={u+(row+.5)*rh+6} color={navy} strong size={18}>{row}</Tag>)}
      {gray.map((bc,j)=>{
        const x=l+cw*(j+.5),outer=a.stage===1&&(j===0||j===3)
        return <g key={bc}>
          <Tag x={x} y={u-13} size={18} color={outer?teal:navy} strong>{bits(bc).slice(1)}</Tag>
          {outer&&<Guide x={x-14} u={x+14} y={u-8} v={u-8} color={teal} dash={false} width={3}/>}
          {[0,1].map(row=>{
            const i=4*row+bc,y=u+rh*(row+.5),n=truth(p,i)
            return <g key={i} {...spot('cell'+i,`ABC = ${bits(i)}, F = ${n}`)}>
              <rect x={x-cw/2} y={y-rh/2} width={cw} height={rh} fill={n?sky:paper} stroke={faint} strokeWidth={1.7}/>
              <Tag x={x} y={y+8} size={25} color={color(i)} strong={!!n}>{n}</Tag>
              {button(i,x,y,cw-1,rh-1)}
            </g>
          })}
        </g>
      })}
      <rect x={l} y={u} width={r-l} height={b-u} fill="none" stroke={navy} strokeWidth={1.8}/>
      {visible&&a.groups.map((g,j)=>(!single||a.index===j)&&<Loop key={j} group={g} box={{l,r,u,b,cw,rh}} k={j}/>)}
    </g>
    <Reason a={a} zh={zh} compact={compact} hide={hide}/>
    <Formula a={a} zh={zh} trying={!!trying} hide={hide} x={compact?200:398} y={compact?296:225} width={compact?370:403}/>
    <Label x={compact?200:562} y={compact?335:156} width={compact?310:147} size={19} strong tone={teal} text={word} id="output"/>
    <Scale x={compact?37:203} w={compact?326:397} y={h-(compact?37:45)} min={0} max={4} ticks={[0,1,2,3,4]} value={a.terms} word={word}/>
  </g>
}
