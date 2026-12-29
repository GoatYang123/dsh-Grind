/** 本机音色在白板里的播放：走 local:<id>，连不上就换系统声音，下一句再试。 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { bailianVoice, localVoice } from '../../src/client/lecture/cloud-voice.js'
import { chosenVoice } from '../../src/client/lecture/voice.js'
import type { Voice } from '../../src/client/lecture/voice.js'

class FakeAudio {
  playbackRate = 1
  duration = 2
  currentTime = 0
  onplaying: (() => void) | null = null
  onended: (() => void) | null = null
  onerror: (() => void) | null = null
  pause = vi.fn()
  constructor(readonly src: string) { made.push(this) }
  async play(): Promise<void> { this.onplaying?.() }
}

let made: FakeAudio[] = []
const options = () => { const events: string[] = []; return { events, value: { rate: 1, onStart: () => events.push('start'), onProgress: () => undefined, onEnd: () => events.push('end'), onFail: () => events.push('fail') } } }
const settle = async (): Promise<void> => { for (let i = 0; i < 14; i += 1) await Promise.resolve() }

beforeEach(() => {
  made = []
  vi.stubGlobal('Audio', FakeAudio)
  vi.stubGlobal('requestAnimationFrame', () => 0)
  vi.stubGlobal('cancelAnimationFrame', () => undefined)
  vi.spyOn(URL, 'createObjectURL').mockImplementation(() => 'blob:local')
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined)
})
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks() })

describe('白板里的本地音色', () => {
  it('选 local:<id> 时向宿主请求同一个音色编号，播放时照常用进度与结束回调', async () => {
    const spoken: { text: string; voiceName?: string }[] = []
    vi.stubGlobal('SpeechSynthesisUtterance', class { lang = ''; rate = 1; onstart?: () => void; onend?: () => void; onerror?: () => void; constructor(readonly text: string) { spoken.push(this) } })
    const voice = { name: 'Tingting', lang: 'zh-CN', localService: true, default: true }
    vi.stubGlobal('speechSynthesis', { getVoices: () => [voice], addEventListener: () => undefined, cancel: vi.fn(), speak: vi.fn() })
    const fetchMock = vi.fn(async (_: string, init?: RequestInit) => {
      expect(JSON.parse(String(init?.body))).toMatchObject({ text: '你好', voice: 'local:v-abc123' })
      return { ok: true, blob: async () => ({}) }
    })
    vi.stubGlobal('fetch', fetchMock)
    const chosen = await chosenVoice('zh', 'local:v-abc123', () => undefined)
    expect(chosen).toBeDefined()
    const { events, value } = options()
    chosen!.speak('你好', value)
    await settle()
    expect(made).toHaveLength(1)
    expect(events).toEqual(['start'])
    made[0]!.onended!()
    expect(events).toEqual(['start', 'end'])
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('音色没了：说一次，换系统声音讲，后面的句子不再去试', async () => {
    const fetchMock = vi.fn(async () => ({ ok: false, json: async () => ({ error: { code: 'local-missing' } }) }))
    vi.stubGlobal('fetch', fetchMock)
    const said: string[] = []
    const backup: Voice = { silent: false, speak: (text, { onEnd }) => { said.push(text); onEnd(); return () => undefined } }
    const trouble = vi.fn()
    const voice = localVoice('v-gone123', backup, trouble)
    const { events, value } = options()
    voice.speak('第一句', value)
    await settle()
    voice.speak('第二句', value)
    await settle()
    expect(said).toEqual(['第一句', '第二句'])
    expect(events).toEqual(['end', 'end'])
    expect(trouble.mock.calls).toEqual([['local-missing']])
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('本地引擎忙：只有这一句换系统声音，下一句照常重试本地音色', async () => {
    let fail = true
    const fetchMock = vi.fn(async () => fail ? { ok: false, json: async () => ({ error: { code: 'local-busy' } }) } : { ok: true, blob: async () => ({}) })
    vi.stubGlobal('fetch', fetchMock)
    const said: string[] = []
    const backup: Voice = { silent: false, speak: (text, { onEnd }) => { said.push(text); onEnd(); return () => undefined } }
    const trouble = vi.fn()
    const voice = localVoice('v-busy123', backup, trouble)
    const first = options()
    voice.speak('一', first.value)
    await settle()
    expect(said).toEqual(['一'])
    expect(trouble).toHaveBeenCalledWith('local-busy')
    fail = false
    const second = options()
    voice.speak('二', second.value)
    await settle()
    expect(made).toHaveLength(1)
    expect(second.events).toEqual(['start'])
    expect(said).toEqual(['一'])
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('原本的云端音色：选 bailian:sweetheart 时按旧网关路径合成；网关没连上就暂时换系统声音', async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      expect(String(url)).toBe('/diagnostic-tutor/voice/speak')
      expect(JSON.parse(String(init?.body))).toEqual({ text: '你好', voice: 'bailian:sweetheart' })
      return { ok: true, blob: async () => ({}) }
    })
    vi.stubGlobal('fetch', fetchMock)
    vi.stubGlobal('SpeechSynthesisUtterance', class { lang = ''; rate = 1; constructor(readonly text: string) {} })
    vi.stubGlobal('speechSynthesis', { getVoices: () => [{ name: 'Tingting', lang: 'zh-CN', localService: true, default: true }], addEventListener: () => undefined, cancel: vi.fn(), speak: vi.fn() })
    const chosen = await chosenVoice('zh', 'bailian:sweetheart', () => undefined)
    const first = options()
    chosen!.speak('你好', first.value)
    await settle()
    expect(made).toHaveLength(1)
    expect(first.events).toEqual(['start'])
    made[0]!.onended!()
    expect(first.events).toEqual(['start', 'end'])
    expect(fetchMock).toHaveBeenCalledTimes(1)

    const downFetch = vi.fn(async () => ({ ok: false, json: async () => ({ error: { code: 'bailian' } }) }))
    vi.stubGlobal('fetch', downFetch)
    const said: string[] = []
    const backup: Voice = { silent: false, speak: (text, { onEnd }) => { said.push(text); onEnd(); return () => undefined } }
    const trouble = vi.fn()
    const voice = bailianVoice('sweetheart', backup, trouble)
    const fallback = options()
    voice.speak('云端这一句', fallback.value)
    await settle()
    expect(said).toEqual(['云端这一句'])
    expect(fallback.events).toEqual(['end'])
    expect(trouble.mock.calls).toEqual([['bailian']])
  })
})
