/**
 * 主图：一节课从头用到尾的那一张。新东西一样样长上去，旧的挪、变淡、换字，画面放不下了就慢慢往后退。
 * 小零件有空着的手时，学习者自己也能点一下接着拼；拼的只在他眼前，导师往下画就收起来。
 */
import type { ReactNode } from 'react'
import { useMemo, useState } from 'react'

import { plainMath } from '../../../model/lecture/ink.js'
import { BLOCK_R, boundsOf, centreOf, corners, endsOf, freeHands, FRAME, grown, labelAt, placesOf, REACH, reach, rectOf, tagsOf, THING_PX, THING_SCALE, turned, wordsOf } from '../../../model/lecture/scene.js'
import type { Places, Rect, ScenePart, Vec } from '../../../model/lecture/scene.js'
import { opened } from '../../../model/lecture/solid.js'
import { ThingArt } from '../../ui/things.js'
import { spot } from '../circle/spots.js'
import { domId, isCopy } from '../fold.js'
import type { Item } from '../fold.js'
import type { LecturePlayer } from '../player.js'
import { useText } from '../text.js'
import { clamp01, ease, useProgress } from './progress.js'
import { sketchBox } from './sketch.js'

type SceneItem = Extract<Item, { kind: 'scene' }>
const WIDEST = 680
/** 学习者自己最多接这么多块。 */
const MOST_OWN = 30
const mix = (a: number, b: number, t: number): number => a + (b - a) * t
const blend = (a: Vec, b: Vec, t: number): Vec => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t) })
const SOLID: Readonly<Record<string, number>> = { faint: 0.3, gone: 0 }
const solid = (part: ScenePart | undefined): number => SOLID[part?.look ?? 'plain'] ?? 1
/** 先画图形，再画线，再画东西，字在最上面。 */
const ORDER: readonly ScenePart['is'][] = ['shape', 'solid', 'line', 'dot', 'block', 'thing', 'box', 'text', 'word']

interface State { readonly parts: readonly ScenePart[]; readonly places: Places; readonly tags: ReadonlyMap<string, Vec>; readonly view: Rect; readonly px: number }
function stateOf(parts: readonly ScenePart[], w: number, h: number): State {
  const places = placesOf(parts)
  const view = boundsOf(parts, places)
  const px = Math.min(w / view.w, h / view.h)
  return { parts, places, view, px, tags: tagsOf(parts, places, px) }
}
const EMPTY: readonly ScenePart[] = []

/** 刚接上的这块，另一只手正好碰到了别的零件：这一圈有几块。没合上就是 0。 */
function ringOf(parts: readonly ScenePart[], last: string): number {
  const places = placesOf(parts)
  const blocks = parts.filter(({ is }) => is === 'block').map(({ id }) => ({ id, at: places.get(id)! }))
  const near = (id: string): string[] => { const { hands, x, y } = places.get(id)!; return hands.flatMap((way) => { const end = reach({ x, y }, way, REACH * 2); return blocks.filter(({ at }) => Math.hypot(at.x - end.x, at.y - end.y) < 0.6).map((one) => one.id) }) }
  let best = 0
  for (const first of near(last)) {
    const seen = new Map([[first, 1]])
    const queue = [first]
    for (let id = queue.shift(); id !== undefined; id = queue.shift()) for (const next of near(id)) {
      if (seen.has(next) || (next === last && id === first)) continue
      seen.set(next, seen.get(id)! + 1)
      queue.push(next)
    }
    const size = seen.get(last)
    if (size !== undefined && (best === 0 || size < best)) best = size
  }
  return best
}

function Written({ part, at, className }: { readonly part: ScenePart; readonly at: Vec; readonly className: string }): ReactNode {
  const { text, note, h } = wordsOf(part)
  const top = at.y - h / 2
  return (
    <>
      {text.map((line, i) => <text key={`t${i}`} className={className} x={at.x} y={top + 15 + i * 20}>{line}</text>)}
      {note.map((line, i) => <text key={`n${i}`} className="dt2-wb-scene-note" x={at.x} y={top + text.length * 20 + 13 + i * 17}>{line}</text>)}
    </>
  )
}

/** `free`：导师没在讲，学习者可以自己动手接。 */
export function SceneCard({ item, player, width, free }: { readonly item: SceneItem; readonly player: LecturePlayer; readonly width: number; readonly free: boolean }): ReactNode {
  const { spots, scene: copy } = useText()
  const latest = item.grows.at(-1)
  const grown01 = useProgress(player, latest?.beat ?? item.beat)
  const w = Math.min(width, WIDEST)
  const h = Math.round((w * FRAME.h) / FRAME.w)
  const [mine, setMine] = useState<{ readonly step: number; readonly parts: readonly ScenePart[] } | null>(null)
  const steps = item.grows.length
  const plain = (part: ScenePart): ScenePart => ({ ...part, ...(part.text ? { text: plainMath(part.text) } : {}), ...(part.note ? { note: plainMath(part.note) } : {}) })
  const [before, after] = useMemo(() => {
    const base = item.action.parts.map(plain).flatMap(opened)
    const all = item.grows.map(({ action: { add, change, ...rest } }) => ({ ...rest, add: add?.map(plain), change: change?.map((one) => plain(one as ScenePart)) }))
    const last = all.at(-1)
    const old = last ? all.slice(0, -1).reduce(grown, base) : isCopy(item) ? base : EMPTY
    return [stateOf(old, w, h), stateOf(last ? grown(old, last) : base, w, h)]
  }, [item.action, steps, w, h])
  const settled = grown01 === 1
  const own = settled && mine?.step === steps ? mine.parts : EMPTY
  const now = useMemo(() => (own.length > 0 ? stateOf([...after.parts, ...own], w, h) : after), [after, own, w, h])

  const p = ease(grown01)
  const view = { x: mix(before.view.x, now.view.x, p), y: mix(before.view.y, now.view.y, p), w: mix(before.view.w, now.view.w, p), h: mix(before.view.h, now.view.h, p) }
  const px = Math.min(w / view.w, h / view.h)
  const toPx = ({ x, y }: Vec): Vec => ({ x: (x - view.x - view.w / 2) * px + w / 2, y: (y - view.y - view.h / 2) * px + h / 2 })
  const old = new Map(before.parts.map((part) => [part.id, part]))
  const kept = new Set(now.parts.map(({ id }) => id))
  const fresh = now.parts.filter(({ id }) => !old.has(id)).map(({ id }) => id)
  const order = new Map(fresh.map((id, i) => [id, i]))
  // 一样样出来：多的时候挨得紧一点，总共不超过这一步的时间
  const lag = fresh.length > 1 ? Math.min(0.72, 0.24 * fresh.length) / (fresh.length - 1) : 0
  const showing = (id: string): number => { const i = order.get(id); return i === undefined || settled ? 1 : clamp01((grown01 - i * lag) / (1 - (fresh.length - 1) * lag)) }
  const spotOf = (state: State, id: string): Vec | undefined => state.tags.get(id) ?? state.places.get(id)
  const whereIs = (id: string): Vec | undefined => { const [a, b] = [spotOf(before, id), spotOf(now, id)]; return a && b ? blend(a, b, p) : b ?? a }

  const draw = (part: ScenePart): ReactNode => {
    const was = old.get(part.id)
    const leaving = !kept.has(part.id)
    const show = leaving ? 1 - p : showing(part.id)
    if (show <= 0) return null
    const opacity = leaving ? (1 - p) * solid(was) : (was ? mix(solid(was), solid(part), p) : solid(part) * Math.min(1, show * 1.6))
    // 换了字：旧的淡下去，新的再出来
    const swap = was !== undefined && !leaving && (was.text !== part.text || was.note !== part.note)
    const said = swap && grown01 < 0.5 ? was : part
    const look = (grown01 < 0.5 && was ? was : part).look
    const tone = (grown01 < 0.5 && was ? was : part).tone
    const common = { 'data-look': look, 'data-tone': tone, 'data-part': part.id }
    // 立体图形上的一条棱，圈到了就叫它「AB」
    const named = part.text ?? (part.is === 'line' && part.of ? part.id.slice(part.of.length + 1) : undefined)
    const quote = named ? spots.quote(named.replace(/\n/g, ' ')) : undefined
    if (part.is === 'line') {
      const state = leaving ? before : now
      const spread = new Map([...state.places].map(([id, place]) => [id, { ...place, ...whereIs(id) }]))
      const ends = endsOf(part, state.parts.map((one) => { const at = whereIs(one.id); return at ? { ...one, x: at.x, y: at.y } : one }), spread, px)
      if (!ends) return null
      const about = centreOf(part, state.places)
      const [a, b] = ends
      return (
        <g key={part.id} {...common} opacity={opacity} className="dt2-wb-scene-line">
          {Array.from({ length: part.around ?? 1 }, (_, i) => {
            const [from, to] = [a, b].map((end) => toPx(turned(end, about, (360 / (part.around ?? 1)) * i))) as [Vec, Vec]
            return <path key={i} {...spot(`p${part.id}`, quote ?? spots.sceneLine, 'line')} data-thick={part.thick ? '' : undefined} d={`M${from.x} ${from.y}L${to.x} ${to.y}`} pathLength={look === 'ghost' ? undefined : 1} strokeDasharray={look === 'ghost' ? '3 7' : '1 1'} strokeDashoffset={look === 'ghost' ? undefined : 1 - ease(show)} markerEnd={part.arrow && show > 0.96 ? `url(#dt2-wb-tip-${domId(item.at)})` : undefined} />
          })}
          {said.text && <g opacity={swap ? Math.abs(grown01 - 0.5) * 2 : clamp01(show * 2 - 1)}><text className="dt2-wb-scene-aside" {...spot(`p${part.id}`, quote ?? '')} {...((): Vec => { const mid = toPx(labelAt([a, b], said.text, state.parts, spread, px)); return { x: mid.x, y: mid.y + 5 } })()}>{said.text}</text></g>}
        </g>
      )
    }
    const at = whereIs(part.id)
    if (!at || part.is === 'solid') return null
    const c = toPx(at)
    if (part.is === 'dot') {
      const way = (leaving ? before : now).places.get(part.id)?.hands[0] ?? -45
      const beside = reach(c, way, part.of ? 13 : 16)
      // 立体自己的顶点不点出来，两条棱碰头就看得见；后来取的点才要一个点
      return <g key={part.id} {...common} opacity={opacity} className="dt2-wb-scene-dot" {...spot(`p${part.id}`, quote ?? '')}>{!part.of && <circle cx={c.x} cy={c.y} r={3.6} />}{said.text && <text className="dt2-wb-scene-aside" x={beside.x} y={beside.y + 5}>{said.text}</text>}</g>
    }
    if (part.is === 'shape') {
      const r = mix(was?.r ?? part.r ?? 10, part.r ?? 10, p)
      const big = was ? 1 : 0.6 + 0.4 * ease(show)
      const outline = part.sides ? corners({ ...part, r: r * big }, at).map((one) => { const { x, y } = toPx(one); return `${x} ${y}` }).join('L') : undefined
      return outline ? <path key={part.id} {...common} {...spot(`p${part.id}`, quote ?? spots.sceneShape, 'weak')} className="dt2-wb-scene-shape" opacity={opacity} d={`M${outline}Z`} /> : <circle key={part.id} {...common} {...spot(`p${part.id}`, quote ?? spots.sceneShape, 'weak')} className="dt2-wb-scene-shape" opacity={opacity} cx={c.x} cy={c.y} r={r * big * px} />
    }
    if (part.is === 'block') {
      const place = (leaving ? before : now).places.get(part.id)!
      const first = place.hands[0] ?? 0
      // 新来的从外面过来，拉上手才算到
      const away = part.on === undefined ? 0 : (1 - ease(show)) * 9
      const here = toPx(reach(at, first + 180, away))
      const state = leaving ? before : now
      return (
        <g key={part.id} {...common} opacity={opacity} className="dt2-wb-scene-block" {...spot(`p${part.id}`, quote ?? spots.sceneBlock)}>
          {place.hands.map((way, i) => {
            const end = reach(at, way, REACH * 2)
            const held = [...state.places].some(([id, one]) => id !== part.id && one.hands.length > 0 && Math.hypot(one.x - end.x, one.y - end.y) < 0.6 && showing(id) > 0.9)
            const [from, to] = [reach({ x: 0, y: 0 }, way, BLOCK_R * px), reach({ x: 0, y: 0 }, way, (held ? REACH : REACH - 1.4) * px)]
            return <g key={i} data-held={held ? '' : undefined}><path d={`M${here.x + from.x} ${here.y + from.y}L${here.x + to.x} ${here.y + to.y}`} strokeWidth={Math.max(1.6, px * 0.85)} />{!held && <circle className="dt2-wb-scene-palm" cx={here.x + to.x} cy={here.y + to.y} r={Math.max(1.8, px * 0.95)} />}</g>
          })}
          <circle className="dt2-wb-scene-body" cx={here.x} cy={here.y} r={BLOCK_R * px} />
          <circle className="dt2-wb-scene-shine" cx={here.x - px * 1.2} cy={here.y - px * 1.3} r={px * 0.85} />
        </g>
      )
    }
    const fade = swap ? Math.abs(grown01 - 0.5) * 2 : 1
    if (part.is === 'thing') {
      const { h: tall } = wordsOf(part)
      const top = c.y - (THING_PX.h + (tall ? tall + 4 : 0)) / 2
      return (
        <g key={part.id} {...common} opacity={opacity} className="dt2-wb-scene-thing" {...spot(`p${part.id}`, quote ?? spots.sceneThing)}>
          <g transform={`translate(${c.x} ${top}) scale(${THING_SCALE * (was ? 1 : 0.7 + 0.3 * ease(show))})`}><ThingArt thing={part.thing ?? 'person'} x={0} y={0} /></g>
          <g opacity={fade}><Written part={said} at={{ x: c.x, y: top + THING_PX.h + 4 + tall / 2 }} className="dt2-wb-scene-text" /></g>
        </g>
      )
    }
    const box = rectOf(said, { x: 0, y: 0 }, 1)
    if (part.is === 'box') {
      return (
        <g key={part.id} {...common} opacity={opacity} className="dt2-wb-scene-box" {...spot(`p${part.id}`, quote ?? '')}>
          <g transform={`translate(${c.x - box.w / 2} ${c.y - box.h / 2 + (1 - show) * 8})`}><path className="dt2-wb-scene-shade" transform="translate(3 4)" d={sketchBox(box.w, box.h, part.id.length)} /><path className="dt2-wb-scene-card" d={sketchBox(box.w, box.h, part.id.length)} /></g>
          <g opacity={fade} transform={`translate(0 ${(1 - show) * 8})`}><Written part={said} at={c} className="dt2-wb-scene-text" /></g>
        </g>
      )
    }
    const host = part.by === undefined ? undefined : (leaving ? before : now).parts.find(({ id }) => id === part.by)
    const from = host && whereIs(host.id)
    if (part.is === 'word' && from) {
      const side = rectOf(host, from, px)
      const near = toPx({ x: Math.min(side.x + side.w, Math.max(side.x, at.x)), y: Math.min(side.y + side.h, Math.max(side.y, at.y)) })
      const tip = { x: Math.min(c.x + box.w / 2, Math.max(c.x - box.w / 2, near.x)), y: Math.min(c.y + box.h / 2, Math.max(c.y - box.h / 2, near.y)) }
      return (
        <g key={part.id} {...common} opacity={opacity} className="dt2-wb-scene-word" {...spot(`p${part.id}`, quote ?? '')}>
          <path className="dt2-wb-scene-leader" d={`M${near.x} ${near.y}L${tip.x} ${tip.y}`} />
          <rect x={c.x - box.w / 2} y={c.y - box.h / 2} width={box.w} height={box.h} rx={12} />
          <Written part={said} at={c} className="dt2-wb-scene-new" />
        </g>
      )
    }
    return <g key={part.id} {...common} opacity={opacity * fade} className="dt2-wb-scene-label" {...spot(`p${part.id}`, quote ?? '')}><Written part={said} at={c} className="dt2-wb-scene-aside" /></g>
  }

  const drawn = [...now.parts, ...before.parts.filter(({ id }) => !kept.has(id))]
  const open = free && settled && own.length < MOST_OWN ? freeHands(now.parts, now.places).filter(({ id }) => solid(now.parts.find((part) => part.id === id)) === 1) : []
  const attach = (id: string, hand: number): void => setMine({ step: steps, parts: [...own, { id: `own${own.length}`, is: 'block', on: id, hand, hands: now.parts.find((part) => part.id === id)?.hands, tone: 'mine' }] })
  const last = own.at(-1)
  const ring = last ? ringOf(now.parts, last.id) : 0
  return (
    <div className="dt2-wb-figure dt2-wb-scene">
      <svg className="dt2-wb-paper" width={w} height={h} role="group" aria-label={plainMath(item.action.label ?? copy.name)}>
        <defs><marker id={`dt2-wb-tip-${domId(item.at)}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path className="dt2-wb-scene-tip" d="M0 1L9 5L0 9z" /></marker></defs>
        {ORDER.map((is) => <g key={is}>{drawn.filter((part) => part.is === is).map(draw)}</g>)}
        {open.map(({ id, hand, way }) => {
          const at = toPx(reach(now.places.get(id)!, way, REACH - 1.4))
          return <circle key={`${id}-${hand}`} className="dt2-wb-scene-open" cx={at.x} cy={at.y} r={Math.max(9, Math.min(17, px * 3.4))} tabIndex={0} role="button" aria-label={copy.attach} onClick={() => attach(id, hand)} onKeyDown={(event) => { if (event.key !== 'Enter' && event.key !== ' ') return; event.preventDefault(); event.stopPropagation(); attach(id, hand) }} />
        })}
      </svg>
      {(open.length > 0 || own.length > 0) && (
        <div className="dt2-wb-play">
          <span role="status">{ring > 0 ? copy.closed(ring) : copy.hint}</span>
          {own.length > 0 && <button type="button" className="dt2-btn-link" onClick={() => setMine(null)}>{copy.reset}</button>}
        </div>
      )}
    </div>
  )
}
