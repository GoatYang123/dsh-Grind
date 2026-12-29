/**
 * 宿主端合成、浏览器端播放的声音：DeepSeek 云端音色，以及声音工坊里的本机 Qwen3-TTS 音色。
 * 下一句提前要好，中间不停顿；哪一句没拿到，就换电脑自带的声音接着讲，不让课停下来。
 * 只换那一句，后面的接着试。没有账号、余额不够、本地音色没了，再试也没用，才一直换下去。
 */
import type { CloudVoice } from '../../model/lecture/timing.js'
import type { SpeakOptions, Voice } from './voice.js'

const BASE = '/diagnostic-tutor/voice'
/** 一句话等这么久还没合成好，就先用别的声音。 */
const WAIT_MS = 12_000
/** 上一句刚断过，这一句就不等那么久。 */
const WAIT_AGAIN_MS = 4_000
/** 连着断了两句、三句……，先歇这么久再试，免得每一句前面都停一下。 */
const RESTS_MS = [15_000, 60_000]
/** 本机第一次合成要先把模型载入显卡，等久一点，别把刚点开的声音换成系统音。 */
const LOCAL_WAIT_MS = 60_000
const LOCAL_WAIT_AGAIN_MS = 25_000
const LOCAL_RESTS_MS = [20_000, 120_000]
/** 百炼云端音色经本机网关转发，首次句子要等网关请求百炼再下载音频。 */
const BAILIAN_WAIT_MS = 90_000
const BAILIAN_WAIT_AGAIN_MS = 45_000
const BAILIAN_RESTS_MS = [15_000, 60_000]
const KEEP = 24
export type CloudProblem = 'no-account' | 'no-balance' | 'busy' | 'offline' | 'failed' | 'local-missing' | 'local-busy' | 'local-failed' | 'bailian'
/** 这几种过一会儿可能就好了，说一声就够。 */
export const PASSING = ['busy', 'offline', 'failed', 'local-busy', 'local-failed', 'bailian'] as const satisfies readonly CloudProblem[]

export async function cloudReady(): Promise<boolean> {
  try { return ((await (await fetch(`${BASE}/state`)).json()) as { ready?: boolean }).ready === true } catch { return false }
}

/** 本机百炼网关（旧实现的「甜心少女 · 百炼声音复刻」）是否在线。 */
export async function bailianReady(): Promise<boolean> {
  try { return ((await (await fetch(`${BASE}/gateway`)).json()) as { online?: boolean }).online === true } catch { return false }
}

async function clip(text: string, voice: string): Promise<string> {
  const reply = await fetch(`${BASE}/speak`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, voice }) })
  if (!reply.ok) throw new Error(((await reply.json().catch(() => ({}))) as { error?: { code?: string } }).error?.code ?? 'failed')
  return URL.createObjectURL(await reply.blob())
}

interface RemoteOptions {
  readonly voice: string
  readonly backup: Voice | undefined
  readonly onTrouble: (problem: CloudProblem) => void
  readonly waitMs: number
  readonly againMs: number
  readonly rests: readonly number[]
  readonly permanent: readonly CloudProblem[]
  readonly timeoutProblem: CloudProblem
  readonly failureProblem: CloudProblem
  readonly mapProblem: (raw: string) => CloudProblem
}

function remoteVoice({ voice, backup, onTrouble, waitMs, againMs, rests, permanent, timeoutProblem, failureProblem, mapProblem }: RemoteOptions): Voice {
  const clips = new Map<string, Promise<string>>()
  let broken = false
  let missed = 0
  let restUntil = 0
  const off = (): boolean => broken || Date.now() < restUntil
  const load = (text: string): Promise<string> => {
    const known = clips.get(text)
    if (known) return known
    const next = clip(text, voice)
    clips.set(text, next)
    // 没拿到的不留着，下次再要
    next.catch(() => clips.delete(text))
    for (const [old, url] of clips) {
      if (clips.size <= KEEP) break
      clips.delete(old)
      void url.then((href) => URL.revokeObjectURL(href), () => undefined)
    }
    return next
  }
  return {
    silent: false,
    prepare: (texts) => { if (!off()) for (const text of texts) load(text).catch(() => undefined) },
    speak(text, options) {
      const instead = (): (() => void) => { if (backup) return backup.speak(text, options); options.onFail(); return () => {} }
      if (off()) return instead()
      let stop = (): void => {}
      let live = true
      /** 这一句已经换了别的声音，迟到的就不放了，免得两个声音叠在一起。 */
      let given = false
      const giveUp = (problem: string): void => {
        if (!live || given) return
        given = true
        clearTimeout(late)
        stop()
        const known = mapProblem(problem)
        broken = permanent.includes(known)
        missed += 1
        if (missed > 1) restUntil = Date.now() + rests[Math.min(missed - 2, rests.length - 1)]!
        // 连着断的只说一次
        if (broken || missed === 1) onTrouble(known)
        stop = instead()
      }
      const late = setTimeout(() => giveUp(timeoutProblem), missed > 0 ? againMs : waitMs)
      load(text).then((url) => { if (live && !given) stop = play(url, text, options, () => { clearTimeout(late); missed = 0 }, () => giveUp(failureProblem)) }, (error: Error) => giveUp(error.message))
      return () => { live = false; clearTimeout(late); stop() }
    },
  }
}

const CLOUD_KNOWN: readonly CloudProblem[] = ['no-account', 'no-balance', 'busy', 'offline']
const cloudProblem = (raw: string): CloudProblem => CLOUD_KNOWN.find((one) => one === raw) ?? 'failed'

export function cloudVoice(id: CloudVoice, backup: Voice | undefined, onTrouble: (problem: CloudProblem) => void): Voice {
  return remoteVoice({
    voice: id, backup, onTrouble,
    waitMs: WAIT_MS, againMs: WAIT_AGAIN_MS, rests: RESTS_MS,
    permanent: ['no-account', 'no-balance'], timeoutProblem: 'busy', failureProblem: 'failed', mapProblem: cloudProblem,
  })
}

const localProblem = (raw: string): CloudProblem => {
  if (raw === 'local-missing') return 'local-missing'
  if (raw === 'local-busy') return 'local-busy'
  return 'local-failed'
}

/** 声音工坊里的本地音色：走同一个宿主接口，只是 voice 写成 `local:<id>`，并把等待时间放长给模型载入。 */
export function localVoice(id: string, backup: Voice | undefined, onTrouble: (problem: CloudProblem) => void): Voice {
  return remoteVoice({
    voice: `local:${id}`, backup, onTrouble,
    waitMs: LOCAL_WAIT_MS, againMs: LOCAL_WAIT_AGAIN_MS, rests: LOCAL_RESTS_MS,
    permanent: ['local-missing'], timeoutProblem: 'local-busy', failureProblem: 'local-failed', mapProblem: localProblem,
  })
}

/** 原本的「甜心少女 · 百炼声音复刻」：走本机 59765 网关转发到阿里云百炼，按量计费。 */
export function bailianVoice(backup: Voice | undefined, onTrouble: (problem: CloudProblem) => void): Voice {
  return remoteVoice({
    voice: 'bailian:sweetheart', backup, onTrouble,
    waitMs: BAILIAN_WAIT_MS, againMs: BAILIAN_WAIT_AGAIN_MS, rests: BAILIAN_RESTS_MS,
    permanent: [], timeoutProblem: 'bailian', failureProblem: 'bailian',
    mapProblem: (raw) => (raw === 'bailian' ? 'bailian' : 'bailian'),
  })
}

function play(url: string, text: string, { rate, from = 0, onStart, onProgress, onEnd }: SpeakOptions, heard: () => void, fail: () => void): () => void {
  const audio = new Audio(url)
  let live = true
  let frame = 0
  audio.playbackRate = rate
  if (from > 0) audio.onloadedmetadata = () => { if (Number.isFinite(audio.duration)) audio.currentTime = (from / text.length) * audio.duration }
  // 没有逐字的位置，就按放到几成来估
  const follow = (): void => {
    if (!live) return
    if (audio.duration > 0 && Number.isFinite(audio.duration)) onProgress(Math.floor((audio.currentTime / audio.duration) * text.length))
    frame = requestAnimationFrame(follow)
  }
  const over = (then: () => void) => () => { if (live) { live = false; cancelAnimationFrame(frame); then() } }
  audio.onplaying = () => { if (live) { heard(); onStart(); follow() } }
  audio.onended = over(onEnd)
  audio.onerror = over(fail)
  audio.play().catch(over(fail))
  return () => { live = false; cancelAnimationFrame(frame); audio.pause() }
}
