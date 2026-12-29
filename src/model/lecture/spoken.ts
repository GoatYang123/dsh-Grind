/**
 * 嘴上说的这几句，耳朵跟不跟得上。学生只听一遍：一句里塞三四个式子、两三个结果，或者把板上的推导又念一遍，听着就是念稿，也学不进去。
 *
 * 只在收下以后提醒导师下一段怎么说，不为这个退回：退一次，学习者就多等一遍。
 */
import type { Step } from './types.js'

/** 一步里最多说这么多字（中文按字，英文按词），一个式子按两个算。拿真导师讲过的 440 句定的：超过的约占四分之一。 */
const MOST = { zh: { step: 80, sentence: 50 }, en: { step: 50, sentence: 30 } }
const FORMULAS = 5
const TEX = /\$[^$]+\$/g
const length = (text: string, zh: boolean): number => (zh ? [...text.replace(TEX, '□□').replace(/[a-z]+/gi, 'x').replace(/\s/g, '')].length : text.replace(TEX, 'x x').split(/\s+/).filter(Boolean).length)
const bare = (tex: string): string => tex.replace(/[\s$]|\\(?:left|right|displaystyle|[,;:!])/g, '')

/** 嘴上的式子，有几个是照着正在写的推导念的。 */
function recited({ say, do: action }: Step): number {
  if (action?.type !== 'derive') return 0
  const lines = action.lines.map(({ tex }) => bare(tex))
  return (say.match(TEX) ?? []).map(bare).filter((one) => one.length > 3 && lines.some((line) => line.includes(one))).length
}

/** 这一步哪里太满。不满就是 undefined。 */
export function crowded(step: Step): string | undefined {
  const { say } = step
  const zh = /[㐀-鿿]/.test(say)
  const most = zh ? MOST.zh : MOST.en
  if (recited(step) >= 3) return 'reads the derivation out line by line'
  const formulas = say.match(TEX)?.length ?? 0
  if (formulas >= FORMULAS) return `has ${formulas} formulas in it`
  if (length(say, zh) > most.step || say.split(/[。？！；]|[.?!;](?=\s|$)/).some((one) => length(one, zh) > most.sentence)) return 'is too long to take in by ear'
  if ((say.match(/[；;]/g)?.length ?? 0) >= 2) return 'strings several statements together with semicolons'
  return undefined
}

/** 提醒导师的一句话：最满的是哪几步，往后怎么说。都不满就是 undefined。 */
export function spokenAdvice(steps: readonly Step[]): string | undefined {
  const found = steps.flatMap((step, i) => { const why = crowded(step); return why ? [`step ${i + 1} ${why}`] : [] })
  if (found.length === 0) return undefined
  return `The learner hears each line once, and ${found.slice(0, 3).join('; ')}. This part stays as it is. From the next part on, give such a line two or three steps, one thing in each. Leave the working to the board and say why the move is made or where to look.`
}
