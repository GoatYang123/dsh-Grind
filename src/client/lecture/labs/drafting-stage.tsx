import {useContext,useEffect,useLayoutEffect,useRef,useState,type PointerEvent,type ReactNode} from 'react'
import {clamp} from '../../../model/lecture/labs/lab-kit.js'
import type {Solid} from '../../../model/lecture/labs/drafting-solid.js'
import {Hand} from '../physics/drag.js'
import {blue,faint,ink,muted,spot,useMark,waitingForMark} from './paper.js'
import {Txt} from './p18-ink.js'
import {fit,hitAt,iso,presets,rotate,tour,type Camera,type Viewport} from './drafting-camera.js'
import {raster,render,type Paint,type Raster} from './drafting-render.js'

const usePaint=typeof window==='undefined'?useEffect:useLayoutEffect
interface Film {image:ImageData;buffers:Raster;key:string}
interface Box {x:number;y:number;w:number;h:number}

/** The canvas is part of the offline classroom SVG. Its only backing store is the
 * depth-tested software image. Theme changes repaint even if the lab is paused. */
function Film3D({solid,f,selected,accent,fast}:{solid:Solid;f:Viewport;selected:number;accent:Paint['accent'];fast:boolean}){
  const ref=useRef<HTMLCanvasElement>(null),last=useRef<Film|null>(null)
  const [dark,theme]=useState(()=>typeof document!=='undefined'&&document.body.hasAttribute('data-ds-dark-theme'))
  usePaint(()=>{
    const observer=new MutationObserver(()=>theme(document.body.hasAttribute('data-ds-dark-theme')))
    observer.observe(document.body,{attributes:true,attributeFilter:['data-ds-dark-theme']})
    return ()=>observer.disconnect()
  },[])
  usePaint(()=>{
    const canvas=ref.current
    if(!canvas)return
    const res=fast?1.15:Math.min(2.8,Math.max(2.2,window.devicePixelRatio*1.25))
    const width=Math.round(f.w*res),height=Math.round(f.h*res)
    const key=JSON.stringify([solid,f,selected,accent,dark,width,height])
    if(last.current?.key===key)return
    const ctx=canvas.getContext('2d')
    if(!ctx)return
    if(!last.current||width!==canvas.width||height!==canvas.height){
      canvas.width=width;canvas.height=height
      last.current={image:ctx.createImageData(width,height),buffers:raster(width*height),key}
    }
    const film=last.current
    render(solid,f,{selected,accent,dark},film.image.data,film.buffers,width,height,fast)
    ctx.putImageData(film.image,0,0)
    film.key=key
  })
  return <foreignObject x={0} y={0} width={f.w} height={f.h} pointerEvents="none" aria-hidden="true">
    <canvas ref={ref} data-solid="orthographic" data-eye={f.eye.map(v=>+v.toFixed(5)).join(',')}
      data-scale={f.scale} style={{width:'100%',height:'100%',display:'block'}}/>
  </foreignObject>
}

interface Props extends Box {
  solid:Solid; selected:number; zh:boolean; label:string
  tools:{x:number;y:number;w:number;rows?:boolean}
  home?:Camera
  /** Only the first-angle lesson uses its clock to orbit. Other clocks move physical parts. */
  time?:number
  trying?:boolean|undefined
  still?:boolean|undefined
  accent?:Paint['accent']
  overlay?:(f:Viewport)=>ReactNode
  control?:string
}
type Pose={c:Camera;zoom:number;dx:number;dy:number;time:number|undefined}
type Finger={x:number;y:number}
type Hold={pose:Pose;initial:Pose|null;start:Finger;inverse:DOMMatrix;points:Map<number,Finger>;tap:boolean}
const homePose=(c:Camera,time?:number):Pose=>({c,zoom:1,dx:0,dy:0,time})
const zoomed=(p:Pose,k:number):Pose=>({...p,zoom:clamp(p.zoom*k,.65,3.2)})
const gap=(a:Finger,b:Finger)=>Math.hypot(a.x-b.x,a.y-b.y)
function position(e:PointerEvent,inv:DOMMatrix){
  const v=new DOMPoint(e.clientX,e.clientY).matrixTransform(inv)
  return {x:v.x,y:v.y}
}

export function Stage3D({x,y,w,h,solid,selected,label,zh,tools,home=iso,time,trying,still,accent='opening',control='feature',overlay}:Props){
  const hand=useContext(Hand),mark=useMark()
  // 先从各面看清实体再落笔。预测时只有相机能动，零件、剖面、时钟和答案保持原样。
  const preview=waitingForMark(mark)&&!mark?.choice
  const canTurn=!!hand||preview
  const previousTap=useRef<{at:number;start:Finger}|null>(null)
  const press=useRef<{id:number;x:number;y:number}|null>(null)
  const held=useRef<Hold|null>(null),target=useRef<SVGRectElement>(null)
  const [manual,set]=useState<Pose|null>(null),[moving,move]=useState(false)
  const automatic=homePose(time===undefined?home:tour(time),time)
  const pose=manual&&manual.time===time?manual:automatic
  const f=fit(solid,pose.c,w,h,pose.zoom)
  f.ox+=pose.dx;f.oy+=pose.dy
  function pan(p:Pose,dx:number,dy:number){
    return {...p,dx:clamp(p.dx+dx,-w*.45,w*.45),dy:clamp(p.dy+dy,-h*.45,h*.45)}
  }
  // Let the student's orientation survive dimension edits, but not a return to the lecture.
  usePaint(()=>{
    if(!trying){held.current=null;previousTap.current=null;move(false);set(null)}
  },[trying,preview])
  usePaint(()=>{if(manual&&time!==manual.time&&!held.current)set(null)},[time])
  function change(p:Pose){
    if(!canTurn)return
    hand?.change('time',hand.t,'keep','pick')
    set(p)
  }
  function preset(i:number){
    if(!hand){
      if(preview)set(i?homePose(presets[i]!,time):null)
      return
    }
    if(time!==undefined){
      hand.change('time',i,'keep','pick')
      set(null)
    }else change(homePose(i?presets[i]!:home))
  }
  usePaint(()=>{
    const el=target.current
    if(!el||!canTurn)return
    function wheel(e:WheelEvent){
      if(document.activeElement!==el&&!e.ctrlKey)return
      e.preventDefault();e.stopPropagation()
      change(zoomed(pose,Math.exp(-clamp(e.deltaY,-120,120)*.0026)))
    }
    el.addEventListener('wheel',wheel,{passive:false})
    return ()=>el.removeEventListener('wheel',wheel)
  })
  function down(e:PointerEvent<SVGRectElement>){
    if(!canTurn||e.button!==0)return
    const el=e.currentTarget,inv=el.getScreenCTM()?.inverse()
    if(!inv)return
    e.preventDefault();e.stopPropagation();el.focus({preventScroll:true});el.setPointerCapture(e.pointerId)
    if(!held.current){
      const start=position(e,inv)
      held.current={pose,initial:manual,start,inverse:inv,tap:true,points:new Map()}
      hand?.change('time',hand.t,'keep','hold')
    }
    const a=held.current
    a.points.set(e.pointerId,position(e,a.inverse))
    if(a.points.size>1)a.tap=false
  }
  function turn(e:PointerEvent<SVGRectElement>){
    const a=held.current,old=a?.points.get(e.pointerId)
    if(!a||!old)return
    const q=position(e,a.inverse)
    if(a.tap&&gap(a.start,q)<3)return
    a.tap=false
    a.points.set(e.pointerId,q)
    const dx=q.x-old.x,dy=q.y-old.y
    let p=a.pose
    if(a.points.size===2){
      const other=[...a.points.values()].find(v=>v!==q)!
      p=pan(zoomed(p,Math.max(8,gap(q,other))/Math.max(8,gap(old,other))),dx/2,dy/2)
    }else if(e.shiftKey)p=pan(p,dx,dy)
    else p={...p,c:rotate(p.c,180*Math.hypot(dx,dy)/Math.min(h,w*.86),dy,dx)}
    a.pose=p;set(p);move(true)
  }
  function release(e:PointerEvent<SVGRectElement>){
    const a=held.current
    if(!a||!a.points.has(e.pointerId))return
    if(e.type==='pointerup')turn(e)
    a.points.delete(e.pointerId)
    if(a.points.size)return
    held.current=null;move(false)
    if(e.type!=='pointerup'){
      set(a.initial);previousTap.current=null
      hand?.change('time',hand.t,'keep','cancel')
      return
    }
    if(!hand){
      // Blocking pinch-to-scroll also stops some touch browsers from emitting dblclick.
      const prev=previousTap.current
      const tap=a.tap&&e.pointerType!=='mouse'
      if(tap&&prev&&e.timeStamp-prev.at<380&&gap(a.start,prev.start)<10){
        previousTap.current=null;set(null)
      }else previousTap.current=tap?{at:e.timeStamp,start:a.start}:null
      return
    }
    const part=a.tap?hitAt(solid,f,a.start.x,a.start.y):-1
    if(part>=0)hand.change(control,part,'keep','pick')
    else hand.change('time',hand.t,'keep','drop')
  }
  const info=zh?'拖动旋转，双指缩放。方向键旋转，按住 Shift 平移，加减号缩放，Home 复位。':
    'Drag to orbit, pinch to zoom. Arrow keys turn, Shift pans, + and − zoom, Home resets.'
  const keys=zh?['主','俯','左','−','复位','＋']:['Front','Top','Left','−','Reset','+']
  const names=zh?['从正面看','从上面看','从左面看','缩小实体','复位视角','放大实体']:
    ['Look from front','Look from top','Look from left','Zoom out','Reset view','Zoom in']
  const cols=tools.rows?3:6,d=tools.w/cols
  const apply=(i:number)=>i<3?preset(i+1):i===4?preset(0):change(zoomed(pose,i===3?.8:1.25))
  return <g data-stage3d="" role="group" aria-label={label}>
    <g transform={`translate(${x} ${y})`} {...spot('draft-solid',label,'weak')}>
      <Film3D solid={solid} f={f} selected={selected} accent={accent} fast={moving||still===false}/>
      {overlay?.(f)}
      {canTurn&&<rect ref={target} width={w} height={h} rx={9} role="group" tabIndex={0}
        data-orbit="" aria-label={info} className="dt2-lab-drag" fill="transparent" stroke="transparent" style={{fill:'transparent',outline:'none',touchAction:'none',cursor:moving?'grabbing':'grab'}}
        onPointerDown={down} onPointerMove={turn} onPointerUp={release} onLostPointerCapture={release} onPointerCancel={release}
        onDoubleClick={()=>preset(0)} onKeyDown={e=>{
          const k=e.key,dx=k==='ArrowRight'?1:k==='ArrowLeft'?-1:0,dy=k==='ArrowDown'?1:k==='ArrowUp'?-1:0
          if(dx||dy)change(e.shiftKey?pan(pose,10*dx,10*dy):{...pose,c:rotate(pose.c,15,dy,dx)})
          else if(k==='+'||k==='='||k==='-')apply(k==='-'?3:5)
          else if(k==='Home'||/^[0-3]$/.test(k))preset(k==='Home'?0:Number(k))
          else return
          e.stopPropagation();e.preventDefault()
        }}><title>{info}</title></rect>}
    </g>
    {hand&&keys.map((word,i)=>{
      const cx=tools.x+(i%cols+.5)*d,cy=tools.y+Math.floor(i/cols)*36
      const c=i<3?presets[i+1]:undefined,on=c&&c.eye.every((v,j)=>Math.abs(v-pose.c.eye[j]!)<1e-5)
      return <g key={word}>
        {i===3&&cols===6&&<path d={`M${cx-d/2} ${cy-10}v20`} stroke={faint}/>}
        <Txt x={cx} y={cy+5} size={i===3||i===5?20:16} text={word} w={d-5} c={on?blue:i===4?muted:ink} bold={!!on}/>
        {on&&<path d={`M${cx-8} ${cy+11}h16`} stroke={blue} strokeWidth={2.4}/>}
        <rect x={cx-d/2+1} y={cy-16} width={d-2} height={32} rx={7} fill="transparent" stroke="transparent"
          role="button" tabIndex={0} aria-label={names[i]} data-camera={i} className="dt2-lab-drag" style={{cursor:'pointer',outline:'none'}}
          onPointerDown={e=>{
            if(!e.isPrimary||e.button!==0)return
            e.preventDefault();e.stopPropagation()
            e.currentTarget.focus({preventScroll:true});e.currentTarget.setPointerCapture(e.pointerId)
            press.current={id:e.pointerId,x:e.clientX,y:e.clientY}
          }}
          onPointerCancel={()=>{press.current=null}}
          onPointerUp={e=>{
            const a=press.current
            if(!a||a.id!==e.pointerId)return
            press.current=null;e.preventDefault();e.stopPropagation()
            if(Math.hypot(e.clientX-a.x,e.clientY-a.y)<13)apply(i)
          }}
          onClick={e=>{e.stopPropagation();if(!e.detail)apply(i)}} onKeyDown={e=>{
            if(e.key===' '||e.key==='Enter'){e.preventDefault();e.stopPropagation();apply(i)}
          }}><title>{names[i]}</title></rect>
      </g>
    })}
  </g>
}
