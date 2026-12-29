/** 白板和对话中间那条线：按住左右拖，双击回到原来的宽度，键盘的左右键也能调。宽度记在这台电脑上。 */
import type { KeyboardEvent, PointerEvent, ReactNode } from 'react'
import { useRef, useState } from 'react'

import { useText } from '../text.js'

const KEY = 'dsh-diagnostic-tutor:chat-width'
/** 对话再窄就放不下输入框，白板再窄就画不开图。 */
export const CHAT_LEAST = 300
export const BOARD_LEAST = 460
const STEP = 24

/** 拖到哪就是多宽，两边都留住最少要的。 */
export const fitChat = (wanted: number, whole: number): number => Math.round(Math.max(CHAT_LEAST, Math.min(wanted, whole - BOARD_LEAST)))

/** 自己拖过的宽度。没拖过就是 null，照默认的来。 */
export function useChatWidth(): readonly [number | null, (width: number | null) => void] {
  const [width, setWidth] = useState<number | null>(() => {
    try { const kept = Number(localStorage.getItem(KEY)); return kept >= CHAT_LEAST ? kept : null } catch { return null }
  })
  return [width, (next) => {
    setWidth(next)
    try { if (next === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, String(next)) } catch { /* 存储被禁用，这次照样能拖 */ }
  }]
}

export function Divider({ whole, onWidth }: { /** 白板加对话一共多宽。 */ readonly whole: number; readonly onWidth: (width: number | null) => void }): ReactNode {
  const copy = useText()
  const [dragging, setDragging] = useState(false)
  const line = useRef<HTMLDivElement | null>(null)
  const chat = (): HTMLElement | null => line.current?.nextElementSibling as HTMLElement | null
  const measured = (): number => chat()?.getBoundingClientRect().width ?? 0
  const down = (event: PointerEvent<HTMLDivElement>): void => {
    if (event.button !== 0) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    setDragging(true)
  }
  // 拖的时候只改这一栏的样式，松手才记下来，不让整块白板跟着一遍遍重算
  const move = (event: PointerEvent<HTMLDivElement>): void => {
    const [col, all] = [chat(), line.current?.parentElement?.getBoundingClientRect()]
    if (dragging && col && all) col.style.setProperty('--dt2-chat', `${fitChat(all.right - event.clientX, all.width)}px`)
  }
  const up = (): void => { if (dragging) { setDragging(false); onWidth(Math.round(measured())) } }
  const key = (event: KeyboardEvent): void => {
    const way = { ArrowLeft: 1, ArrowRight: -1 }[event.key]
    if (way === undefined) return
    // 左右键在白板上是上一步、下一步，这里只调宽窄
    event.preventDefault()
    event.stopPropagation()
    onWidth(fitChat(measured() + way * STEP, whole))
  }
  return (
    <div ref={line} className="dt2-divider" role="separator" aria-orientation="vertical" aria-label={copy.divider} title={copy.divider} tabIndex={0}
      data-dragging={dragging ? '' : undefined} data-dt2-action="chat-width" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onDoubleClick={() => onWidth(null)} onKeyDown={key} />
  )
}
