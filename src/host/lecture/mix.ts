/**
 * 课堂提问的选项换个顺序再上板。模型爱把对的写在第一个：真课里十五道有十二道是 A，学习者不看题也选得对。
 * 备好的回应跟着自己的选项走，多出来给跳过的人的那一句还在最后。
 */
import { keepsOrder } from '../../model/options.js'
import type { Step } from '../../model/lecture/types.js'
import { shuffled } from '../course/asked.js'

/** 话里拿「第一个」「选 B」指选项的，照导师给的顺序放。 */
export function mixedAsk(steps: Step[], mix: (options: readonly string[]) => string[] = shuffled): Step[] {
  const last = steps.at(-1)
  const ask = last?.do
  if (!last || ask?.type !== 'ask' || !ask.options) return steps
  const { options: given, replies } = ask
  if (keepsOrder({ question: `${last.say}\n${ask.question}`, options: given, why: (replies ?? []).join('\n') })) return steps
  const options = mix(given)
  return [...steps.slice(0, -1), { ...last, do: { ...ask, options, ...(replies ? { replies: [...options.map((option) => replies[given.indexOf(option)] ?? ''), ...replies.slice(given.length)] } : {}) } }]
}
