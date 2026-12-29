// @vitest-environment jsdom
/** 声音工坊界面：引擎状态、导入训练流程、试听与删除、阿里云官方入口，以及设置面板里的本地音色。 */
import { act } from 'react'
import type { ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ALIYUN_LINKS } from '../../src/model/lecture/voice-studio.js'
import type { LocalVoiceView, StudioState, VoiceEngineStatus } from '../../src/model/lecture/voice-studio.js'
import { boardPrefs, setBoardPrefs } from '../../src/client/lecture/prefs.js'
import { VoicePick } from '../../src/client/lecture/views/voices.js'
import { VoiceStudioPanel } from '../../src/client/lecture/views/voice-studio.js'
import { setLocale } from '../../src/client/text.js'

const ENGINE: VoiceEngineStatus = {
  state: 'ready',
  python: '3.12.14',
  torch: '2.11.0+cu128',
  cuda: '12.8',
  device: 'Fake RTX 5070 Ti',
  vramMb: 12288,
  qwenTts: true,
  qwenTtsVersion: '0.1.1',
  modelDir: 'D:/Qwen3-TTS-12Hz-1.7B-Base',
  modelPresent: true,
  modelSizeGb: 4.54,
  whisperPresent: true,
  checkedAt: '2026-12-29T08:00:00.000Z',
}
const VOICE: LocalVoiceView = {
  id: 'v-demo123456',
  name: '我的声音',
  description: '讲物理时用',
  status: 'ready',
  createdAt: '2026-12-29T08:00:00.000Z',
  durationSec: 5.13,
  language: 'zh',
  transcript: '你好，这是我的示范音频。',
  transcriptSource: 'whisper',
  mode: 'icl',
  similarity: 0.97,
  preview: true,
  source: 'library',
}
const emptyState = (): StudioState => ({ ok: true, engine: ENGINE, voices: [], job: null, dataDir: 'C:/Users/test/.dsh/local-voices', checkedAt: ENGINE.checkedAt! })
const readyState = (): StudioState => ({ ...emptyState(), voices: [{ ...VOICE }] })
const trainingState = (name = '我的声音'): StudioState => {
  const now = new Date().toISOString()
  return {
    ...emptyState(),
    voices: [{ ...VOICE, name, status: 'training', transcriptSource: 'none', mode: undefined, similarity: undefined, preview: false, training: { stage: 'load', percent: 42, message: '加载 Qwen3-TTS 模型' } }],
    job: { voiceId: VOICE.id, stage: 'load', percent: 42, message: '加载 Qwen3-TTS 模型', startedAt: now },
  }
}

const json = (body: unknown, status = 200): Response => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
const wav = (): Uint8Array => new Uint8Array([82, 73, 70, 70, 36, 0, 0, 0, 87, 65, 86, 69, 102, 109, 116, 32, 16, 0, 0, 0, 1, 0, 1, 0, 0x80, 0xbb, 0, 0, 0, 0x77, 1, 0, 2, 0, 16, 0, 100, 97, 116, 97, 0, 0, 0, 0])

class FakeAudio {
  static made: FakeAudio[] = []
  onended: (() => void) | null = null
  onerror: (() => void) | null = null
  pause = vi.fn()
  constructor(readonly src: string) { FakeAudio.made.push(this) }
  async play(): Promise<void> { /* 用户点了试听才会走到这里，测试里不真正播放 */ }
}

let roots: Root[] = []
let boxes: HTMLElement[] = []
let calls: { url: string; init?: RequestInit | undefined }[] = []

async function paint(node: ReactNode): Promise<HTMLElement> {
  const box = document.body.appendChild(document.createElement('div'))
  boxes.push(box)
  const root = createRoot(box)
  roots.push(root)
  await act(async () => { root.render(node) })
  return box
}

const settle = async (ms = 15): Promise<void> => { await act(async () => { await new Promise((resolve) => setTimeout(resolve, ms)) }) }
const waitFor = async (check: () => void, timeout = 2500): Promise<void> => {
  const start = Date.now()
  let problem: unknown
  while (Date.now() - start < timeout) {
    try { await settle(15); check(); return } catch (error) { problem = error }
  }
  throw problem
}
const click = async (element: Element | null | undefined): Promise<void> => {
  expect(element).toBeTruthy()
  await act(async () => { (element as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })) })
  await settle(5)
}
const change = async (element: Element | null, value: string): Promise<void> => {
  expect(element).toBeTruthy()
  const el = element as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
  const proto = el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(el, value)
  await act(async () => { el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true })) })
  await settle(5)
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  setLocale('zh')
  calls = []
  FakeAudio.made = []
  Object.defineProperty(URL, 'createObjectURL', { configurable: true, writable: true, value: vi.fn(() => 'blob:studio-test') })
  Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, writable: true, value: vi.fn() })
  vi.stubGlobal('Audio', FakeAudio)
})

afterEach(async () => {
  await act(async () => { for (const root of roots) root.unmount() })
  roots = []
  for (const box of boxes) box.remove()
  boxes = []
  setBoardPrefs({ voice: '' })
  document.getElementById('dt2-vs-dialog-host')?.remove()
  vi.unstubAllGlobals()
})

describe('声音工坊 · 阿里云入口', () => {
  it('三个官方入口（登录、音色复刻、充值/余额）都是新标签页打开的阿里云官方链接，不把密码交给插件', async () => {
    const cloudId = 'qwen-audio-3.1-tts-flash-sweetheart-6e1d1c8145b24114823798c0d94f09e4'
    vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
      const target = String(url)
      calls.push({ url: target, init })
      if (target.endsWith('/voice/gateway')) {
        return json({ ok: true, online: true, provider: 'bailian', model: 'qwen-audio-3.1-tts-flash', cloudVoiceId: cloudId, voices: [{ id: 'sweetheart', name: '甜心少女', ready: true, provider: 'bailian', mode: 'bailian', cloudVoiceId: cloudId }] })
      }
      if (target.endsWith('/voice/speak')) return new Response(wav().buffer as ArrayBuffer, { status: 200, headers: { 'content-type': 'audio/wav' } })
      return json(emptyState())
    }))
    const box = await paint(<VoiceStudioPanel onClose={() => {}} initialTab="cloud" />)
    await waitFor(() => { expect(box.textContent).toContain('阿里云百炼 · 音色复刻') })
    const dialog = box.querySelector('[role="dialog"]')
    expect(dialog?.getAttribute('aria-modal')).toBe('true')
    expect(box.textContent).toContain('目前官方支持列表不包含开源 Qwen3-TTS')
    // 云端音色管理：显示网关状态、已配置的音色，可以试听和设为声音。
    await waitFor(() => {
      expect(box.textContent).toContain('云端音色管理')
      expect(box.textContent).toContain('本机云端网关已连接')
      expect(box.querySelector('[data-dt2-cloud-voice="sweetheart"]')).toBeTruthy()
    })
    const cloudCard = box.querySelector('[data-dt2-cloud-voice="sweetheart"]') as HTMLElement
    expect(cloudCard.textContent).toContain('甜心少女 · 百炼声音复刻')
    expect(cloudCard.textContent).toContain('qwen-audio-3.1-tts-flash')
    expect(cloudCard.textContent).toContain('按量付费')
    expect(cloudCard.textContent).toContain('云端音色 ID')
    await click(cloudCard.querySelector('[data-dt2-cloud-hear]'))
    await waitFor(() => { expect(FakeAudio.made.some((audio) => audio.src === 'blob:studio-test')).toBe(true) })
    const speakCall = calls.find((call) => call.url.endsWith('/voice/speak'))
    expect(JSON.parse(String(speakCall?.init?.body))).toEqual({ text: '你好，我是你的导师。我们一边画，一边把它弄明白。', voice: 'bailian:sweetheart' })
    await click(cloudCard.querySelector('[data-dt2-cloud-use]'))
    expect(boardPrefs().voice).toBe('bailian:sweetheart')
    await waitFor(() => { expect(box.textContent).toContain('已把「甜心少女 · 百炼声音复刻」设为导师的声音。') })
    const links = [...box.querySelectorAll('a')]
    const hrefs = links.map((link) => link.getAttribute('href'))
    expect(hrefs).toEqual(expect.arrayContaining([ALIYUN_LINKS.login, ALIYUN_LINKS.cloning, ALIYUN_LINKS.recharge, ALIYUN_LINKS.billing, ALIYUN_LINKS.docs, ALIYUN_LINKS.billingDocs, ALIYUN_LINKS.qwenGithub]))
    for (const link of links) {
      expect(link.getAttribute('target')).toBe('_blank')
      expect(link.getAttribute('rel')).toContain('noopener')
      expect(link.getAttribute('rel')).toContain('noreferrer')
    }
    expect(links.find((link) => link.textContent?.includes('登录阿里云'))?.getAttribute('href')).toBe(ALIYUN_LINKS.login)
    expect(links.find((link) => link.textContent?.includes('进入音色复刻'))?.getAttribute('href')).toBe(ALIYUN_LINKS.cloning)
    expect(links.find((link) => link.textContent?.includes('去充值'))?.getAttribute('href')).toBe(ALIYUN_LINKS.recharge)
    expect(links.find((link) => link.textContent?.includes('查看余额与账单'))?.getAttribute('href')).toBe(ALIYUN_LINKS.billing)
    // 插件自己只请求本机同源接口，没有去打开或提交任何阿里云地址。
    expect(calls.every((call) => call.url.startsWith('/diagnostic-tutor/voice-studio') || call.url.startsWith('/diagnostic-tutor/voice/'))).toBe(true)
    expect(calls.some((call) => call.url.includes('aliyun'))).toBe(false)
    // 切回本地克隆不丢训练区。
    await click(box.querySelector('[data-dt2-vs-tab="local"]'))
    expect(box.textContent).toContain('导入示范音频')
  })

  it('云端音色管理：网关离线时给出启动按钮，启动后列出云端音色并可试听、设为声音', async () => {
    let up = false
    const cloudId = 'qwen-audio-3.1-tts-flash-sweetheart-6e1d1c8145b24114823798c0d94f09e4'
    const online = () => ({ ok: true, online: true, provider: 'bailian', model: 'qwen-audio-3.1-tts-flash', cloudVoiceId: cloudId, voices: [{ id: 'sweetheart', name: '甜心少女', ready: true, provider: 'bailian', mode: 'bailian', cloudVoiceId: cloudId }] })
    vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
      const target = String(url)
      calls.push({ url: target, init })
      if (target.endsWith('/voice/gateway')) return json(up ? online() : { ok: true, online: false, voices: [] })
      if (target.endsWith('/voice/gateway/start')) { up = true; return json(online()) }
      if (target.endsWith('/voice-studio/state')) return json(emptyState())
      throw new Error(`unexpected request: ${target}`)
    }))
    const box = await paint(<VoiceStudioPanel onClose={() => {}} initialTab="cloud" />)
    await waitFor(() => {
      expect(box.textContent).toContain('本机云端网关未连接')
      expect(box.querySelector('[data-dt2-cloud-start]')).toBeTruthy()
    })
    expect(box.querySelector('[data-dt2-cloud-voice]')).toBeNull()
    await click(box.querySelector('[data-dt2-cloud-start]'))
    await waitFor(() => {
      expect(calls.some((call) => call.url.endsWith('/voice/gateway/start') && call.init?.method === 'POST')).toBe(true)
      expect(box.textContent).toContain('本机云端网关已连接')
      expect(box.querySelector('[data-dt2-cloud-voice="sweetheart"]')).toBeTruthy()
    })
    await click(box.querySelector('[data-dt2-cloud-use="sweetheart"]'))
    expect(boardPrefs().voice).toBe('bailian:sweetheart')
  })

  it('一键导入向导：复用网关凭据 → 填音色信息 → 试听并导入成功 → 设为声音 → 删除导入的音色', async () => {
    const cloudId = 'qwen-audio-3.1-tts-flash-sweetheart-6e1d1c8145b24114823798c0d94f09e4'
    const apiBase = 'https://ws-test.cn-beijing.maas.aliyuncs.com/api/v1'
    const newCloudId = 'qwen-audio-3.1-tts-flash-myvoice-abcdef123456'
    const importedVoices: Record<string, unknown>[] = []
    let importBody: Record<string, unknown> | null = null
    const gatewayVoice = { id: 'sweetheart', name: '甜心少女', ready: true, provider: 'bailian', mode: 'bailian', source: 'gateway', model: 'qwen-audio-3.1-tts-flash', cloudVoiceId: cloudId }
    const catalog = () => ({ ok: true, online: true, provider: 'bailian', model: 'qwen-audio-3.1-tts-flash', cloudVoiceId: cloudId, credentials: { available: true, apiBase }, voices: [gatewayVoice, ...importedVoices] })
    vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
      const target = String(url)
      calls.push({ url: target, init })
      if (target.endsWith('/voice/gateway')) return json(catalog())
      if (target.endsWith('/voice/cloud-voices/import') && init?.method === 'POST') {
        importBody = JSON.parse(String(init.body)) as Record<string, unknown>
        const voice = { id: 'c-1234abcd', name: String(importBody.name), cloudVoiceId: String(importBody.cloudVoiceId), model: String(importBody.model), provider: 'bailian', mode: 'bailian', source: 'imported', ready: true, createdAt: '2026-12-29T10:00:00.000Z' }
        importedVoices.push(voice)
        return json({ ok: true, voice, audioBase64: Buffer.from(wav()).toString('base64') })
      }
      if (target.endsWith('/voice/cloud-voices/c-1234abcd') && init?.method === 'DELETE') {
        importedVoices.length = 0
        return json({ ok: true })
      }
      if (target.endsWith('/voice-studio/state')) return json(emptyState())
      if (target.endsWith('/voice/speak')) return new Response(wav().buffer as ArrayBuffer, { status: 200, headers: { 'content-type': 'audio/wav' } })
      throw new Error(`unexpected request: ${target}`)
    }))
    const field = (scope: ParentNode, label: string): HTMLInputElement => {
      for (const wrapper of scope.querySelectorAll('label.dt2-vs-field')) {
        if (wrapper.querySelector('span')?.textContent === label) return wrapper.querySelector('input') as HTMLInputElement
      }
      throw new Error(`missing field ${label}`)
    }
    const box = await paint(<VoiceStudioPanel onClose={() => {}} initialTab="cloud" />)
    await waitFor(() => { expect(box.querySelector('[data-dt2-cloud-import-open]')).toBeTruthy(); expect(box.querySelector('[data-dt2-cloud-voice="sweetheart"]')).toBeTruthy() })
    await click(box.querySelector('[data-dt2-cloud-import-open]'))
    const dialog = box.querySelector('[role="dialog"]') as HTMLElement
    await waitFor(() => { expect(dialog.querySelector('[data-dt2-cloud-wizard]')).toBeTruthy() })
    // 第 1 步：复用本机网关凭据，API 地址已带入
    expect(dialog.textContent).toContain('已检测到本机网关里保存了百炼 API Key，可以留空直接复用。')
    expect(field(dialog, '百炼 API Key').value).toBe('')
    expect(field(dialog, 'API 地址（API Base）').value).toBe(apiBase)
    await click(dialog.querySelector('[data-dt2-import-next]'))
    // 第 2 步：填名称、云端音色 ID、合成模型
    await waitFor(() => { expect(field(dialog, '音色名称')).toBeTruthy() })
    expect(dialog.textContent).toContain('打开百炼音色复刻控制台')
    await click(dialog.querySelector('[data-dt2-import-next]'))
    expect(dialog.textContent).toContain('给这个云端音色起个名字。')
    await change(field(dialog, '音色名称'), '我的云端新声音')
    await change(field(dialog, '云端音色 ID'), newCloudId)
    await change(field(dialog, '合成模型'), 'qwen-audio-3.1-tts-flash')
    await click(dialog.querySelector('[data-dt2-import-next]'))
    // 第 3 步：确认信息、默认勾选设为当前声音，提交
    await waitFor(() => { expect(dialog.querySelector('[data-dt2-import-submit]')).toBeTruthy() })
    expect(dialog.textContent).toContain('复用本机网关的百炼凭据')
    expect(dialog.textContent).toContain('我的云端新声音')
    expect(dialog.textContent).toContain(newCloudId)
    expect((dialog.querySelector('.dt2-vs-wiz-check input') as HTMLInputElement).checked).toBe(true)
    await click(dialog.querySelector('[data-dt2-import-submit]'))
    await waitFor(() => {
      expect(importBody).toMatchObject({ name: '我的云端新声音', cloudVoiceId: newCloudId, model: 'qwen-audio-3.1-tts-flash', apiBase })
      expect(importBody && 'apiKey' in importBody).toBe(false)
      expect(dialog.textContent).toContain('导入成功，试听样音已生成')
    })
    expect(boardPrefs().voice).toBe('bailian:c-1234abcd')
    await click(dialog.querySelector('[data-dt2-import-play]'))
    await waitFor(() => { expect(FakeAudio.made.some((audio) => audio.src === 'blob:studio-test')).toBe(true) })
    await click(dialog.querySelector('[data-dt2-import-done]'))
    // 回到管理列表：新音色出现，标记已导入并正在使用
    const newCard = dialog.querySelector('[data-dt2-cloud-voice="c-1234abcd"]') as HTMLElement
    await waitFor(() => { expect(newCard).toBeTruthy(); expect(newCard.textContent).toContain('已导入'); expect(newCard.textContent).toContain('正在用') })
    expect(newCard.textContent).toContain('我的云端新声音 · 百炼声音复刻')
    // 删除需要再点一次；删掉正在用的音色会清回自动挑选
    await click(newCard.querySelector('.dt2-vs-del'))
    await click(newCard.querySelector('.dt2-vs-confirm'))
    await waitFor(() => {
      expect(calls.some((call) => call.url.endsWith('/voice/cloud-voices/c-1234abcd') && call.init?.method === 'DELETE')).toBe(true)
      expect(dialog.querySelector('[data-dt2-cloud-voice="c-1234abcd"]')).toBeNull()
    })
    expect(boardPrefs().voice).toBe('')
  })
})

describe('声音工坊 · 本地克隆', () => {
  it('选 MP3、提交导入、看到训练进度、完成后试听、设为当前声音，再两步删除', async () => {
    let phase: 'empty' | 'training' | 'ready' = 'empty'
    let imported: Record<string, unknown> | undefined
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      const target = String(url)
      calls.push({ url: target, init })
      if (target.endsWith('/state')) return json(phase === 'empty' ? emptyState() : phase === 'training' ? trainingState('demo') : readyState())
      if (target.endsWith('/refresh')) return json(phase === 'ready' ? readyState() : emptyState())
      if (target.endsWith('/import')) {
        imported = JSON.parse(String(init?.body)) as Record<string, unknown>
        phase = 'training'
        return json({ ok: true, voice: { ...VOICE, name: 'demo', status: 'training' } }, 202)
      }
      if (target.endsWith('/sample')) return new Response(wav().buffer as ArrayBuffer, { status: 200, headers: { 'content-type': 'audio/wav' } })
      if (target.endsWith(`/voices/${VOICE.id}`) && init?.method === 'DELETE') {
        phase = 'empty'
        return json({ ok: true })
      }
      throw new Error(`unexpected request: ${target}`)
    })
    vi.stubGlobal('fetch', fetchMock)
    const box = await paint(<VoiceStudioPanel onClose={() => {}} />)
    const dialog = box.querySelector('[role="dialog"]') as HTMLElement
    await waitFor(() => { expect(dialog.textContent).toContain('本机 Qwen3-TTS 已就绪'); expect(dialog.textContent).toContain('还没有本地音色') })
    expect(dialog.textContent).toContain('Fake RTX 5070 Ti')
    expect(dialog.textContent).toContain('4.5 GB')
    expect(dialog.textContent).toContain('Whisper 可自动识别参考文本')
    const submit = dialog.querySelector('button[type="submit"]') as HTMLButtonElement
    expect(submit.disabled).toBe(true)

    // 选择 MP3
    const input = dialog.querySelector('input[type="file"]') as HTMLInputElement
    const file = new File([new Uint8Array([73, 68, 51, 4, 0, 0, 0, 0, 0, 0, 0, 0])], 'demo.mp3', { type: 'audio/mpeg' })
    Object.defineProperty(input, 'files', { configurable: true, value: [file] })
    await act(async () => { input.dispatchEvent(new Event('change', { bubbles: true })) })
    await waitFor(() => { expect(dialog.textContent).toContain('demo.mp3'); expect((dialog.querySelector('input[placeholder="例如：我的声音"]') as HTMLInputElement).value).toBe('demo') })
    expect(submit.disabled).toBe(false)
    expect(dialog.querySelector('audio.dt2-vs-audio')?.getAttribute('src')).toBe('blob:studio-test')

    // 提交
    await act(async () => { (dialog.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })) })
    await waitFor(() => {
      expect(imported).toBeTruthy()
      expect(dialog.textContent).toContain('正在本地训练「demo」')
      expect(dialog.querySelector('[role="progressbar"]')?.getAttribute('aria-valuenow')).toBe('42')
    })
    expect(imported).toMatchObject({ name: 'demo', filename: 'demo.mp3', languageHint: 'auto' })
    expect(String(imported!.audioBase64)).toMatch(/^[A-Za-z0-9+/]+=*$/)
    expect(Buffer.from(String(imported!.audioBase64), 'base64').subarray(0, 3).toString('latin1')).toBe('ID3')
    expect(dialog.querySelector('.dt2-vs-picked')).toBeNull()

    // 训练完成：刷新状态后出现样音与可设置的声音
    phase = 'ready'
    await click([...dialog.querySelectorAll('button')].find((button) => button.textContent?.includes('重新检测')))
    await waitFor(() => {
      expect(dialog.textContent).toContain('本地训练完成，试听样音已经准备好。')
      expect(dialog.querySelector(`[data-dt2-vs-voice="${VOICE.id}"]`)).toBeTruthy()
    })
    const card = dialog.querySelector(`[data-dt2-vs-voice="${VOICE.id}"]`) as HTMLElement
    expect(card.textContent).toContain('我的声音')
    expect(card.textContent).toContain('ICL 上下文克隆')
    expect(card.textContent).toContain('音色相似度 97%')
    expect(card.textContent).toContain('5.1 秒')
    expect(card.textContent).toContain('你好，这是我的示范音频。')

    // 试听：请求 sample，拿到 WAV 并交给 Audio
    await click(card.querySelector('[data-dt2-vs-hear]'))
    await waitFor(() => { expect(FakeAudio.made.some((audio) => audio.src === 'blob:studio-test')).toBe(true) })
    expect(calls.some((call) => call.url.endsWith(`/voices/${VOICE.id}/sample`) && call.init?.method === 'POST')).toBe(true)

    // 设为当前声音
    await click(card.querySelector('[data-dt2-vs-use]'))
    expect(boardPrefs().voice).toBe(`local:${VOICE.id}`)
    await waitFor(() => { expect(dialog.textContent).toContain('已把「我的声音」设为导师的声音。'); expect((card.querySelector('[data-dt2-vs-use]') as HTMLButtonElement).disabled).toBe(true) })

    // 删除需要再点一次；删掉正在用的音色会退回自动挑选
    const del = card.querySelector('.dt2-vs-del') as HTMLButtonElement
    await click(del)
    const confirm = card.querySelector('.dt2-vs-confirm') as HTMLButtonElement
    expect(confirm.textContent).toContain('再点一次删除')
    await click(confirm)
    await waitFor(() => {
      expect(calls.some((call) => call.url.endsWith(`/voices/${VOICE.id}`) && call.init?.method === 'DELETE')).toBe(true)
      expect(dialog.querySelector(`[data-dt2-vs-voice="${VOICE.id}"]`)).toBeNull()
      expect(dialog.textContent).toContain('还没有本地音色')
    })
    expect(boardPrefs().voice).toBe('')
  })

  it('不是音频的文件在本地就被拦住，不发导入请求；引擎缺失时禁止训练并说明环境要求', async () => {
    const missing: StudioState = { ...emptyState(), engine: { state: 'missing', qwenTts: false, modelPresent: false, modelDir: undefined, whisperPresent: false, error: 'python-not-found' } }
    const fetchMock = vi.fn(async (url: string) => {
      calls.push({ url: String(url) })
      return json(missing)
    })
    vi.stubGlobal('fetch', fetchMock)
    const box = await paint(<VoiceStudioPanel onClose={() => {}} />)
    const dialog = box.querySelector('[role="dialog"]') as HTMLElement
    await waitFor(() => { expect(dialog.textContent).toContain('还没找到可用的本机引擎') })
    expect(dialog.textContent).toContain('需要 Python + CUDA 版 PyTorch + qwen_tts')
    expect(dialog.textContent).toContain('C:/Users/test/.dsh/local-voices')
    expect((dialog.querySelector('button[type="submit"]') as HTMLButtonElement).disabled).toBe(true)
    const input = dialog.querySelector('input[type="file"]') as HTMLInputElement
    const wrong = new File(['not audio'], 'notes.txt', { type: 'text/plain' })
    Object.defineProperty(input, 'files', { configurable: true, value: [wrong] })
    await act(async () => { input.dispatchEvent(new Event('change', { bubbles: true })) })
    await waitFor(() => { expect(dialog.textContent).toContain('请选择 MP3、WAV、M4A、FLAC 或 OGG 音频。') })
    expect(calls.some((call) => call.url.endsWith('/import'))).toBe(false)
  })

  it('失败的音色显示原因，可以点重新提炼；训练中的提交按钮禁用', async () => {
    const failed: StudioState = {
      ...emptyState(),
      voices: [{ ...VOICE, status: 'failed', preview: false, error: { code: 'audio-too-short', message: 'The usable audio is only 0.5s' } }],
    }
    let phase: 'failed' | 'training' = 'failed'
    vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
      const target = String(url)
      calls.push({ url: target, init })
      if (target.endsWith('/retrain')) { phase = 'training'; return json({ ok: true, voice: { ...VOICE, status: 'training' } }, 202) }
      return json(phase === 'failed' ? failed : trainingState())
    }))
    const box = await paint(<VoiceStudioPanel onClose={() => {}} />)
    const dialog = box.querySelector('[role="dialog"]') as HTMLElement
    await waitFor(() => { expect(dialog.textContent).toContain('这次提炼没有成功') })
    expect(dialog.textContent).toContain('能用的音频太短了')
    expect(dialog.textContent).toContain('The usable audio is only 0.5s')
    await click([...dialog.querySelectorAll('button')].find((button) => button.textContent?.includes('重新提炼')))
    await waitFor(() => {
      expect(calls.some((call) => call.url.endsWith(`/voices/${VOICE.id}/retrain`) && call.init?.method === 'POST')).toBe(true)
      expect(dialog.textContent).toContain('正在本地训练「我的声音」')
    })
  })

  it('关闭本地克隆：立即变成已关闭面板，不显示导入和音色；重新开启后恢复', async () => {
    let enabled = true
    const disabledState = (): StudioState => ({
      ...emptyState(),
      engine: { state: 'disabled', qwenTts: false, modelPresent: true, modelDir: ENGINE.modelDir, whisperPresent: true, error: 'local-disabled', checkedAt: ENGINE.checkedAt },
      voices: [{ ...VOICE }],
    })
    vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
      const target = String(url)
      calls.push({ url: target, init })
      if (target.endsWith('/local')) {
        enabled = Boolean((JSON.parse(String(init?.body)) as { enabled?: boolean }).enabled)
        return json(enabled ? readyState() : disabledState())
      }
      return json(enabled ? readyState() : disabledState())
    }))
    const box = await paint(<VoiceStudioPanel onClose={() => {}} />)
    const dialog = box.querySelector('[role="dialog"]') as HTMLElement
    await waitFor(() => { expect(dialog.textContent).toContain('我的声音'); expect(dialog.querySelector('[data-dt2-vs-voice]')).toBeTruthy() })
    const offButton = [...dialog.querySelectorAll('button')].find((button) => button.textContent?.trim() === '关闭本地克隆')
    await click(offButton)
    await waitFor(() => {
      expect(calls.some((call) => call.url.endsWith('/local'))).toBe(true)
      expect(dialog.textContent).toContain('不会启动 Python / Qwen3-TTS')
      expect(dialog.querySelector('[data-dt2-vs-off]')).toBeTruthy()
      expect(dialog.textContent).not.toContain('导入示范音频')
      expect(dialog.querySelector('[data-dt2-vs-voice]')).toBeNull()
    })
    expect(JSON.parse(String(calls.find((call) => call.url.endsWith('/local'))?.init?.body))).toEqual({ enabled: false })
    await click(dialog.querySelector('[data-dt2-vs-off] button'))
    await waitFor(() => {
      expect(dialog.textContent).toContain('导入示范音频')
      expect(dialog.querySelector('[data-dt2-vs-off]')).toBeNull()
      expect(dialog.querySelector('[data-dt2-vs-voice]')).toBeTruthy()
    })
  })
})

describe('设置面板里选本地音色', () => {
  it('列出「我的克隆音色」，打开声音工坊，并记住选择', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      const target = String(url)
      calls.push({ url: target })
      if (target.endsWith('/diagnostic-tutor/voice/state')) return json({ ok: true, ready: false })
      if (target.endsWith('/diagnostic-tutor/voice/gateway')) return json({ ok: true, online: true, provider: 'bailian' })
      if (target.endsWith('/diagnostic-tutor/voice-studio/state')) return json(readyState())
      throw new Error(`unexpected request: ${target}`)
    }))
    const box = await paint(<VoicePick locale="zh" />)
    await waitFor(() => { expect(box.querySelector(`option[value="local:${VOICE.id}"]`)).toBeTruthy() })
    const groups = [...box.querySelectorAll('optgroup')]
    expect(groups.map((group) => group.label)).toEqual(['电脑自带（免费）', '我的克隆音色（本机 Qwen3-TTS）', '云端音色（按量付费）', 'DeepSeek 语音（要先填 API Key）'])
    const cloudOption = box.querySelector('option[value="bailian:sweetheart"]')
    expect(cloudOption?.textContent).toBe('甜心少女 · 百炼声音复刻')
    await change(box.querySelector('select'), 'bailian:sweetheart')
    expect(boardPrefs().voice).toBe('bailian:sweetheart')
    expect(box.querySelector('small')?.textContent).toContain('阿里云百炼云端合成')
    await change(box.querySelector('select'), `local:${VOICE.id}`)
    expect(boardPrefs().voice).toBe(`local:${VOICE.id}`)
    expect(box.querySelector('small')?.textContent).toContain('不上传文字')
    await click(box.querySelector('[data-dt2-wb-act="voice-studio"]'))
    await waitFor(() => { expect(document.querySelector('[data-dt2-voice-studio]')).toBeTruthy() })
    // 弹层挂在 body 上，不在设置面板里
    expect(box.querySelector('[data-dt2-voice-studio]')).toBeNull()
    expect(document.body.style.overflow).toBe('hidden')
    const close = document.querySelector('.dt2-vs-done') as HTMLButtonElement
    await click(close)
    await waitFor(() => { expect(document.querySelector('[data-dt2-voice-studio]')).toBeNull(); expect(document.body.style.overflow).toBe('') })
  })

  it('正在用的本地音色不在了就退回自动，并提示原因', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      const target = String(url)
      if (target.endsWith('/diagnostic-tutor/voice/state')) return json({ ok: true, ready: false })
      if (target.endsWith('/diagnostic-tutor/voice-studio/state')) return json(emptyState())
      throw new Error(`unexpected request: ${target}`)
    }))
    setBoardPrefs({ voice: 'local:v-missing000' })
    const box = await paint(<VoicePick locale="zh" />)
    await waitFor(() => {
      expect(boardPrefs().voice).toBe('')
      expect(box.querySelector('small')?.textContent).toContain('这个本地音色现在用不了')
    })
    expect(box.querySelector('option[value="local:v-missing000"]')).toBeNull()
  })

  it('本地克隆关闭时：列表里不出现本地音色，保留原本的云端音色，旧的本地选择退回自动并说明', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      const target = String(url)
      if (target.endsWith('/diagnostic-tutor/voice/state')) return json({ ok: true, ready: false })
      if (target.endsWith('/diagnostic-tutor/voice/gateway')) return json({ ok: true, online: true })
      if (target.endsWith('/diagnostic-tutor/voice-studio/state')) {
        return json({ ...readyState(), engine: { state: 'disabled', qwenTts: false, modelPresent: true, whisperPresent: true, error: 'local-disabled', checkedAt: ENGINE.checkedAt } })
      }
      throw new Error(`unexpected request: ${target}`)
    }))
    setBoardPrefs({ voice: `local:${VOICE.id}` })
    const box = await paint(<VoicePick locale="zh" />)
    await waitFor(() => {
      expect(box.querySelector('optgroup[label="我的克隆音色（本机 Qwen3-TTS）"] option[disabled]')?.textContent).toBe('本地克隆已关闭')
      expect(boardPrefs().voice).toBe('')
      expect(box.querySelector('small')?.textContent).toContain('本地克隆已关闭')
    })
    expect(box.querySelector(`option[value="local:${VOICE.id}"]`)).toBeNull()
    expect([...box.querySelectorAll('optgroup')].map((group) => group.label)).toEqual(['电脑自带（免费）', '我的克隆音色（本机 Qwen3-TTS）', '云端音色（按量付费）', 'DeepSeek 语音（要先填 API Key）'])
    expect(box.querySelector('option[value="bailian:sweetheart"]')?.textContent).toBe('甜心少女 · 百炼声音复刻')
    await change(box.querySelector('select'), 'bailian:sweetheart')
    expect(boardPrefs().voice).toBe('bailian:sweetheart')
    expect(box.querySelector('small')?.textContent).toContain('按实际用量从你的阿里云账户扣费')
  })
})
