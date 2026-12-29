/**
 * 复习有两种，开头第一句就问是哪一种。
 *
 * - 普通复习：时间够，每一块都带着过一遍。
 * - 速通复习：时间不够。先问一共有几小时，再按分数排先后，装不下的先放下；没学过的人也能走。
 *
 * 两种讲起来一样，都是带着过，差的只是「过哪几块、谁先谁后」。装得下哪几块在 `gauge.ts` 的 `placed`。
 */
import { numberOf } from '../lecture/symbols.js'
import type { Locale } from '../schema.js'
import type { Course } from './types.js'

interface Asked { readonly question: string; readonly options: readonly string[] }
export const REVIEW_WAY: Record<Locale, Asked & { readonly hints: readonly string[] }> = {
  zh: { question: '这次怎么复习？', options: ['普通复习', '速通复习'], hints: ['时间够，每一块都带你过一遍', '时间紧，先过分多的，来不及的先放下'] },
  en: { question: 'How do you want to review?', options: ['Full review', 'Sprint'], hints: ['There is time, so we go over every part', 'Time is short: the parts worth most marks first, the rest set aside'] },
}
export const SPRINT_HOURS: Record<Locale, Asked> = {
  zh: { question: '一共能拿出几小时？', options: ['大约 1 小时', '大约 2 小时', '大约 4 小时', '8 小时以上'] },
  en: { question: 'How many hours do you have in all?', options: ['About 1 hour', 'About 2 hours', 'About 4 hours', '8 hours or more'] },
}
const MINUTES = [60, 120, 240, 480]

/** 选的是速通，或者自己写了这个意思。 */
export const saysSprint = (answer: string | null | undefined, locale: Locale): boolean =>
  answer != null && answer !== REVIEW_WAY[locale].options[0] && (answer === REVIEW_WAY[locale].options[1] || /速通|速成|突击|来不及|时间(?:不够|很?紧)|\b(?:sprint|cram|rush|short of time)/i.test(answer))

type Told = Pick<Course, 'basics' | 'kind' | 'locale'>
const answerTo = ({ basics }: Told, asked: Asked): string | null | undefined => basics?.find(({ question }) => question === asked.question)?.answer
export const isSprint = (course: Told): boolean => course.kind === 'review' && saysSprint(answerTo(course, REVIEW_WAY[course.locale]), course.locale)

/** 自己写的「3 到 5 小时」「两三个小时」「一个半小时」「一晚上」。说的是一段的，照少的算；看不懂的就当没说。 */
export function minutesSaid(answer: string): number | undefined {
  // 「每天 2 小时」不知道一共几天
  if (/每天|每晚|a day|per day|each day/i.test(answer)) return undefined
  const text = answer.normalize('NFKC')
    .replace(/(?![百千])[零〇一二两三四五六七八九十百千]+/g, (words) => {
      // 「两三」「三四十」照少的算，时间段的两头都可以这么写。
      const low = words.replace(/([一二两三四五六七八九])[二两三四五六七八九](?=[十百千]|$)/g, '$1')
      // 「一百五」省了「十」，「一千五」省了「百」；「一百零五」照写的算。
      const full = low.replace(/([百千])[一二两三四五六七八九]$/, (end, place: string) => end + (place === '百' ? '十' : '百'))
      return numberOf(full) ?? words
    })
    .replace(/(\d)个半小时/g, '$1.5小时').replace(/半个?小时|half an hour/gi, '30分钟')
  const found = /(\d+(?:\.\d+)?)(?:\s*(?:到|至|~|-|–|—|to)\s*\d+(?:\.\d+)?)?\s*(?:多|几)?\s*(个?小时|hours?|hrs?|h\b|分钟|min|个?晚上?|nights?|evenings?|天|days?)/i.exec(text)
  if (!found) return undefined
  const unit = found[2]!
  const each = /分钟|min/i.test(unit) ? 1 : /晚|night|evening/i.test(unit) ? 240 : /天|day/i.test(unit) ? 360 : 60
  return Math.min(40 * 60, Math.max(20, Math.round(Number(found[1]) * each)))
}
/** 速通的人一共有多少分钟。没说、看不懂，就没有：全都照先后排着，来不及就停。 */
export function sprintMinutes(course: Told): number | undefined {
  if (!isSprint(course)) return undefined
  const asked = SPRINT_HOURS[course.locale]
  const said = answerTo(course, asked)
  return said == null ? undefined : MINUTES[asked.options.indexOf(said)] ?? minutesSaid(said)
}
/** 其中多少用来带着过。留两成给他自己试几道、歇一歇。 */
export const walkTime = (minutes: number): number => Math.round(minutes * 0.8)
