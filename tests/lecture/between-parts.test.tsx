// @vitest-environment jsdom
/** 一段讲完到下一段之间：自己接着讲、能叫停；还有题没答时，现成的问话不许漏答案。 */
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { LectureApi } from '../../src/client/lecture/api.js'
import { setBoardPrefs } from '../../src/client/lecture/prefs.js'
import { Stage } from '../../src/client/lecture/views/stage.js'
import type { Segment } from '../../src/model/lecture/types.js'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const at = '2026-12-26T00:00:00.000Z'
const part = (seq: number, more: Partial<Segment> = {}): Segment => ({ v: 1, id: `s${seq}`, sessionId: 'a', seq, kind: 'lesson', title: `第 ${seq} 段`, steps: [{ say: '好。' }], createdAt: at, ...more })
const ASK = part(2, { wonder: ['这条线有什么用？', '为什么 (1, 7) 不放在曲线上？'], steps: [{ say: '看图。' }, { say: '哪个点不在线上？', do: { type: 'ask', question: '哪个点不在线上？', options: ['甲', '乙'] } }] })

describe('两段中间', () => {
  let root: Root
  beforeEach(() => {
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }))
    Element.prototype.scrollTo = () => {}
    document.body.innerHTML = '<div id="app"></div>'
    root = createRoot(document.querySelector('#app')!)
  })
  afterEach(async () => { await act(async () => { root.unmount() }); vi.unstubAllGlobals() })
  const settle = (ms = 20): Promise<void> => act(async () => { await new Promise((resolve) => setTimeout(resolve, ms)) })
  const $ = (selector: string): HTMLElement | null => document.querySelector(selector)
  const press = async (name: string): Promise<void> => { await act(async () => { $(`[data-dt2-wb-act="${name}"]`)!.click() }); await settle() }
  const open = async (segments: Segment[], cursor?: { segmentId: string; step: number }): Promise<void> => {
    const now = async () => ({ view: { lecture: { v: 1, sessionId: 'a', topic: '曲线', locale: 'zh', createdAt: at, ...(cursor ? { cursor } : {}) }, segments }, tutorRunning: false })
    const api = { state: now, start: now, more: now, cursor: now, anchor: now, guess: now, reply: now, question: now } as unknown as LectureApi
    await act(async () => { root.render(<Stage key={JSON.stringify(segments)} api={api} />) })
    await settle()
  }

  it('按钮自己填满，旁边能说「先停一下」；手碰一下板子也算', async () => {
    await open([part(1), part(2), part(3, { last: true })])
    await press('play'); await press('skip')
    expect($('[data-dt2-wb-act="next-part"]')!.dataset.onward).toBe('')
    await press('hold')
    expect($('[data-dt2-wb-act="hold"]')).toBeNull()
    expect($('[data-dt2-wb-act="next-part"]')!.dataset.onward).toBeUndefined()
    await press('next-part'); await press('skip')
    expect($('[data-dt2-wb-act="hold"]')).not.toBeNull()
    await act(async () => { $('.dt2-wb-stage')!.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true })) })
    expect($('[data-dt2-wb-act="hold"]')).toBeNull()
  })
  it('怎么上课选了就记住：换一节、重新打开，都还是那样', async () => {
    const picked = (): string | null | undefined => $('.dt2-hero-sound [aria-pressed="true"]')?.getAttribute('data-dt2-listen')
    await open([part(1, { last: true })])
    expect(picked()).toBe('sound')
    for (const way of ['mute', 'read'] as const) {
      await act(async () => { $(`.dt2-hero-sound [data-dt2-listen="${way}"]`)!.click() })
      await open([part(way === 'mute' ? 7 : 8, { last: true })])
      expect(picked()).toBe(way)
    }
    act(() => setBoardPrefs({ sound: true, read: false }))
  })
  it('没人动它，过两三秒自己讲下一段', async () => {
    await open([part(1), part(2, { steps: [{ say: '第二段讲得长一点，讲到一半的时候来看。' }], last: true })])
    await press('play'); await press('skip')
    await settle(3000)
    expect($('[data-dt2-wb-phase]')!.dataset.dt2WbPhase).toBe('playing')
    expect($('.dt2-wb-caption')!.textContent).toContain('第二段讲得长一点')
  })
  it('题没答完，不列会漏答案的问话，举手也不列；问有什么用的、上一段的照列；答完都列', async () => {
    const first = part(1, { wonder: ['学这个有什么用？'] })
    const wonder = (): string => $('[data-dt2-wb-wonder]')?.textContent ?? ''
    await open([first, ASK], { segmentId: 's2', step: 1 })
    expect($('[data-dt2-wb-phase]')!.dataset.dt2WbPhase).toBe('asking')
    expect(wonder()).toBe('')
    await press('interrupt')
    expect(wonder()).toContain('学这个有什么用？')
    expect(wonder()).toContain('这条线有什么用？')
    expect(wonder()).not.toContain('(1, 7)')
    await open([first, { ...ASK, reply: '乙' }], { segmentId: 's2', step: 1 })
    expect(wonder()).toContain('(1, 7)')
  })
})
