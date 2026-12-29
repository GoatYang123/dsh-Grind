/** 选项按钮和写回答的一行，白板提问、举手提问和复习出题都用它们。 */
import type { KeyboardEvent, ReactNode } from 'react'
import { useState } from 'react'

import { Icon } from './icons.js'

export function Choice({ index, chosen = false, disabled, onPick, children, ...data }: {
  readonly index: number; readonly chosen?: boolean; readonly disabled: boolean; readonly onPick: () => void; readonly children: ReactNode
  readonly [key: `data-${string}`]: unknown
}): ReactNode {
  // 没说对错的（摸底可以选好几个）选中就打勾；判过对错的，勾只给对的那一项。勾和叉占了字母的位置，字母挪到右边：解析里会提到它
  const mark = data['data-mark']
  // 鼠标停着没动，题目自己出来压在它下面，不算指着这一项
  const [near, setNear] = useState(false)
  const icon = mark === 'right' ? 'check' : mark === 'wrong' ? 'close' : chosen && mark === undefined ? 'check' : undefined
  return (
    <button type="button" className="dt2-choice" aria-pressed={chosen} disabled={disabled} onClick={onPick} onPointerMove={({ movementX, movementY }) => { if (movementX || movementY) setNear(true) }} onPointerLeave={() => setNear(false)} {...data} data-near={near ? '' : undefined} data-letter={mark !== undefined && icon ? String.fromCharCode(65 + index) : undefined}>
      <span className="dt2-choice-key" aria-hidden="true">{icon ? <Icon name={icon} size={16} /> : String.fromCharCode(65 + index)}</span>
      <span>{children}</span>
    </button>
  )
}

/** 回车发送，Shift 加回车换行。发送失败时写好的字留着。 */
export function AnswerRow({ placeholder, send, maxLength = 2000, disabled = false, autoFocus = false, onSend, onDraft, children }: {
  readonly placeholder: string; readonly send: string; readonly maxLength?: number; readonly disabled?: boolean; readonly autoFocus?: boolean
  readonly onSend: (text: string) => Promise<void> | void
  /** 正在写的字，边写边告诉外面。 */
  readonly onDraft?: ((text: string) => void) | undefined
  /** 放在发送按钮左边的次要按钮。 */
  readonly children?: ReactNode
}): ReactNode {
  const [draft, setDraft] = useState('')
  const text = draft.trim()
  const submit = (): void => { if (text && !disabled) void onSend(text) }
  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return
    event.preventDefault()
    submit()
  }
  return (
    <form className="dt2-answer-row" onSubmit={(event) => { event.preventDefault(); submit() }}>
      <textarea autoFocus={autoFocus} className="dt2-answer-text" rows={1} value={draft} maxLength={maxLength} readOnly={disabled} placeholder={placeholder} aria-label={placeholder} onChange={(event) => { setDraft(event.target.value); onDraft?.(event.target.value.trim()) }} onKeyDown={onKeyDown} />
      {children}
      <button type="submit" className={text ? 'dt2-btn dt2-btn-icon dt2-btn-accent' : 'dt2-btn dt2-btn-icon'} aria-label={send} title={send} disabled={disabled || !text}><Icon name="send" /></button>
    </form>
  )
}
