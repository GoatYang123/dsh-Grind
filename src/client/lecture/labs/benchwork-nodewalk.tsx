import {fmt} from '../../../model/lecture/labs/lab-kit.js'
import {nodeResult} from '../../../model/lecture/labs/benchwork-nodewalk.js'
import {Arrow,Guide,Tag,blue,muted,spot,teal,useMark,waitingForMark,warm,type SceneProps} from './paper.js'
import {Label,Tap} from './step-paper.js'
import {Ground,Junction,Resistor,Wire,layout,navy} from './devices-paper.js'
import {Ohms,Scale,Supply,num} from './benchwork-paper.js'

type Point=ReturnType<typeof nodeResult>
const tone=[blue,warm,teal]
const relation=(a:number,b:number,c:number)=>Math.abs(Number(fmt(a,4))+Number(fmt(b,4))-Number(fmt(c,4)))<1e-10?'=':'≈'
const signed=(v:number)=>v<0?'('+num(v,4)+')':num(v,4)

function Network({a,w,hide,trying,zh}:{a:Point;w:number;hide:boolean;trying:boolean;zh:boolean}){
  const c=w/2,top=45,b=194,l=32,r=w-l
  return <g>
    {[true,false].map(left=>{
      const i=left?0:1,s=left?1:-1,x=left?l:r,hot=!hide&&a.phase===3+i
      const id=left?'e1':'e2',letter=left?'₁':'₂',hue=tone[i]!,v=left?a.e1:a.e2,d=left?a.r1:a.r2
      const value=left?a.i1:a.i2,cx=(c+x)/2,adj=(c-x)*.15
      const word=zh?(left?'左回路':'右回路'):(left?'Left loop':'Right loop')
      const width=Math.abs(c-x)*.52,dir=value>0?1:-1
      return <g key={id}>
        {hot&&<rect x={Math.min(x,c)+1} y={top} width={Math.abs(c-x)-2} height={b-top} fill={hue} opacity={.09} rx={3}/>}
        <Wire d={`M${c} ${top}H${x}V${b}H${c}`} width={hot?3.6:2.4} tone={hot?hue:navy}/>
        <Supply x={x} y={123} id={id} value={v} trying={trying}/>
        <Ohms x={cx} y={top} n={d} id={left?'r1':'r2'} word={`R${letter} ${num(d)} kΩ`}
          w={width} trying={trying} tone={hide?navy:hue}/>
        <Label x={x+s*(7+w*.104)} y={178} width={w*.208} size={16} text={`E${letter} ${num(v)} V`} tone={navy} strong/>
        <Arrow x1={cx-adj} y1={90} x2={cx+adj} y2={90} width={1.6} color={muted}/>
        <Label x={cx} y={80} width={Math.abs(c-x)-14} size={16} strong
          text={hide?'I'+letter:`I${letter} ${num(value,4)} mA`} tone={hide?navy:hue} id={left?'i1':'i2'}/>
        {!hide&&value!==0&&<Arrow x1={x+s*(16-12*dir)} y1={top} x2={x+s*(16+12*dir)} y2={top} color={hue} width={3.1}/>}
        {!hide&&<g {...spot(left?'left':'right',word)}>
          <Tag x={c-s*.117*w} y={173} size={18} strong color={hot?hue:muted}>{left?'↻ L':'R ↺'}</Tag>
          {trying&&<Tap x={c-s*.117*w} y={167} w={50} h={43} label={word} control="time" value={left?4.5:6}/>}
        </g>}
      </g>
    })}
    <Wire d={`M${c} ${top}V${b}`} tone={hide?navy:teal} width={a.phase>=3?3.5:2.5}/>
    {!hide&&a.i3>0&&<Arrow x1={c} x2={c} y1={56} y2={88} color={teal} width={3.3}/>}
    <Arrow x1={c-15} x2={c-15} y1={63} y2={89} width={1.6} color={muted}/>
    <g transform={`translate(${c} 124) rotate(90)`}>
      <Resistor x={0} y={0} w={58} name="r3" label={`R₃ ${num(a.r3)} kΩ`} setting={a.r3} min={1} max={12} hide={!trying}/>
    </g>
    <Label x={c-.168*w} y={130} size={16} strong width={w*.234} text={`R₃ ${num(a.r3)} kΩ`} tone={navy}/>
    <Label x={c+.177*w} y={130} size={16} strong width={w*.27} text={hide?'I₃':`I₃ ${num(a.i3,4)} mA`} id="i3" tone={hide?navy:teal}/>
    <Junction x={c} y={top}/><Junction x={c} y={b}/><Ground x={c} y={b}/>
    {!hide&&a.phase<3&&<circle cx={c} cy={top} r={12} fill="none" stroke={teal} strokeWidth={1.9} strokeDasharray="4 3"/>}
    <Tag x={c} y={24} size={18} color={navy} strong>X</Tag>
    {trying&&<Tap x={c} y={34} w={46} h={57} label={zh?'节点 X 的方程':'Node X equation'} control="time" value={1.5}/>}
  </g>
}

function Terms({a,w,zh}:{a:Point;w:number;zh:boolean}){
  const expanded=a.phase!==0
  const tops=[num(a.e1)+' − VX',num(a.e2)+' − VX','VX'],bottoms=[a.r1,a.r2,a.r3]
  const line=a.phase===2?`${num(a.sum,4)} mS × VX ${Math.abs(Number(fmt(a.sum,4))*a.vx-Number(fmt(a.drive,4)))<1e-10?'=':'≈'} ${num(a.drive,4)} mA`:
    a.phase===0?`${signed(a.i1)} + ${signed(a.i2)} ${relation(a.i1,a.i2,a.i3)} ${num(a.i3,4)} mA`:(zh?'电压用 V，电阻用 kΩ':'Volts over kΩ give mA')
  return <g {...spot('terms','I₁ + I₂ = I₃')}>
    {['I₁','I₂','I₃'].map((k,i)=>{
      const cx=w*[.156,.528,.879][i]!,span=w*(i===2?.197:.292)
      return <g key={k}>
        <Label x={cx} y={expanded?24:51} width={span} size={expanded?17:22} strong text={expanded?tops[i]!:k} tone={tone[i]!}/>
        {expanded&&<>
          <Wire d={`M${cx-span/2} 34h${span}`} width={1.65} tone={tone[i]!}/>
          <Tag x={cx} y={56} size={17} strong color={tone[i]!}>{bottoms[i]}</Tag>
        </>}
      </g>
    })}
    <Tag x={w*.342} y={expanded?41:51} size={20} strong>+</Tag>
    <Tag x={w*.73} y={expanded?41:51} size={20} strong>=</Tag>
    <Label x={w/2} y={87} size={17} width={w-8} text={line} tone={navy} id="kcl"/>
  </g>
}
function Walk({a,w,zh}:{a:Point;w:number;zh:boolean}){
  const left=a.phase===3,v=left?a.e1:a.e2,d=v-a.vx
  const hue=left?blue:warm,Y=(n:number)=>58-3*n
  const x0=17,x1=w*.334,x2=w*.664,x3=w-17
  const word=zh?'沿回路的电位':'Potential along the loop'
  return <g {...spot('walk',word)}>
    <Guide x={x0} y={58} u={x3} v={58} color={muted}/>
    {[[x0,58,x1,Y(v)],[x1,Y(v),x2,Y(a.vx)],[x2,Y(a.vx),x3,58]].map(([x,y,u,z],i)=>
      <Arrow key={i} x1={x!} y1={y!} x2={u!} y2={z!} color={i===2?teal:hue} width={2.7}/>)}
    {[0,v,a.vx,0].map((n,i)=>{
      const x=[x0,x1,x2,x3][i]!,y=Y(n)
      return <g key={i}><circle cx={x} cy={y} r={3.8} fill={navy}/>
        <Tag x={x} y={y-8} size={16} color={navy} strong>{['0',left?'E₁':'E₂','X','0'][i]}</Tag>
      </g>
    })}
    <Label x={w/2} y={88} size={18} strong width={w-8} tone={navy} id="kvl"
      text={`+${num(v)} ${d<0?'+':'−'} ${num(Math.abs(d),4)} − ${num(a.vx,4)} ${relation(v,-d,a.vx)} 0 V`}/>
  </g>
}
export function NodeWalk(props:SceneProps){
  const {p,t,zh,compact,trying}=props,{w,h}=layout(props),hide=waitingForMark(useMark()),a=nodeResult(p,t)
  const side=compact?400:342,rw=compact?w:w-side,left=compact?0:side
  const ans=`VX = ${num(a.vx,4)} V`
  return <g>
    <g transform={`translate(0 ${compact?0:45})`}>
      <Network a={a} w={side} zh={zh} trying={!!trying} hide={hide}/>
    </g>
    <g transform={`translate(${left} ${compact?222:54})`}>
      {hide?<g>
        <Label x={rw/2} y={39} text="I₁ + I₂ = I₃" strong size={21} width={rw-10} tone={navy}/>
        <Label x={rw/2} y={79} text={zh?'箭头是参考方向':'Arrows set positive directions'} size={17} width={rw-10} tone={muted}/>
      </g>:a.phase<3?<Terms a={a} w={rw} zh={zh}/>:<Walk a={a} w={rw} zh={zh}/>}
    </g>
    <Label x={left+rw/2} y={compact?337:199} width={rw-10} text={hide?'VX = ? V':ans} tone={teal} strong size={19} id="output"/>
    <Scale x={left+24} y={h-(compact?37:72)} w={rw-48} min={0} max={12} ticks={[0,3,6,9,12]} value={a.vx} word={ans}/>
  </g>
}
