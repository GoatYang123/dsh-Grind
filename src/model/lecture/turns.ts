/**
 * 选过几次选项，不等于自己做过一遍。讲到第三段还没让学习者从头做过一件完整的事，就提醒导师把下一段交给他。
 *
 * 随收下的结果发，不退回：什么时候交给他最合适，导师比程序清楚。
 */
import { aloudOf } from './said.js'
import { actionMs, speechMs } from './timing.js'
import type { LessonCard, Segment, Step } from './types.js'

const PARTS = 3
/** 留着空让他自己写：不给选项的提问，或者板上最后一件东西带着「……?」。 */
function handsOver(steps: readonly Step[]): boolean {
  const end = steps.at(-1)?.do
  if (end?.type === 'ask') return !end.options
  const text = end?.type === 'write' ? end.text : end?.type === 'table' ? end.rows.flat().join(' ') : ''
  return /…[?？]/.test(text)
}

export function stillTheirs(card: LessonCard | undefined, before: readonly Segment[], steps: readonly Step[]): string | undefined {
  // 讲历史的课，没有「从头做一遍」这回事
  if (card?.kind === 'past') return undefined
  const lessons = before.filter(({ kind, dropped }) => kind === 'lesson' && !dropped)
  if (lessons.length + 1 < PARTS || handsOver(steps) || lessons.some((part) => handsOver(part.steps))) return undefined
  return 'So far the learner has listened or picked an option, and has not done the whole thing once. Make one of the next parts theirs, before the last one: a fresh task like the goal of the lesson, from its first line, ending in an open "ask" (no options). Say what they need for it, not how it comes out. The part after it works it out on the board.'
}

/** 停下来答一道题，大约多久。 */
const TRY_MS = 20_000
/**
 * 话说得短，一段就只有半分钟。导师按段数估，以为讲够了，其实才用掉一半时间，目标也没做完整。
 * 所以按真正说的话来算，每段告诉它用了几分钟、下课前要做完的是什么。时间快到了就不说了，不催它凑长。
 */
export function pacing(planned: { readonly minutes: number; readonly goal: string } | undefined, before: readonly Segment[], steps: readonly Step[]): string | undefined {
  if (!planned || !planned.goal) return undefined
  const all = [...before.filter(({ kind, dropped }) => kind === 'lesson' && !dropped).flatMap((part) => part.steps), ...steps]
  const used = all.reduce((sum, { say, do: action }) => { const spoken = speechMs(aloudOf(say)); return sum + Math.max(spoken, actionMs(action, spoken)) + (action?.type === 'ask' ? TRY_MS : 0) }, 0) / 60_000
  if (used > planned.minutes * 0.8) return undefined
  return `About ${Math.max(1, Math.round(used))} of the planned ${planned.minutes} minutes are used. Before the last part ends, this has to be done whole, by them when it is something one does, and asking them for one step of it does not count: ${JSON.stringify(planned.goal)}. What is still missing for it comes next; do not stretch what is already clear.`
}
