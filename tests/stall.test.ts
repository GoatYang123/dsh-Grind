/** 模型写到一半没动静：早点报超时，让宿主重连；只管正上着的课，连着断两次就不再催。 */
import type { Context } from '@deepseek-ai/cordis'
import type { GenerateOptions, StreamChunk } from '@deepseek-ai/dsh-llm'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { BETWEEN_MS, FIRST_MS, watchStalls } from '../src/host/stall.js'

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers() })
type Handler = (options: GenerateOptions, next: () => AsyncIterable<StreamChunk>) => AsyncIterable<StreamChunk>
const delta = { type: 'reasoning-delta', index: 0, text: '想' } as StreamChunk
const done = { type: 'finish', reason: { kind: 'stop' } } as unknown as StreamChunk
/** 隔这么多毫秒来一块；`never` 是再也不来了。 */
async function* model(...parts: (StreamChunk | number | 'never')[]): AsyncIterable<StreamChunk> {
  for (const part of parts) {
    if (part === 'never') await new Promise(() => {})
    else if (typeof part === 'number') await new Promise((next) => { setTimeout(next, part) })
    else yield part
  }
}
function setup(): (parts: Parameters<typeof model>, more?: Record<string, unknown>) => { got: StreamChunk[]; over: () => boolean } {
  let handler!: Handler
  watchStalls({ on: (_: string, run: Handler) => { handler = run; return () => {} } } as unknown as Context, (id) => id === 'lesson')
  return (parts, more = {}) => {
    const got: StreamChunk[] = []
    let over = false
    void (async () => { for await (const chunk of handler({ provider: 'deepseek-official', model: 'm', messages: [], sessionId: 'lesson', ...more } as never, () => model(...parts))) got.push(chunk); over = true })()
    return { got, over: () => over }
  }
}
const failed = (got: StreamChunk[]): unknown => { const last = got.at(-1); return last?.type === 'finish' && last.reason.kind === 'error' ? last.reason.failure.code : undefined }

it('写到一半一分钟没动静，报超时；一直在写的，写多久都不管', async () => {
  const ask = setup()
  const stuck = ask([delta, 'never'])
  await vi.advanceTimersByTimeAsync(BETWEEN_MS - 100)
  expect(stuck.over()).toBe(false)
  await vi.advanceTimersByTimeAsync(200)
  expect([stuck.over(), failed(stuck.got)]).toEqual([true, 'TIMEOUT'])
  const slow = ask([...Array.from({ length: 8 }, () => [delta, 50_000] as const).flat(), done])
  await vi.advanceTimersByTimeAsync(500_000)
  expect([slow.over(), failed(slow.got), slow.got.length]).toEqual([true, undefined, 9])
})

it('还没开始写的多等一会儿；连着断两次就按宿主原来的等，写成一次又重新算', async () => {
  const ask = setup()
  for (let i = 0; i < 2; i++) {
    const one = ask(['never'])
    await vi.advanceTimersByTimeAsync(BETWEEN_MS + 1000)
    expect(one.over()).toBe(false)
    await vi.advanceTimersByTimeAsync(FIRST_MS - BETWEEN_MS)
    expect(failed(one.got)).toBe('TIMEOUT')
  }
  const third = ask([delta, 250_000, done])
  await vi.advanceTimersByTimeAsync(251_000)
  expect([third.over(), failed(third.got)]).toEqual([true, undefined])
  const again = ask([delta, 'never'])
  await vi.advanceTimersByTimeAsync(BETWEEN_MS + 1000)
  expect(failed(again.got)).toBe('TIMEOUT')
})

it('别的对话、别家的模型、起标题这些，一概不碰', async () => {
  const ask = setup()
  const others = [{ sessionId: 'chat' }, { sessionId: undefined }, { provider: 'openai' }, { purpose: 'session-title' }].map((more) => ask([delta, 'never'], more))
  await vi.advanceTimersByTimeAsync(FIRST_MS * 2)
  expect(others.map(({ over }) => over())).toEqual([false, false, false, false])
})
