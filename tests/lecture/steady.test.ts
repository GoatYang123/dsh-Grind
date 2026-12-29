/** 声音断了怎么接：从断的地方接着念，不重头、不让后面整节课都没声音。 */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { cloudVoice } from '../../src/client/lecture/cloud-voice.js'
import { steady } from '../../src/client/lecture/steady.js'
import { systemVoice, wakeVoice } from '../../src/client/lecture/voice.js'
import type { SpeakOptions, Voice } from '../../src/client/lecture/voice.js'

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks() })
const LINE = '先看左边这条线，再看右边那一条，它们在中间碰上。'
/** 一个听指挥的声音：每次叫它念，记下从哪念起。 */
function fake() {
  const asked: { text: string; from: number; options: SpeakOptions }[] = []
  const voice: Voice = { silent: false, speak: (text, options) => { asked.push({ text, from: options.from ?? 0, options }); return () => {} } }
  return { asked, voice, last: () => asked.at(-1)!.options }
}
function listener() {
  const events: string[] = []
  return { events, options: { rate: 1, onStart: () => events.push('start'), onProgress: () => {}, onEnd: () => events.push('end'), onFail: () => events.push('fail') } }
}

it('念到一半断了：从断的那个字接着念，不从头再来', () => {
  const { asked, voice, last } = fake()
  const { events, options } = listener()
  steady(voice, () => {}).speak(LINE, options)
  last().onStart(); last().onProgress(8); last().onFail()
  expect(asked.map(({ from }) => from)).toEqual([0, 8])
  last().onStart(); last().onEnd()
  expect(events).toEqual(['start', 'end'])
})

it('接着念也不行：这一句剩下的看字幕，下一句照样开口', () => {
  const { asked, voice, last } = fake()
  const { events, options } = listener()
  const talk = steady(voice, () => {})
  talk.speak(LINE, options)
  last().onStart(); last().onProgress(8); last().onFail(); last().onFail()
  vi.advanceTimersByTime(20_000)
  expect(events).toEqual(['start', 'end'])
  talk.speak('下一句。', options)
  expect(asked.at(-1)!.text).toBe('下一句。')
})

it('连着三句都不行才说一声，歇一会儿再试；从来没出过声的，还是当场说用不了', () => {
  const { asked, voice, last } = fake()
  const lost = vi.fn()
  const talk = steady(voice, lost)
  const { events, options } = listener()
  talk.speak('一。', options)
  last().onFail()
  expect(events).toEqual(['fail'])
  talk.speak('二二二二。', options); last().onStart(); last().onEnd()
  for (let i = 0; i < 3; i++) {
    expect(lost).not.toHaveBeenCalled()
    const stop = talk.speak(LINE, options)
    last().onFail(); vi.advanceTimersByTime(400); last().onFail(); stop()
  }
  expect(lost).toHaveBeenCalledTimes(1)
  const before = asked.length
  talk.speak(LINE, options)
  expect(asked).toHaveLength(before)
  vi.advanceTimersByTime(31_000)
  talk.speak(LINE, options)
  expect(asked).toHaveLength(before + 1)
  expect(events.filter((one) => one === 'fail')).toHaveLength(1)
})

it('快念完时断的，当它念完了，不把最后几个字再念一遍', () => {
  const { asked, voice, last } = fake()
  const { events, options } = listener()
  steady(voice, () => {}).speak(LINE, options)
  last().onStart(); last().onProgress(LINE.length - 2); last().onFail()
  expect([events, asked.length]).toEqual([['start', 'end'], 1])
})

it('DeepSeek 的声音放到一半断了：换电脑的声音从那里接着念；停在半路不动的也算断', async () => {
  const played: { onplaying?: () => void; onerror?: () => void; currentTime: number; duration: number; paused: boolean; ended: boolean; play: () => Promise<void>; pause: () => void }[] = []
  vi.stubGlobal('Audio', class { currentTime = 0; duration = 10; paused = false; ended = false; play = async (): Promise<void> => {}; pause = (): void => {}; constructor() { played.push(this) } })
  vi.stubGlobal('requestAnimationFrame', (run: () => void) => setTimeout(run, 16))
  vi.stubGlobal('cancelAnimationFrame', (id: number) => { clearTimeout(id) })
  vi.stubGlobal('fetch', async () => ({ ok: true, blob: async () => ({}) }))
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:x')
  for (const broken of [() => { played.at(-1)!.onerror!() }, () => { vi.advanceTimersByTime(6_000) }]) {
    const { asked, voice } = fake()
    const { events, options } = listener()
    cloudVoice('zh_female_1' as never, voice, () => {}).speak(LINE, options)
    await vi.advanceTimersByTimeAsync(1)
    played.at(-1)!.onplaying!()
    played.at(-1)!.currentTime = 5
    vi.advanceTimersByTime(40)
    broken()
    expect(asked.map(({ from }) => from)).toEqual([Math.floor(LINE.length / 2)])
    asked[0]!.options.onStart()
    expect(events).toEqual(['start'])
  }
})

it('电脑的声音：上一句自己念完的不再叫停；闲下来却没说念完，不用干等', async () => {
  const spoken: { text: string; onstart?: () => void; onboundary?: (e: { charIndex: number }) => void; onend?: () => void }[] = []
  const synth = { speaking: false, pending: false, paused: false, getVoices: () => [{ name: 'T', lang: 'zh-CN', localService: true, default: true }], cancel: vi.fn(), resume: () => {}, speak: (one: never) => { spoken.push(one); synth.speaking = true } }
  vi.stubGlobal('SpeechSynthesisUtterance', class { constructor(readonly text: string) {} })
  vi.stubGlobal('speechSynthesis', synth)
  const voice = (await systemVoice('zh'))!
  const a = listener()
  voice.speak(LINE, a.options)
  // 头一句：说开口了，十来秒以后才真的出声，中间不算开口，也不算坏了
  spoken[0]!.onstart!(); vi.advanceTimersByTime(12_000)
  expect(a.events).toEqual([])
  spoken[0]!.onboundary!({ charIndex: 0 }); synth.speaking = false; spoken[0]!.onend!()
  voice.speak(LINE, a.options)
  expect(synth.cancel).not.toHaveBeenCalled()
  // 念到一半闲下来了
  spoken[1]!.onstart!(); spoken[1]!.onboundary!({ charIndex: 6 }); synth.speaking = false
  vi.advanceTimersByTime(1_100)
  expect(a.events).toEqual(['start', 'end', 'start', 'fail'])
  // 已经接下、只是出声慢的，不急着重念
  const b = listener()
  voice.speak(LINE, b.options)
  vi.advanceTimersByTime(4_000)
  expect(spoken).toHaveLength(3)
  spoken[2]!.onstart!(); spoken[2]!.onboundary!({ charIndex: 0 })
  expect(b.events).toEqual(['start'])
})

it('进教室先悄悄叫醒声音：不出声；还没醒就点了播放，排在后面念，不打断', async () => {
  const spoken: { text: string; volume?: number; onend?: () => void }[] = []
  const synth = { speaking: false, pending: false, paused: false, getVoices: () => [{ name: 'T', lang: 'zh-CN', localService: true, default: true }], cancel: vi.fn(), resume: () => {}, speak: (one: never) => { spoken.push(one); synth.speaking = true } }
  vi.stubGlobal('SpeechSynthesisUtterance', class { constructor(readonly text: string) {} })
  vi.stubGlobal('speechSynthesis', synth)
  await wakeVoice('zh', '')
  await wakeVoice('zh', '')
  expect(spoken).toMatchObject([{ volume: 0 }])
  const { events, options } = listener()
  ;(await systemVoice('zh'))!.speak(LINE, options)
  vi.advanceTimersByTime(9_000)
  expect([synth.cancel.mock.calls.length, spoken.length, events]).toEqual([0, 2, []])
  spoken[0]!.onend!()
})
