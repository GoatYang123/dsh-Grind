/** 板上现在有哪些东西、各是什么样。后来动过它的，记的是最新的样子。 */
import { rewired } from '../circuit/lesson.js'
import { adjusted, isLive } from './live.js'
import { tuned } from './physics/registry.js'
import { grown } from './scene.js'
import { opened } from './solid.js'
import type { Action, Segment } from './types.js'

export type Element = Extract<Action, { id: string }>

/** 上板的记下来；活模型被动过、主图又长了以后，记的是最新的样子。 */
export function noteElement(known: Map<string, Element>, action: Action | undefined): void {
  if (!action) return
  if (action.type === 'scene') { known.set(action.id, { ...action, parts: action.parts.flatMap(opened) }); return }
  if ('id' in action) { known.set(action.id, action); return }
  if (action.type === 'rewire') {
    const diagram = known.get(action.target)
    if (diagram?.type === 'schematic') known.set(diagram.id, rewired(diagram, action))
    return
  }
  const experiment = action.type === 'tune' ? known.get(action.target) : undefined
  if (action.type === 'tune' && experiment?.type === 'physics') known.set(experiment.id, tuned(experiment, action))
  const target = action.type === 'adjust' ? known.get(action.target) : undefined
  if (action.type === 'adjust' && isLive(target)) known.set(target.id, adjusted(target, action))
  const scene = action.type === 'grow' ? known.get(action.target) : undefined
  if (action.type === 'grow' && scene?.type === 'scene') known.set(scene.id, { ...scene, parts: grown(scene.parts, action) })
}

/** 课上现在是什么样。插话的回答里对课上的图做的改动，只留在那份回答里，不算进来，和白板上一样。 */
export function elementsOf(segments: readonly (Pick<Segment, 'steps' | 'dropped'> & Partial<Pick<Segment, 'kind'>>)[]): Map<string, Element> {
  const out = new Map<string, Element>()
  for (const { kind, steps } of segments.filter(({ dropped }) => !dropped)) {
    const lesson = kind === 'answer' ? new Set(out.keys()) : undefined
    for (const { do: action } of steps) if (!(action && 'target' in action && lesson?.has(action.target))) noteElement(out, action)
  }
  return out
}

export const actionsOf = (segments: readonly Pick<Segment, 'steps' | 'dropped'>[]): Action[] =>
  segments.flatMap(({ steps, dropped }) => (dropped ? [] : steps.flatMap(({ do: action }) => action ?? [])))
