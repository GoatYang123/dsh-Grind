/** 在图上先标位置。只管一把尺和已有的猜题流程，不知道物体是什么、怎么运动。 */
import { createContext, useContext, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent, ReactNode } from 'react'
import type { GuessAction } from '../../../model/lecture/guess.js'
import { TurnBar, TurnNote, useTrying } from '../views/guess.js'
import type { Turn } from '../views/guess.js'

interface Axis {
  unit: string
  min: number
  max: number
  start: number
  step: number
}
interface Marker {
  /** 选择题也用预测首帧。答案写进题卡，图上不能让学生去拖一个不存在的手柄。 */
  readonly choice?: boolean
  readonly phase: 'choose' | 'place' | 'run' | 'done'
  readonly value?: number | undefined
  readonly axis: Axis
  readonly label: string
  readonly timed: boolean
  readonly describe: (value: number) => string
  readonly set?: ((n: number | undefined) => void) | undefined
}

export interface Comparison {
  marker: Marker
  panel: ReactNode
}

export const Position = createContext<Marker | null>(null)
export const waitingForMark = (marker: Marker | null): boolean => marker?.phase === 'choose' || marker?.phase === 'place'

export function PositionTrial({ action, turn, axis, arrived, frozen, timed, label, hint, describe, tag, children }: {
  action: GuessAction; turn: Turn; axis: Axis; arrived: boolean; frozen: boolean; timed: boolean
  label: string; hint: string; tag: string; describe: (n: number) => string
  children: (comparison: Comparison) => ReactNode
}): ReactNode {
  const [trying, start] = useTrying(turn)
  const [draft, setDraft] = useState<number>()
  const phase = turn.waiting ? (trying ? 'place' : 'choose') : arrived ? 'done' : 'run'
  const value = turn.waiting ? draft : turn.guess?.[0]
  const ready = draft !== undefined
  const marker: Marker = { axis, phase, value, label, timed, describe, set: trying && turn.live && !frozen ? setDraft : undefined }
  const panel = turn.waiting ?
    <TurnBar invite={action.guess} turn={turn} trying={trying} ready={ready} touched={ready} onStart={start}
      onReset={() => setDraft(undefined)} onReveal={() => { if (ready) turn.decide([draft]) }}>
      <span className="dt2-lab-instruction" aria-live="polite">{ready ? describe(draft) : hint}</span>
    </TurnBar>
    : arrived ? <TurnNote action={action} turn={turn} label={tag} /> : null
  return children({ marker, panel })
}

type Press = { pointer: number; inverse: DOMMatrix; saved: number | undefined }

/** 整段可点击，也可以拿着虚线拖。纵轴允许正向朝上，原点不必位于图的中心。 */
export function PlaceOnAxis({ x, y, width, height, zero, unit, vertical = false, project }: {
  x: number; y: number; width: number; height: number; zero: number; unit: number; vertical?: boolean
  /** 弧形刻度直接从图上换算角度，沿用键盘步长、撤销和预测存档。 */
  project?: (x:number, y:number)=>number
}): ReactNode {
  const mark = useContext(Position)
  const held = useRef<Press | null>(null)
  if (!mark?.set) return null
  const { set, axis, value, label, describe } = mark
  const { min, max, step } = axis
  const n = value ?? axis.start
  const snap = (v: number): number => Math.max(min, Math.min(max, Number((Math.round(v / step) * step).toFixed(10))))
  function key(e: KeyboardEvent): void {
    const jump = e.shiftKey ? 10 * step : step
    let to: number
    switch (e.key) {
      case 'Home': to = min; break
      case 'End': to = max; break
      case 'ArrowLeft': case 'ArrowDown': to = n - jump; break
      case 'ArrowRight': case 'ArrowUp': to = n + jump; break
      case 'PageUp': to = n + 10 * step; break
      case 'PageDown': to = n - 10 * step; break
      case 'Enter': case ' ': to = n; break
      default: return
    }
    e.preventDefault()
    e.stopPropagation()
    set(snap(to))
  }
  function move(e: PointerEvent<SVGRectElement>): void {
    const drag = held.current
    if (!drag || e.pointerId !== drag.pointer) return
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(drag.inverse)
    set(snap(project ? project(pt.x,pt.y) : ((vertical ? pt.y : pt.x) - zero) / unit))
  }
  function start(e: PointerEvent<SVGRectElement>): void {
    if (held.current || !e.isPrimary || e.button !== 0) return
    const el = e.currentTarget, matrix = el.getScreenCTM()
    if (!matrix) return
    e.preventDefault()
    e.stopPropagation()
    el.focus({ preventScroll: true })
    el.setPointerCapture(e.pointerId)
    held.current = { pointer: e.pointerId, saved: value, inverse: matrix.inverse() }
    move(e)
  }
  function end(e: PointerEvent<SVGRectElement>): void {
    const drag = held.current
    if (!drag || drag.pointer !== e.pointerId) return
    if (e.type === 'pointerup') move(e)
    else set(drag.saved)
    held.current = null
  }
  return <rect data-guess-axis={vertical ? 'y' : 'x'} className="dt2-lab-drag" x={x} y={y} width={width} height={height}
    rx={9} fill="transparent" stroke="transparent" tabIndex={0} role="slider" aria-label={label}
    aria-orientation={vertical ? 'vertical' : 'horizontal'} aria-valuemin={min} aria-valuemax={max}
    aria-valuenow={n} aria-valuetext={value === undefined ? label : describe(n)}
    onKeyDown={key} onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} />
}
