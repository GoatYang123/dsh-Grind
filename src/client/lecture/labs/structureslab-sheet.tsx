import {useContext,type ReactNode} from 'react'
import type {Action,Program} from '../../../model/lecture/labs/structureslab-trace.js'
import {Hand} from '../physics/drag.js'
import {PlaceOnAxis,blue,ink,muted,paper,seq,spot,useMark,waitingForMark,warm,type SceneProps} from './paper.js'
import {line,navy,tint} from './c01-ink.js'
import {Txt} from './p18-ink.js'
import {Tap} from './step-paper.js'

// 问题尚未揭晓时连总步数都不显示。步数本身会透露循环次数或分支。
export function useTraceTime(t:number){
  return waitingForMark(useMark())?0:t
}

type SheetProps={
  scene:SceneProps
  program:Program
  frame:{now:Action<Program>;i:number;end:number}
  answer:number
  children:ReactNode
}
function Prediction({x,y,w,answer,zh}:{x:number;y:number;w:number;answer:number;zh:boolean}){
  const m=useMark()
  if(!m)return null
  const full=waitingForMark(m),{min,max,step}=m.axis
  const unit=w/(max-min),X=(n:number)=>x+(n-min)*unit
  const ticks=Math.round((max-min)/step)
  const gap=full?Math.ceil(ticks/Math.min(9,Math.floor(w/28))):ticks
  return <g>
    {full&&<Txt x={x+w/2} y={y-44} w={w+36} size={18} text={m.label} c={navy} bold/>}
    <path d={`M${x} ${y}h${w}`} stroke={navy} strokeWidth={1.8}/>
    {seq(ticks+1).map(i=>{
      const n=min+step*i,xx=X(n),on=i===ticks||i===0||i%gap===0&&ticks-i>=gap*.6
      return <g key={i}>
        <path d={`M${xx} ${y}v${on?8:3}`} stroke={on?navy:muted} strokeWidth={1.5}/>
        {on&&<Txt x={xx} y={y+26} w={27} size={16} text={String(n)} c={muted}/>}
      </g>
    })}
    {m.value!==undefined&&<g data-mark="" {...spot('prediction',m.describe(m.value))}>
      <path d={`M${X(m.value)} ${y-17}v28`} stroke={warm} strokeWidth={2.4} strokeDasharray="3 3"/>
      <path d={`M${X(m.value)} ${y-11}l-7 -10h14Z`} fill={warm}/>
    </g>}
    {m.phase==='done'&&<>
      <circle data-answer="" cx={X(answer)} cy={y} r={6.5} fill={blue} stroke={paper} strokeWidth={1.6}
        {...spot('reveal',m.label+' '+answer)}/>
      <Txt x={x+w/2} y={y+26} w={w-34} size={16} text={(zh?'结果 ':'Actual ')+answer} c={blue} bold/>
    </>}
    {full&&<PlaceOnAxis x={x-16} y={y-30} width={w+32} height={64} zero={X(0)} unit={unit}/>}
  </g>
}

function Steps({i,end,compact,zh}:{i:number;end:number;compact:boolean;zh:boolean}){
  const hand=useContext(Hand)
  const x=compact?324:519,y=compact?371:289
  // 对比时 B 可能早已结束。步进仍推进两组的公共时钟，各自行号按本组已提交步骤显示。
  const n=Math.floor(hand?.t??i),max=hand?.duration??end
  return <g>
    <Txt x={x} y={compact?333:y+6} w={98} text={`${i} / ${end}`} size={17} c={muted}/>
    {hand&&[-1,1].map(d=>{
      const cx=x+d*(compact?34:81),ok=n+d>=0&&n+d<=max
      const label=d<0?zh?'上一条指令':'Previous instruction':zh?'下一条指令':'Next instruction'
      return <g key={d}>
        <rect x={cx-26} y={y-18} rx={9} width={52} height={36} fill={ok?tint(blue,7):paper} stroke={ok?blue:line} strokeWidth={1.7}/>
        <path transform={`translate(${cx} ${y}) scale(${d} 1)`} d="M-9 0H9M2 -7L9 0L2 7" fill="none" stroke={ok?blue:line} strokeWidth={2.7}/>
        {ok&&<Tap x={cx} y={y} w={61} h={46} label={label} control="time" value={n+d} at="keep"/>}
      </g>
    })}
  </g>
}

/** 上/左是同一幅 400×230 教具，下/右为程序。指令高亮、算式与图均取自本帧。 */
export function Sheet({scene,program,frame,answer,children}:SheetProps){
  const {zh}=scene,compact=!!scene.compact
  const mark=useMark(),waiting=waitingForMark(mark)
  const {now,i,end}=frame,entries=Object.entries(program)
  const cx=compact?324:519,cw=compact?138:222
  const codeX=compact?5:402,codeW=compact?238:234
  const pitch=Math.min(compact?24:29,(compact?156:188)/entries.length)
  const base=(compact?316:162)-(entries.length-1)*pitch/2
  const title=program[now.op]![zh?1:2]
  return <>
    <g transform={compact?undefined:'translate(0 45) scale(.98)'}>{children}</g>
    <path d={compact?'M9 232H391':'M394 12V308'} stroke={line} strokeWidth={1.1}/>
    {waiting?<g>
      <Txt x={compact?200:519} y={compact?263:73} w={compact?369:225} text={zh?'先猜再逐行验证':'Predict, then step through'} c={muted} size={17}/>
      <Prediction x={compact?30:420} y={compact?350:190} w={compact?340:198} answer={answer} zh={zh}/>
    </g>:<g data-instruction={now.op} data-step={i}>
      {compact&&<path d="M248 245V389" stroke={line} strokeWidth={1.1}/>}
      {entries.map(([op,[code,cn,en]],j)=>{
        const on=op===now.op,y=base+j*pitch,word=`${j+1} · ${zh?cn:en} · ${code.trim()}`
        return <g key={op} data-instruction-row={op} data-active={on?'':undefined} {...spot('code-'+op,word)}>
          {on&&<>
            <path d={`M${codeX} ${y-pitch*.46}h${codeW}l-3 ${pitch*.93}h-${codeW-3}z`} fill={tint(blue,13)}/>
            <path d={`M${codeX} ${y-pitch*.43}v${pitch*.86}`} stroke={blue} strokeWidth={3.4}/>
          </>}
          <text className="dt2-lab-bare" x={codeX+14} y={y+5.5} fontSize={15.5} textAnchor="middle" fill={on?blue:muted} fontWeight={on?750:470}>{j+1}</text>
          <text className="dt2-lab-bare" x={codeX+29} y={y+5.5} fontFamily="ui-monospace, Menlo, Consolas, monospace"
            style={{whiteSpace:'pre'}} fontSize={Math.min(compact?16:16.5,(codeW-34)/(.62*code.length))} fill={on?blue:ink}
            fontWeight={on?730:470}>{code}</text>
        </g>
      })}
      <Txt x={cx} y={compact?265:26} w={cw} text={title} c={navy} size={18} bold id="instruction"/>
      <Txt x={cx} y={compact?295:54} w={cw} text={now.detail[zh?0:1]} c={blue} size={20} bold id="operation"/>
      {mark?.phase==='done'?<Prediction x={compact?271:429} y={compact?353:281} w={compact?106:180} answer={answer} zh={zh}/>:
        <Steps compact={compact} i={i} end={end} zh={zh}/>}
    </g>}
  </>
}
