/**
 * 一句没念成，不让后面整节课都没声音。
 *
 * - 念到一半断的，从断的地方接着念，不从头再来。
 * - 还是不行，这一句剩下的看字幕，下一句照样开口。
 * - 连着三句都不行，歇一会儿再试，免得每句前面都停一下；这时说一声。
 * - 从来没出过声的，是这台电脑用不了，照旧全程看字幕。
 */
import { speechMs } from '../../model/lecture/timing.js'
import { stoppedAt } from './playing.js'
import { silentVoice } from './voice.js'
import type { Voice } from './voice.js'

const RESTS_MS = [30_000, 90_000]
/** 一开口就断的，隔这么久再试：有的电脑上，刚停下上一句就念下一句，会直接被丢掉。 */
const AGAIN_MS = 300

export function steady(voice: Voice, onLost: () => void): Voice {
  let worked = false
  let missed = 0
  let restUntil = 0
  return {
    silent: voice.silent,
    prepare: (texts) => { if (Date.now() >= restUntil) voice.prepare?.(texts) },
    speak(text, options) {
      const { rate, from: first = 0 } = options
      let live = true
      let stop = (): void => {}
      let begun = false
      let again = true
      const onStart = (): void => { if (!begun) { begun = true; options.onStart() } }
      /** 剩下的看字幕。 */
      const quietly = (from: number): void => { stop = silentVoice.speak(text, { ...options, from, onStart }) }
      const go = (from: number): void => {
        let since: number | undefined
        let heard = from
        stop = voice.speak(text, {
          ...options, from,
          onStart: () => { worked = true; since ??= Date.now(); onStart() },
          onProgress: (at) => { heard = Math.max(heard, at); options.onProgress(at) },
          onEnd: () => { missed = 0; options.onEnd() },
          onFail: () => {
            if (!live) return
            if (!worked) { options.onFail(); return }
            // 没报过念到哪的，按念了多久来估
            const at = since === undefined ? from : heard > from ? stoppedAt(text, heard, 0, rate) : from + stoppedAt(text.slice(from), 0, Date.now() - since, rate)
            // 只剩一两个字，当它念完了：再念一遍反而是重复
            if (since !== undefined && text.length - at <= 3) { missed = 0; options.onEnd(); return }
            if (again) {
              again = false
              if (since !== undefined) { go(at); return }
              const timer = setTimeout(() => { go(at) }, AGAIN_MS)
              stop = () => { clearTimeout(timer) }
              return
            }
            missed += 1
            if (missed >= 3) {
              restUntil = Date.now() + RESTS_MS[Math.min(missed - 3, RESTS_MS.length - 1)]!
              if (missed === 3) onLost()
            }
            quietly(at)
          },
        })
      }
      if (Date.now() < restUntil) quietly(first)
      else go(first)
      return () => { live = false; stop() }
    },
  }
}
