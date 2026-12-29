/** 离线课堂共用导航，仍由正式的 Board 播放每一节。未登记的实验不能生成空入口。 */
import {useLayoutEffect,useRef} from 'react'
import type {Segment} from '../../../src/model/lecture/types.js'
import type {Pair} from './cases.js'

type Unit={title:Pair;rows:[key:string,zh:string,en:string][]}
export type Track={id:string;name:Pair;units:Unit[]}

export function makePaths(tracks:Track[], available:(key:string)=>boolean, lesson:(id:string,zh:boolean)=>Segment) {
  const rows=(t:Track)=>t.units.flatMap(g=>g.rows).filter(([k])=>available(k))
  function progress(key:string){
    const track=tracks.find(t=>rows(t).some(([k])=>k===key))??tracks[0]!
    const list=rows(track),i=list.findIndex(([k])=>k===key)
    return {track,list,i,next:list[i+1]}
  }
  function destination(raw:string){
    const track=tracks.find(t=>t.id===raw)
    if(track)return rows(track)[0]?.[0]
    return undefined
  }

  function pathways(){
    const groups=tracks.map(t=>({title:t.name,keys:rows(t).map(([k])=>k)}))
    const topics:Record<string,Pair>={}
    for(const track of tracks)for(const [k,zh,en] of rows(track))topics[k]=[zh,en]
    return {groups,topics,subject:['Grind','Grind'] as Pair,questions:new Map<string,{missing?:boolean}>(),
      question(_id:string,_zh:boolean):string|undefined{return undefined},
      lesson}
  }

  function Tracks({name,zh}:{name:string;zh:boolean}){
    const {track}=progress(name)
    return <nav className="dt2-path-tabs" aria-label={zh?'选一条路线':'Choose a track'}>
      {tracks.map(t=><a key={t.id} href={'#'+t.id} aria-current={t===track?'page':undefined}>{t.name[zh?0:1]}</a>)}
    </nav>
  }

  function Index({name,zh}:{name:string;zh:boolean}){
    const {track,list}=progress(name)
    const current=useRef<HTMLAnchorElement>(null)
    useLayoutEffect(()=>{
      const a=current.current
      if(a&&a.getBoundingClientRect().height>0)a.scrollIntoView({block:'nearest'})
    },[name])
    return <nav className="dt2-path-index" aria-label={zh?'本路线的课':'Lesson index'}>
      {track.units.map(({title,rows})=><section key={title[1]}>
        <h3>{title[zh?0:1]}</h3>
        {rows.map(([key,cn,en])=>{
          const i=list.findIndex(([k])=>k===key)
          if(i<0)return null
          const active=key===name
          return <a key={key} href={'#'+key} ref={active?current:null} aria-current={active?'step':undefined}>
            <span>{String(i+1).padStart(2,'0')}</span>{zh?cn:en}
          </a>
        })}
      </section>)}
    </nav>
  }

  /** 讲完最后一句再显示下一课。学生仍可以回看前面任一步。 */
  function Continue({name,zh}:{name:string;zh:boolean}){
    const {next}=progress(name)
    if(!next)return null
    return <a className="dt2-path-forward dt2-bound" href={'#'+next[0]}>
      {zh?'下一课':'Next lesson'}<span> · {next[zh?1:2]}</span>
      <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" aria-hidden><path d="m8 5 5 5-5 5" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
    </a>
  }
  return {pathways,progress,destination,Tracks,Index,Continue}
}
