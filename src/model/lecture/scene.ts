/**
 * 主图：一节课从头用到尾的一张画布。后面每一步都在它上面加、挪、改，不另起一张。纯函数。
 *
 * - 画布宽 100、高 70，左上角是 0,0。东西多得放不下时，画面自动往后退，不用导师操心。
 * - 小零件（`block`）身上长着几只手，手张得一样开。写「拉住谁的第几只手」就行，位置由程序算：
 *   几块能拼成一圈，是算出来的，不是画成那样的。
 * - 新词（`word`）只能贴在图上已经有的一样东西旁边，还要带一句大白话。
 */
import { textWidth } from './layout.js'
import { opened, solidNeeds } from './solid.js'
import type { Solid } from './solid.js'
import { THINGS } from './things.js'
import type { Thing } from './things.js'

export const FRAME = { w: 100, h: 70 } as const
/** 一只手多长，和小零件的半径。 */
export const REACH = 8
export const BLOCK_R = 3.7
export const MOST_PARTS = 24
const MOST_BLOCKS = 150
const NEAR = 0.6

/** `ghost`：虚线框，用来画空着等填的位置，和没拿到的东西。`gone`：拿掉。 */
export const LOOKS = ['plain', 'bright', 'faint', 'ghost', 'gone'] as const
export type Look = (typeof LOOKS)[number]
/** 学习者自己的（橙）、错的（红）、对的（绿）。不写就是普通的蓝。 */
export const TONES = ['mine', 'wrong', 'right'] as const
export type Tone = (typeof TONES)[number]
export const SIDES = ['above', 'below', 'left', 'right'] as const
export type Side = (typeof SIDES)[number]

export interface ScenePart {
  id: string
  is: 'thing' | 'box' | 'block' | 'shape' | 'solid' | 'line' | 'dot' | 'text' | 'word'
  /** 正中间在哪。`line` 是从哪里开始。 */
  x?: number | undefined
  y?: number | undefined
  /** 牌子、说明和线上写的字；小画下面的名字。 */
  text?: string | undefined
  /** 牌子上小一号的第二行。新词的大白话也写在这。 */
  note?: string | undefined
  look?: Look | undefined
  tone?: Tone | undefined
  thing?: Thing | undefined
  /** 小零件有几只手（1 到 6），第一只手朝哪（度，0 是右边，顺时针）。 */
  hands?: number | undefined
  turn?: number | undefined
  /** 拉住哪一块的第几只手，从 1 数起。被拉住的那块，自己的第 1 只手就用来拉它。 */
  on?: string | undefined
  hand?: number | undefined
  /** 正多边形：半径和几条边，不写边数就是圆。连位置和半径都不写，就是正好包住所有小零件的那一圈，由程序算。 */
  r?: number | undefined
  sides?: number | undefined
  /** 线：从哪样东西到哪样东西，或者从 x,y 到 x2,y2。 */
  from?: string | undefined
  to?: string | undefined
  x2?: number | undefined
  y2?: number | undefined
  arrow?: boolean | undefined
  thick?: boolean | undefined
  /** 绕着 `about`（不写就绕画布正中间）转一圈，画出一样的几份。 */
  around?: number | undefined
  about?: string | undefined
  /** 说明和新词贴着哪样东西、贴在哪一边。不写哪一边就由程序挑空着的。 */
  by?: string | undefined
  side?: Side | undefined
  /** 立体图形：哪一种，长、宽（往后）、高各多少份，顶点叫什么、标不标。`r` 是整个图的一半大。怎么拆成棱和顶点见 `solid.ts`。 */
  solid?: Solid | undefined
  size?: number[] | undefined
  names?: string[] | undefined
  letters?: boolean | undefined
  /** 点落在 `from` 到 `to` 的几成处，不写就是中点。 */
  at?: number | undefined
  /** 从哪个立体图形上拆出来的。导师不写，程序填。 */
  of?: string | undefined
}
export interface SceneAction { type: 'scene'; id: string; parts: ScenePart[]; label?: string | undefined }
export interface SceneChange { id: string; x?: number | undefined; y?: number | undefined; text?: string | undefined; note?: string | undefined; look?: Look | undefined; tone?: Tone | undefined; r?: number | undefined }
/** 接着往主图上画。`spread`：每一只空着的手都拉上一块新的，来几遍。`clear`：没在 `change` 里提到的旧东西都收起来，换个远近看同一件事。 */
export interface GrowAction { type: 'grow'; target: string; add?: ScenePart[] | undefined; change?: SceneChange[] | undefined; spread?: number | undefined; clear?: boolean | undefined }

export interface Vec { readonly x: number; readonly y: number }
/** `hands`：每只手朝哪，按度数。 */
export interface Placed extends Vec { readonly hands: readonly number[] }
export interface Rect { readonly x: number; readonly y: number; readonly w: number; readonly h: number }

const rad = (deg: number): number => (deg * Math.PI) / 180
export const reach = ({ x, y }: Vec, deg: number, far: number): Vec => ({ x: x + Math.cos(rad(deg)) * far, y: y + Math.sin(rad(deg)) * far })
const fan = (first: number, count: number): number[] => Array.from({ length: count }, (_, i) => first + (360 / count) * i)
const close = (a: Vec, b: Vec): boolean => Math.hypot(a.x - b.x, a.y - b.y) < NEAR

export type Places = ReadonlyMap<string, Placed>
/** 一个点在哪，字母写在它的哪一边（`hands` 里那个方向）。落在一条棱上的，字母写在棱的外侧。 */
function dotAt({ from, to, at = 0.5, turn, x = FRAME.w / 2, y = FRAME.h / 2 }: ScenePart, parts: readonly ScenePart[], known: Places): Placed {
  const [a, b] = [from, to].map((id) => (id === undefined ? undefined : known.get(id)))
  if (!a || !b) return { x, y, hands: [turn ?? -45] }
  const spot = { x: a.x + (b.x - a.x) * at, y: a.y + (b.y - a.y) * at }
  const body = parts.find(({ id }) => id === from)?.of
  const middle = (body === undefined ? undefined : known.get(body)) ?? { x: spot.x, y: spot.y + 1 }
  const along = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
  const far = (way: number): number => { const { x: px, y: py } = reach(spot, way, 1); return Math.hypot(px - middle.x, py - middle.y) }
  return { ...spot, hands: [turn ?? (far(along + 90) > far(along - 90) ? along + 90 : along - 90)] }
}
/** 每样东西摆在哪。拉着手的小零件，跟着它拉住的那块走。 */
export function placesOf(parts: readonly ScenePart[]): Places {
  const out = new Map<string, Placed>()
  for (const part of parts) {
    if (part.is === 'line' || part.by !== undefined) continue
    if (part.is === 'dot') { out.set(part.id, dotAt(part, parts, out)); continue }
    const count = part.is === 'block' ? part.hands ?? 3 : 0
    const host = part.on === undefined ? undefined : out.get(part.on)
    if (host) {
      const way = host.hands[(part.hand ?? 1) - 1] ?? 0
      out.set(part.id, { ...reach(host, way, REACH * 2), hands: fan(way + 180, count) })
    } else out.set(part.id, { x: part.x ?? FRAME.w / 2, y: part.y ?? FRAME.h / 2, hands: count ? fan(part.turn ?? -90, count) : [] })
  }
  return out
}

/** 还空着的手：伸出去的那一头没有别的零件。 */
export function freeHands(parts: readonly ScenePart[], places: Places = placesOf(parts)): { readonly id: string; readonly hand: number; readonly way: number; readonly at: Vec }[] {
  const blocks = parts.filter(({ is }) => is === 'block').map(({ id }) => ({ id, at: places.get(id)! }))
  return blocks.flatMap(({ id, at }) => at.hands.flatMap((way, i) => {
    const end = reach(at, way, REACH * 2)
    return blocks.some((other) => close(other.at, end)) ? [] : [{ id, hand: i + 1, way, at: end }]
  }))
}

function spread(parts: ScenePart[], rounds: number): ScenePart[] {
  const out = [...parts]
  for (let round = 0; round < rounds; round += 1) {
    const taken: Vec[] = []
    for (const { id, hand, at } of freeHands(out)) {
      if (taken.some((one) => close(one, at)) || out.length >= MOST_BLOCKS) continue
      taken.push(at)
      out.push({ id: `~${out.length}`, is: 'block', on: id, hand, hands: out.find((part) => part.id === id)?.hands })
    }
  }
  return out
}

/** 正好包住所有小零件的正多边形：转到哪个方向最贴身，就用哪个方向。 */
function wrapped(shape: ScenePart, parts: readonly ScenePart[]): ScenePart {
  const places = placesOf(parts)
  const dots = parts.flatMap(({ id, is }) => (is === 'block' ? places.get(id) ?? [] : []))
  const mean = (of: (dot: Vec) => number): number => dots.reduce((sum, dot) => sum + of(dot), 0) / dots.length
  const [x, y, sides] = [mean((dot) => dot.x), mean((dot) => dot.y), shape.sides]
  const flat = (way: number): number => Math.max(...dots.map((dot) => (dot.x - x) * Math.cos(rad(way)) + (dot.y - y) * Math.sin(rad(way)))) + BLOCK_R + 2
  if (sides === undefined) return { ...shape, x, y, r: Math.max(...dots.map((dot) => Math.hypot(dot.x - x, dot.y - y))) + BLOCK_R + 2 }
  const size = (turn: number): number => Math.max(...fan(turn - 90 + 180 / sides, sides).map(flat)) / Math.cos(Math.PI / sides)
  const turn = Array.from({ length: Math.ceil(360 / sides / 5) }, (_, i) => i * 5).reduce((a, b) => (size(b) < size(a) - 0.01 ? b : a))
  return { ...shape, x, y, r: size(turn), turn }
}
const wraps = ({ is, x, y, r }: ScenePart): boolean => is === 'shape' && x === undefined && y === undefined && r === undefined

/** 画过这一步以后，图上有哪些东西。拿掉的不留。 */
export function grown(parts: readonly ScenePart[], { add = [], change = [], spread: rounds = 0, clear = false }: Pick<GrowAction, 'add' | 'change' | 'spread' | 'clear'>): ScenePart[] {
  // 对整个立体做的，它的棱和顶点跟着变；看不见的棱还是虚线
  const passed = (part: ScenePart): Partial<ScenePart> | undefined => {
    const whole = part.of === undefined ? undefined : change.findLast(({ id }) => id === part.of)
    const body = whole && parts.find(({ id }) => id === part.of)
    if (!whole || !body) return undefined
    const shift = (own: number | undefined, to: number | undefined, was: number | undefined): number | undefined => (own === undefined || to === undefined ? undefined : own + to - (was ?? 0))
    return { tone: whole.tone, look: part.look === 'ghost' && whole.look !== 'gone' ? undefined : whole.look, x: shift(part.x, whole.x, body.x), y: shift(part.y, whole.y, body.y) }
  }
  const changed = parts.map((part) => {
    const next = change.findLast(({ id }) => id === part.id) ?? passed(part) ?? (clear ? { look: 'gone' as const } : undefined)
    return next ? { ...part, ...Object.fromEntries(Object.entries(next).filter(([, value]) => value !== undefined)) } : part
  })
  const gone = new Set(changed.filter(({ look }) => look === 'gone').map(({ id }) => id))
  // 拿掉一块以后，拉着它的那些留在原地
  const places = gone.size > 0 ? placesOf(changed) : undefined
  const kept = changed.filter(({ id, from, to, by }) => !gone.has(id) && ![from, to, by].some((ref) => ref !== undefined && gone.has(ref)))
    .map((part) => { const at = part.on !== undefined && gone.has(part.on) ? places?.get(part.id) : undefined; return at ? { ...part, on: undefined, hand: undefined, x: at.x, y: at.y, turn: at.hands[0] } : part })
  const all = spread([...kept, ...add.flatMap(opened)], rounds)
  return all.some(({ is }) => is === 'block') ? all.map((part) => (wraps(part) ? wrapped(part, all) : part)) : all
}

/* ------------------------------------------------------------ 字要占多大地方 */

/** 按最窄时的宽度算：一格画布 4.1 像素。图画得更宽，字只会更不挤。 */
const PX = 4.1
export const FONT = { text: 15, note: 12.5 } as const
const WORDS_WIDE = 150
/** 说明太长就折行。 */
export function foldText(text: string, size: number, most = WORDS_WIDE): string[] {
  const out: string[] = []
  for (const raw of text.split('\n')) {
    let line = ''
    for (const ch of Array.from(raw)) {
      if (line && textWidth(line + ch, size) > most && !/[，。、；：！？）」%]/.test(ch)) { out.push(line); line = '' }
      line += ch
    }
    out.push(line)
  }
  return out
}
export interface Words { readonly text: readonly string[]; readonly note: readonly string[]; readonly w: number; readonly h: number }
/** 写着的字折成几行、占多少像素（不含牌子的边）。 */
export function wordsOf({ is, text = '', note = '' }: Pick<ScenePart, 'is' | 'text' | 'note'>): Words {
  const lines = text ? foldText(text, FONT.text, is === 'text' ? 230 : WORDS_WIDE) : []
  const notes = note ? foldText(note, FONT.note, is === 'word' ? 168 : WORDS_WIDE) : []
  return {
    text: lines, note: notes, h: lines.length * 20 + notes.length * 17,
    w: Math.max(0, ...lines.map((line) => textWidth(line, FONT.text)), ...notes.map((line) => textWidth(line, FONT.note))),
  }
}
export const THING_SCALE = 1.35
export const THING_PX = { w: 103, h: 70 } as const
/** 每样东西占多少像素。 */
export function sizeOf(part: ScenePart): { readonly w: number; readonly h: number } {
  const { w, h } = wordsOf(part)
  if (part.is === 'thing') return { w: Math.max(THING_PX.w, w), h: THING_PX.h + (h ? h + 4 : 0) }
  if (part.is === 'box') return { w: Math.max(46, w + 28), h: Math.max(38, h + 18) }
  if (part.is === 'block') return { w: BLOCK_R * 2 * PX, h: BLOCK_R * 2 * PX }
  if (part.is === 'dot') return { w: 24, h: 24 }
  if (part.is === 'shape' || part.is === 'solid') return { w: (part.r ?? 10) * 2 * PX, h: (part.r ?? 10) * 2 * PX }
  return { w: w + (part.is === 'word' ? 20 : 4), h: h + (part.is === 'word' ? 12 : 2) }
}
/** `px`：画布的一格是几个像素。 */
export function rectOf(part: ScenePart, at: Vec, px = PX): Rect {
  const { w, h } = sizeOf(part)
  // 小零件和图形跟着画布缩放，字不跟
  const by = part.is === 'block' || part.is === 'shape' || part.is === 'solid' ? PX : px
  return { x: at.x - w / by / 2, y: at.y - h / by / 2, w: w / by, h: h / by }
}
const cross = (a: Rect, b: Rect): number => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y))
const outside = ({ x, y, w, h }: Rect): number => Math.max(0, -x) * h + Math.max(0, -y) * w + Math.max(0, x + w - FRAME.w) * h + Math.max(0, y + h - FRAME.h) * w

/** 贴着别的东西的说明和新词摆在哪。照先后一样一样挑，先摆好的不会因为后来多了东西又挪地方。 */
export function tagsOf(parts: readonly ScenePart[], places: Places = placesOf(parts), px = PX): ReadonlyMap<string, Vec> {
  const out = new Map<string, Vec>()
  const taken: Rect[] = []
  for (const part of parts) {
    const host = part.by === undefined ? undefined : parts.find(({ id }) => id === part.by)
    const at = host && places.get(host.id)
    if (!host || !at) { const own = places.get(part.id); if (own && part.is !== 'shape' && part.is !== 'solid') taken.push(rectOf(part, own, px)); continue }
    const [box, own] = [rectOf(host, at, px), rectOf(part, { x: 0, y: 0 }, px)]
    const gap = part.is === 'word' ? 3.2 : 1.6
    const spots: Record<Side, Vec> = {
      above: { x: at.x, y: box.y - gap - own.h / 2 }, below: { x: at.x, y: box.y + box.h + gap + own.h / 2 },
      left: { x: box.x - gap - own.w / 2, y: at.y }, right: { x: box.x + box.w + gap + own.w / 2, y: at.y },
    }
    const cost = (spot: Vec): number => { const rect = rectOf(part, spot, px); return taken.reduce((sum, one) => sum + cross(one, rect), 0) + outside(rect) * 2 }
    const best = part.side ?? SIDES.reduce((a, b) => (cost(spots[b]) < cost(spots[a]) - 0.01 ? b : a))
    out.set(part.id, spots[best])
    taken.push(rectOf(part, spots[best], px))
  }
  return out
}

/** 一条线的两头。连着东西的，停在它的边上。 */
export function endsOf(part: ScenePart, parts: readonly ScenePart[], places: Places, px = PX): readonly [Vec, Vec] | undefined {
  const pick = (id: string | undefined, x: number | undefined, y: number | undefined): { at: Vec; rect?: Rect } | undefined => {
    if (id === undefined) return x === undefined || y === undefined ? undefined : { at: { x, y } }
    const [host, at] = [parts.find((one) => one.id === id), places.get(id)]
    // 连着一个点的，一直画到那个点上
    return host && at && (host.is === 'dot' ? { at } : { at, rect: rectOf(host, at, px) })
  }
  const [a, b] = [pick(part.from, part.x, part.y), pick(part.to, part.x2, part.y2)]
  if (!a || !b) return undefined
  const edge = ({ at, rect }: { at: Vec; rect?: Rect }, to: Vec): Vec => {
    if (!rect) return at
    const [dx, dy] = [to.x - at.x, to.y - at.y]
    const far = Math.hypot(dx, dy) || 1
    const out = Math.min(rect.w / 2 / (Math.abs(dx) || 1e-6), rect.h / 2 / (Math.abs(dy) || 1e-6), 1)
    return { x: at.x + dx * out + (dx / far) * 1.4, y: at.y + dy * out + (dy / far) * 1.4 }
  }
  return [edge(a, b.at), edge(b, a.at)]
}
/** 线上的字写在哪：平时在正中间；那里有别的东西挡着就沿着线挪一挪，线太短、写上去会把线整条盖住，就写到旁边。 */
export function labelAt([a, b]: readonly [Vec, Vec], text: string, parts: readonly ScenePart[], places: Places, px = PX): Vec {
  const own = rectOf({ id: '', is: 'text', text }, { x: 0, y: 0 }, px)
  const long = Math.hypot(b.x - a.x, b.y - a.y) || 1
  const [ux, uy] = [(b.x - a.x) / long, (b.y - a.y) / long]
  const covers = Math.abs(ux) * own.w + Math.abs(uy) * own.h > long * 0.8
  const taken = parts.flatMap((part) => { const at = places.get(part.id); return at && (part.is === 'box' || part.is === 'thing' || part.is === 'text' || part.is === 'word' || part.is === 'dot') ? [rectOf(part, at, px)] : [] })
  const away = (Math.abs(uy) * own.w + Math.abs(ux) * own.h) / 2 + 0.8
  const spots = [0.5, 0.4, 0.6, 0.3, 0.7].flatMap((t) => [0, -away, away].map((off, i) => ({ x: a.x + (b.x - a.x) * t + uy * off, y: a.y + (b.y - a.y) * t - ux * off, extra: Math.abs(t - 0.5) * 8 + (i === 0 ? (covers ? 40 : 0) : 6) })))
  const cost = ({ x, y, extra }: Vec & { extra: number }): number => { const rect = { x: x - own.w / 2, y: y - own.h / 2, w: own.w, h: own.h }; return extra + taken.reduce((sum, one) => sum + cross(one, rect), 0) * 4 + outside(rect) * 4 }
  const best = spots.reduce((one, two) => (cost(two) < cost(one) - 0.01 ? two : one))
  return { x: best.x, y: best.y }
}
export const turned = ({ x, y }: Vec, about: Vec, deg: number): Vec => { const [c, s] = [Math.cos(rad(deg)), Math.sin(rad(deg))]; return { x: about.x + (x - about.x) * c - (y - about.y) * s, y: about.y + (x - about.x) * s + (y - about.y) * c } }
export const centreOf = (part: ScenePart, places: Places): Vec => (part.about === undefined ? undefined : places.get(part.about)) ?? { x: FRAME.w / 2, y: FRAME.h / 2 }
export const corners = ({ r = 10, sides = 0, turn = 0 }: ScenePart, at: Vec): Vec[] => fan(turn - 90, sides).map((way) => reach(at, way, r))

/** 整张图占多大。平时就是整块画布；零件多得伸出去了，才跟着变大。 */
export function boundsOf(parts: readonly ScenePart[], places: Places = placesOf(parts)): Rect {
  let [x0, y0, x1, y1] = [0, 0, FRAME.w, FRAME.h] as [number, number, number, number]
  for (const { id, is, r = 10 } of parts) {
    const at = places.get(id)
    if (!at || (is !== 'block' && is !== 'shape')) continue
    const far = is === 'shape' ? r + 3 : BLOCK_R + REACH
    ;[x0, y0, x1, y1] = [Math.min(x0, at.x - far), Math.min(y0, at.y - far), Math.max(x1, at.x + far), Math.max(y1, at.y + far)]
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }
}

/* ------------------------------------------------------------ 检查 */

const NEEDS: Readonly<Record<ScenePart['is'], (part: ScenePart) => string | null>> = {
  thing: ({ thing, x, y }) => (thing === undefined ? `a thing needs "thing", one of: ${THINGS.join(', ')}` : x === undefined || y === undefined ? 'needs x and y' : null),
  box: ({ text, x, y }) => (!text ? 'a box needs text; write "?" for a blank to fill in later' : x === undefined || y === undefined ? 'needs x and y' : null),
  block: ({ on, x, y }) => (on === undefined && (x === undefined || y === undefined) ? 'the first block needs x and y; later ones hold "on" a hand of another block' : null),
  shape: ({ x, y, r, sides }) => ([x, y, r].some((one) => one === undefined) && [x, y, r].some((one) => one !== undefined) ? 'a shape needs x, y and r, or none of them to wrap all the blocks' : sides !== undefined && sides < 3 ? 'sides must be at least 3; leave it out for a circle' : null),
  line: ({ from, to, x, y, x2, y2 }) => ((from === undefined && (x === undefined || y === undefined)) || (to === undefined && (x2 === undefined || y2 === undefined)) ? 'a line needs from and to (ids), or x, y, x2 and y2' : null),
  solid: solidNeeds,
  dot: ({ text, x, y, from, to }) => (!text ? 'a dot needs text, the letter it goes by' : (x === undefined || y === undefined) && (from === undefined || to === undefined) ? 'a dot needs x and y, or from and to (ids of two points) with "at" between 0 and 1' : null),
  text: ({ text, by, x, y }) => (!text ? 'text has nothing to write' : by === undefined && (x === undefined || y === undefined) ? 'needs "by" (the id it belongs to) or x and y' : null),
  word: ({ text, note, by }) => (by === undefined ? 'a new word must sit "by" the thing it names; show that thing first' : !text || !note ? 'a new word needs text (the word) and note (one plain sentence for it)' : null),
}

/** 这几样东西能不能加到图上。没问题就是空的。 */
export function checkGrow(before: readonly ScenePart[], action: Pick<GrowAction, 'add' | 'change' | 'spread' | 'clear'>): string[] {
  const issues: string[] = []
  const { add = [], change = [] } = action
  const ids = new Set(before.map(({ id }) => id))
  for (const { id } of change) if (!ids.has(id)) issues.push(`"${id}" is not in this scene; it has: ${[...ids].filter((one) => !one.startsWith('~')).join(', ') || 'nothing yet'}`)
  if (issues.length > 0) return issues
  let now = grown(before, { change, clear: action.clear })
  for (const part of add) {
    const known = new Set(now.map(({ id }) => id))
    const refs = [part.on, part.from, part.to, part.by, part.about].filter((ref) => ref !== undefined)
    const need = NEEDS[part.is](part)
    if (ids.has(part.id)) issues.push(`part id "${part.id}" is already used`)
    else if (wraps(part) && !now.some(({ is }) => is === 'block')) issues.push(`part "${part.id}": there are no blocks to wrap; give x, y and r`)
    else if (need !== null) issues.push(`part "${part.id}": ${need}`)
    else if (refs.some((ref) => !known.has(ref))) issues.push(`part "${part.id}" refers to "${refs.find((ref) => !known.has(ref))}", which is not in the scene yet`)
    else if (part.on !== undefined && !freeHands(now).some(({ id, hand }) => id === part.on && hand === (part.hand ?? 1))) issues.push(`part "${part.id}": hand ${part.hand ?? 1} of "${part.on}" is taken or does not exist; free hands: ${freeHands(now).map(({ id, hand }) => `${id}:${hand}`).join(', ') || 'none'}`)
    const made = need === null ? opened(part) : [part]
    for (const { id } of made) ids.add(id)
    now = [...now, ...made]
  }
  if (issues.length > 0) return issues
  if (action.spread && !now.some(({ is }) => is === 'block')) issues.push('spread needs at least one block with free hands')
  issues.push(...clashes(grown(before, action), new Set([...add.map(({ id }) => id), ...change.filter(({ x, y, text, note }) => [x, y, text, note].some((one) => one !== undefined)).map(({ id }) => id)])))
  return issues
}

/** 字和小画压在一起，或者伸到画布外面。只看这一步加的和动过的。 */
function clashes(parts: readonly ScenePart[], fresh: ReadonlySet<string>): string[] {
  const [places, issues] = [placesOf(parts), [] as string[]]
  const tags = tagsOf(parts, places)
  const seen = parts.flatMap((part) => {
    const at = tags.get(part.id) ?? places.get(part.id)
    return at && part.is !== 'line' && part.is !== 'shape' && part.is !== 'solid' ? [{ id: part.id, is: part.is, isNew: fresh.has(part.id) || (part.of !== undefined && fresh.has(part.of)), rect: rectOf(part, at) }] : []
  })
  for (const [i, a] of seen.entries()) {
    if (a.isNew && a.is !== 'block' && outside(a.rect) > a.rect.w * a.rect.h * 0.04) issues.push(`"${a.id}" sticks out of the picture; keep it inside 100 × 70 (it needs about ${Math.ceil(a.rect.w)} × ${Math.ceil(a.rect.h)})`)
    for (const b of seen.slice(i + 1)) {
      if ((!a.isNew && !b.isNew) || (a.is === b.is && (a.is === 'block' || a.is === 'dot'))) continue
      if (cross(a.rect, b.rect) > Math.min(a.rect.w * a.rect.h, b.rect.w * b.rect.h) * 0.12) issues.push(`"${a.id}" and "${b.id}" overlap; move one of them`)
    }
  }
  return issues.slice(0, 4)
}
