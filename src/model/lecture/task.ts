/**
 * 导师说「轮到你自己算，算完再往下看」，就真的停下来等他算，不接着念答案。规则让导师在下一步就填上答案，
 * 播放器以前只在提问时停，学习者还没动笔就听到了。只听话里怎么说；以前写好的课也管用。
 */
import type { Segment } from './types.js'

const DO = '(?:算|写|念|想|做|试|画|说|推|填|猜|答|读|背|译|列|证)'
const GO = '(?:往下(?![推算写化乘除代约])|继续(?![推算写化乘除代约])|接着(?:听|看|往下)|听|看(?:答案|后面|下面|我)|对(?:答案|一下|一对|照))'
const TURN = new RegExp([
  // 「等会儿就轮到你」是预告，不是现在
  '(?<!(?<!现在)就|才|再|会|将|要|快|不|没|下一[段步题节个]|接下来|马上|待会儿?|等会儿?|等下)轮到你(?!们?的时候)',
  // 先在纸上算一遍，再听后面的答案
  `先[^。！？]{0,16}(?:自己|纸上|心里|试着?|一遍)[^。！？]{0,20}再${GO}`,
  // 念完再继续
  `${DO}(?:完|好)了?(?:以后|之后)?[，,]?(?:再|就)${GO}`,
  '停(?:一)?(?:下|会儿?)(?:来)?[，,]?(?:你)?(?:先)?(?:自己|试着)',
  `(?:请|你|自己)(?:先)?(?:拿[^。！？，,]{0,6}[，,]?)?在(?:草稿)?纸上[^。！？，,]{0,8}${DO}(?![的过了])`,
  '(?<!will be |soon |be |next )\\byour turn\\b',
  '\\b(?:try|work|say|write|do|solve|compute|answer)\\b[^.!?]{0,60}\\bbefore you (?:go|read|listen|move|continue|carry)\\b',
  '\\bpause (?:here|now|for a moment|the lesson)\\b',
].join('|'), 'iu')

/** 这一步把事情交给了学习者，说完该停。后面紧跟着提问的不算：提问自己会停。 */
export function leavesToYou({ steps }: Pick<Segment, 'steps'>, at: number): boolean {
  const step = steps[at]
  return step !== undefined && step.do?.type !== 'ask' && steps[at + 1]?.do?.type !== 'ask' && TURN.test(step.say.replace(/\$[^$]*\$/g, '式'))
}
