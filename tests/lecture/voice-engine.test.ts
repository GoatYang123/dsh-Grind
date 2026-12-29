/** 工作进程：同一宿主只起一个 Qwen worker；进度、结果和退出都能回到对应的请求。 */
import type { ChildProcessWithoutNullStreams } from 'node:child_process'
import { EventEmitter } from 'node:events'
import { PassThrough } from 'node:stream'
import { describe, expect, it, vi } from 'vitest'

import { VoiceWorker, VoiceWorkerError } from '../../src/host/lecture/voice-engine.js'
import type { WorkerProgress } from '../../src/host/lecture/voice-engine.js'

class FakeChild extends EventEmitter {
  readonly stdin = new PassThrough()
  readonly stdout = new PassThrough()
  readonly stderr = new PassThrough()
  #buffer = ''
  killed = false
  hangSpeak = false
  readonly requests: Record<string, unknown>[] = []

  constructor() {
    super()
    this.stdin.on('data', (chunk: Buffer) => {
      this.#buffer += chunk.toString('utf8')
      let at: number
      while ((at = this.#buffer.indexOf('\n')) >= 0) {
        const line = this.#buffer.slice(0, at)
        this.#buffer = this.#buffer.slice(at + 1)
        if (line.trim()) this.#handle(JSON.parse(line) as Record<string, unknown>)
      }
    })
  }

  #handle(request: Record<string, unknown>): void {
    this.requests.push(request)
    const id = String(request.id)
    if (request.method === 'shutdown') {
      this.reply({ kind: 'result', id, shuttingDown: true })
      queueMicrotask(() => this.emit('exit', 0, null))
      return
    }
    if (request.method === 'probe') {
      this.reply({ kind: 'result', id, engine: { cudaAvailable: true, qwenTts: true, modelPresent: true, device: 'Fake RTX' } })
      return
    }
    if (request.method === 'speak') {
      if (this.hangSpeak) return
      this.reply({ kind: 'progress', id, stage: 'speak', percent: 50, message: '合成中' })
      this.reply({ kind: 'result', id, result: { audioBase64: 'AA==', audioSeconds: 0.1 } })
      return
    }
    this.reply({ kind: 'error', id, code: 'train_failed', message: 'nope' })
  }

  reply(message: Record<string, unknown>): void {
    this.stdout.write(JSON.stringify(message) + '\n')
  }

  kill(): boolean {
    this.killed = true
    queueMicrotask(() => this.emit('exit', 1, 'SIGTERM'))
    return true
  }
}

function spawned() {
  const children: FakeChild[] = []
  const spawn = vi.fn(() => {
    const child = new FakeChild()
    children.push(child)
    queueMicrotask(() => child.reply({ kind: 'ready', protocol: 1, engine: { cudaAvailable: true, qwenTts: true, modelPresent: true, device: 'Fake RTX' } }))
    return child as unknown as ChildProcessWithoutNullStreams
  })
  const worker = new VoiceWorker({ python: 'python', script: 'worker.py', dataDir: 'D:/tmp/voices', spawn })
  return { worker, children, spawn }
}

describe('本机 Qwen3-TTS 工作进程', () => {
  it('探测、合成、再合成都复用同一个子进程，进度会转给调用方', async () => {
    const { worker, children, spawn } = spawned()
    expect(await worker.probe()).toMatchObject({ cudaAvailable: true, device: 'Fake RTX' })
    const progress: WorkerProgress[] = []
    expect(await worker.speak({ text: '一' }, (one) => progress.push(one))).toMatchObject({ audioBase64: 'AA==' })
    expect(await worker.speak({ text: '二' })).toMatchObject({ audioBase64: 'AA==' })
    expect(spawn).toHaveBeenCalledTimes(1)
    expect(children).toHaveLength(1)
    expect(progress).toEqual([{ stage: 'speak', percent: 50, message: '合成中' }])
    expect(children[0]!.requests.map((request) => request.method)).toEqual(['probe', 'speak', 'speak'])
    await worker.dispose()
    expect(children[0]!.requests.at(-1)).toMatchObject({ method: 'shutdown' })
    expect(worker.running).toBe(false)
  })

  it('工作进程报错时用带代号的错误返回；被关掉后会自动重新起一个新的', async () => {
    const { worker, children, spawn } = spawned()
    await worker.probe()
    await expect(worker.train({})).rejects.toMatchObject({ code: 'train_failed', message: 'nope' })
    // 未完成的请求会在进程退出时收到 engine-exited，而不是一直挂着。
    children[0]!.hangSpeak = true
    const pending = worker.speak({ text: '会中断' })
    for (let i = 0; i < 20 && children[0]!.requests.at(-1)?.method !== 'speak'; i += 1) await new Promise((resolve) => setTimeout(resolve, 1))
    expect(children[0]!.requests.at(-1)).toMatchObject({ method: 'speak' })
    // 让子进程在请求发出后退出；没回结果的请求应该收到 engine-exited。
    children[0]!.emit('exit', 7, null)
    await expect(pending).rejects.toMatchObject({ code: 'engine-exited' })
    expect(await pending.catch((error: unknown) => error)).toBeInstanceOf(VoiceWorkerError)
    expect(await worker.probe()).toMatchObject({ cudaAvailable: true })
    expect(spawn).toHaveBeenCalledTimes(2)
    await worker.dispose()
  })

  it('暂时没人调用时只挂着一个 worker；dispose 后子进程收到关闭请求', async () => {
    const { worker, children } = spawned()
    await worker.probe()
    expect(worker.running).toBe(true)
    await worker.dispose()
    expect(worker.running).toBe(false)
    expect(children[0]!.requests.some((request) => request.method === 'shutdown')).toBe(true)
  })
})
