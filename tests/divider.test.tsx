// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'

import { BOARD_LEAST, CHAT_LEAST, Divider, fitChat, useChatWidth } from '../src/client/layout/divider.js'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
const KEY = 'dsh-diagnostic-tutor:chat-width'
const WHOLE = 1400
function Room() {
  const [width, setWidth] = useChatWidth()
  return <div data-room><div /><Divider whole={WHOLE} onWidth={setWidth} /><aside data-width={width ?? 'usual'} /></div>
}
let shown: { root: ReturnType<typeof createRoot>; box: HTMLElement } | undefined
async function open(): Promise<{ line: HTMLElement; chat: HTMLElement }> {
  const box = document.body.appendChild(document.createElement('div'))
  shown = { root: createRoot(box), box }
  await act(async () => { shown!.root.render(<Room />) })
  const [line, chat] = [box.querySelector<HTMLElement>('.dt2-divider')!, box.querySelector<HTMLElement>('aside')!]
  line.setPointerCapture = () => {}
  const rect = (left: number, width: number) => () => ({ left, width, right: left + width, top: 0, bottom: 800, height: 800, x: left, y: 0, toJSON: () => null })
  box.querySelector<HTMLElement>('[data-room]')!.getBoundingClientRect = rect(0, WHOLE)
  chat.getBoundingClientRect = () => { const width = Number.parseFloat(chat.style.getPropertyValue('--dt2-chat')) || 400; return rect(WHOLE - width, width)() }
  return { line, chat }
}
const point = (type: string, x: number): Event => Object.assign(new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, button: 0 }), { pointerId: 1 })
afterEach(async () => { await act(async () => shown?.root.unmount()); shown?.box.remove(); localStorage.clear() })

describe('白板和对话中间那条线', () => {
  it('两边都留住最少要的', () => {
    expect([fitChat(100, WHOLE), fitChat(520, WHOLE), fitChat(5000, WHOLE)]).toEqual([CHAT_LEAST, 520, WHOLE - BOARD_LEAST])
  })
  it('拖的时候跟着变，松手才记住；重新打开还是那么宽，双击回到原来', async () => {
    const { line, chat } = await open()
    await act(async () => { line.dispatchEvent(point('pointerdown', 1000)); line.dispatchEvent(point('pointermove', 1000)) })
    await act(async () => { line.dispatchEvent(point('pointermove', 850)) })
    expect(chat.style.getPropertyValue('--dt2-chat')).toBe('550px')
    expect(localStorage.getItem(KEY)).toBeNull()
    await act(async () => { line.dispatchEvent(point('pointerup', 850)) })
    expect(localStorage.getItem(KEY)).toBe('550')
    await act(async () => shown!.root.unmount()); shown!.box.remove()
    const again = await open()
    expect(again.chat.dataset.width).toBe('550')
    await act(async () => { again.line.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })) })
    expect([again.chat.dataset.width, localStorage.getItem(KEY)]).toEqual(['usual', null])
  })
  it('左右键也能调，不会顺带把白板翻到上一步', async () => {
    const { line, chat } = await open()
    let heard = 0
    const listen = (): void => { heard += 1 }
    window.addEventListener('keydown', listen)
    await act(async () => { line.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true })) })
    window.removeEventListener('keydown', listen)
    expect([chat.dataset.width, heard]).toEqual(['424', 0])
  })
})
