/**
 * 本机 Qwen3-TTS 工作进程：按需启动一个常驻子进程，用逐行 JSON 对话。
 *
 * - 一个 DSH 进程只起一个 worker；模型只在第一次训练或合成时载入显存。
 * - 音频和文本只在本机进程之间走，不经过网络。
 * - worker 的输出只认 JSON 行；库自己打到 stdout 的东西被 worker 改道去了 stderr，再落到日志里。
 */
import { spawn } from 'node:child_process'
import type { ChildProcessWithoutNullStreams, SpawnOptions } from 'node:child_process'
import { appendFileSync, existsSync, mkdirSync, renameSync, statSync } from 'node:fs'
import { dirname } from 'node:path'

const LOG_LIMIT_BYTES = 5 * 1024 * 1024

/** worker 的 `probe` 原样返回这一块。字段名和 Python 端保持一致。 */
export interface EngineInfo {
  readonly python?: string | null | undefined
  readonly platform?: string | null | undefined
  readonly torch?: string | null | undefined
  readonly cuda?: string | null | undefined
  readonly cudaAvailable?: boolean | null | undefined
  readonly device?: string | null | undefined
  readonly vramMb?: number | null | undefined
  readonly vramFreeMb?: number | null | undefined
  readonly qwenTts?: boolean | null | undefined
  readonly qwenTtsVersion?: string | null | undefined
  readonly modelDir?: string | null | undefined
  readonly modelPresent?: boolean | null | undefined
  readonly modelSizeGb?: number | null | undefined
  readonly whisperPresent?: boolean | null | undefined
  readonly error?: string | null | undefined
}

export interface WorkerProgress {
  readonly stage: string
  readonly percent: number
  readonly message: string
}

export class VoiceWorkerError extends Error {
  constructor(readonly code: string, message: string) {
    super(message)
    this.name = 'VoiceWorkerError'
  }
}

interface Pending {
  readonly resolve: (value: unknown) => void
  readonly reject: (reason: Error) => void
  readonly onProgress: ((progress: WorkerProgress) => void) | undefined
  readonly timer: ReturnType<typeof setTimeout>
}

export interface VoiceWorkerOptions {
  readonly python: string
  readonly script: string
  readonly dataDir: string
  readonly modelDir?: string | undefined
  readonly whisperDir?: string | undefined
  readonly logFile?: string | undefined
  readonly idleMinutes?: number | undefined
  readonly env?: NodeJS.ProcessEnv | undefined
  /** 测试时替换成假的工作进程。 */
  readonly spawn?: ((command: string, args: readonly string[], options: SpawnOptions) => ChildProcessWithoutNullStreams) | undefined
}

export class VoiceWorker {
  #child: ChildProcessWithoutNullStreams | undefined
  #starting: Promise<EngineInfo> | undefined
  #info: EngineInfo | undefined
  #ready = false
  #buffer = ''
  #pending = new Map<string, Pending>()
  #seq = 0

  constructor(private readonly options: VoiceWorkerOptions) {}

  get running(): boolean {
    return this.#child !== undefined
  }

  get info(): EngineInfo | undefined {
    return this.#info
  }

  #log(line: string): void {
    if (!this.options.logFile) return
    try {
      mkdirSync(dirname(this.options.logFile), { recursive: true })
      const existing = existsSync(this.options.logFile) ? statSync(this.options.logFile).size : 0
      if (existing > LOG_LIMIT_BYTES) renameSync(this.options.logFile, `${this.options.logFile}.1`)
      appendFileSync(this.options.logFile, `[${new Date().toISOString()}] ${line}\n`, 'utf8')
    } catch { /* 日志写不了不影响工作进程 */ }
  }

  #failAll(error: Error): void {
    for (const [id, pending] of this.#pending) {
      clearTimeout(pending.timer)
      pending.reject(error)
      this.#pending.delete(id)
    }
  }

  /** Returns true when this line is the worker's one-time ready handshake. */
  #onLine(line: string): boolean {
    const trimmed = line.trim()
    if (!trimmed) return false
    let message: Record<string, unknown>
    try {
      const parsed = JSON.parse(trimmed) as unknown
      if (parsed === null || typeof parsed !== 'object') throw new Error('not an object')
      message = parsed as Record<string, unknown>
    } catch {
      this.#log(`[stdout] ${trimmed}`)
      return false
    }
    const kind = typeof message.kind === 'string' ? message.kind : ''
    const id = typeof message.id === 'string' ? message.id : ''
    if (kind === 'ready') {
      this.#info = (message.engine as EngineInfo | undefined) ?? {}
      return true
    }
    if (kind === 'progress') {
      this.#pending.get(id)?.onProgress?.({
        stage: typeof message.stage === 'string' ? message.stage : 'load',
        percent: typeof message.percent === 'number' ? message.percent : 0,
        message: typeof message.message === 'string' ? message.message : '',
      })
      return false
    }
    const pending = this.#pending.get(id)
    if (!pending) {
      this.#log(`[late message] ${trimmed.slice(0, 300)}`)
      return false
    }
    this.#pending.delete(id)
    clearTimeout(pending.timer)
    if (kind === 'result') {
      if (message.engine && typeof message.engine === 'object') this.#info = message.engine as EngineInfo
      pending.resolve(message)
    } else if (kind === 'error') {
      pending.reject(new VoiceWorkerError(typeof message.code === 'string' ? message.code : 'worker_failed', typeof message.message === 'string' ? message.message : 'worker error'))
    } else {
      pending.reject(new VoiceWorkerError('worker_failed', 'unexpected message from the voice worker'))
    }
    return false
  }

  async #start(timeoutMs = 90_000): Promise<EngineInfo> {
    if (this.#child && this.#ready) return this.#info ?? {}
    if (this.#starting) return this.#starting
    const args = [
      this.options.script,
      '--data-dir', this.options.dataDir,
      ...(this.options.modelDir ? ['--model-dir', this.options.modelDir] : []),
      ...(this.options.whisperDir ? ['--whisper-dir', this.options.whisperDir] : []),
      ...(this.options.idleMinutes !== undefined ? ['--idle-minutes', String(this.options.idleMinutes)] : []),
    ]
    const spawnImpl = this.options.spawn ?? ((command, spawnArgs, spawnOptions) => spawn(command, spawnArgs, spawnOptions) as ChildProcessWithoutNullStreams)
    const env: NodeJS.ProcessEnv = {
      ...(this.options.env ?? process.env),
      HF_HUB_OFFLINE: '1',
      TRANSFORMERS_OFFLINE: '1',
      PYTHONIOENCODING: 'utf-8',
      PYTHONUTF8: '1',
    }
    this.#log(`starting worker: ${this.options.python} ${args.join(' ')}`)
    const starting = new Promise<EngineInfo>((resolveStart, rejectStart) => {
      let settled = false
      let child: ChildProcessWithoutNullStreams
      try {
        child = spawnImpl(this.options.python, args, {
          cwd: this.options.dataDir,
          env,
          windowsHide: true,
          stdio: ['pipe', 'pipe', 'pipe'],
        })
      } catch (error) {
        rejectStart(new VoiceWorkerError('spawn-failed', error instanceof Error ? error.message : String(error)))
        return
      }
      this.#child = child
      this.#ready = false
      this.#info = undefined
      this.#buffer = ''
      const timer = setTimeout(() => {
        if (settled) return
        settled = true
        this.#log('worker did not become ready in time')
        child.kill()
        rejectStart(new VoiceWorkerError('timeout', 'The local Qwen3-TTS worker took too long to start.'))
      }, timeoutMs)
      const finishStart = (): void => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        resolveStart(this.#info ?? {})
      }
      child.stdout.setEncoding('utf8')
      child.stdout.on('data', (chunk: string) => {
        this.#buffer += chunk
        let at: number
        while ((at = this.#buffer.indexOf('\n')) >= 0) {
          const line = this.#buffer.slice(0, at)
          this.#buffer = this.#buffer.slice(at + 1)
          const ready = this.#onLine(line)
          if (ready) {
            if (this.#child === child) this.#ready = true
            if (!settled) finishStart()
          }
        }
      })
      child.stderr.setEncoding('utf8')
      child.stderr.on('data', (chunk: string) => {
        for (const line of chunk.split(/\r?\n/)) if (line.trim()) this.#log(`[stderr] ${line}`)
      })
      child.on('error', (error) => {
        this.#log(`worker process error: ${error.message}`)
        if (this.#child === child) {
          this.#child = undefined
          this.#ready = false
          this.#info = undefined
        }
        if (!settled) {
          settled = true
          clearTimeout(timer)
          rejectStart(new VoiceWorkerError('spawn-failed', error.message))
        }
      })
      child.on('exit', (code, signal) => {
        this.#log(`worker exited code=${String(code)} signal=${String(signal)}`)
        if (this.#child === child) {
          this.#child = undefined
          this.#ready = false
          this.#info = undefined
        }
        const reason = new VoiceWorkerError('engine-exited', `The local Qwen3-TTS worker stopped (code ${String(code)}${signal ? `, ${signal}` : ''}).`)
        if (!settled) {
          settled = true
          clearTimeout(timer)
          rejectStart(reason)
        }
        this.#failAll(reason)
      })
    })
    this.#starting = starting
    try {
      return await starting
    } finally {
      if (this.#starting === starting) this.#starting = undefined
    }
  }

  #write(payload: unknown): void {
    const child = this.#child
    if (!child || !child.stdin.writable) throw new VoiceWorkerError('engine-exited', 'The local Qwen3-TTS worker is not running.')
    child.stdin.write(`${JSON.stringify(payload)}\n`)
  }

  async #call<T>(method: string, params: Record<string, unknown>, timeoutMs: number, onProgress?: (progress: WorkerProgress) => void): Promise<T> {
    await this.#start()
    const id = String(++this.#seq)
    return new Promise<T>((resolveCall, rejectCall) => {
      const timer = setTimeout(() => {
        this.#pending.delete(id)
        this.#log(`request ${id} (${method}) timed out after ${timeoutMs}ms`)
        // 一个请求卡死说明工作进程不可信了；结束它，下一次请求重新起。
        const dying = this.#child
        this.#child = undefined
        this.#ready = false
        this.#info = undefined
        dying?.kill()
        rejectCall(new VoiceWorkerError('timeout', 'The local Qwen3-TTS worker timed out.'))
      }, timeoutMs)
      this.#pending.set(id, {
        resolve: (value) => resolveCall(value as T),
        reject: rejectCall,
        onProgress,
        timer,
      })
      try {
        this.#write({ id, method, params })
      } catch (error) {
        clearTimeout(timer)
        this.#pending.delete(id)
        rejectCall(error instanceof Error ? error : new VoiceWorkerError('engine-exited', String(error)))
      }
    })
  }

  async probe(fresh = false): Promise<EngineInfo> {
    const reply = await this.#call<{ engine: EngineInfo }>('probe', fresh ? { fresh: true } : {}, 60_000)
    this.#info = reply.engine
    return reply.engine
  }

  async train(params: Record<string, unknown>, onProgress?: (progress: WorkerProgress) => void): Promise<Record<string, unknown>> {
    const reply = await this.#call<{ report: Record<string, unknown> }>('train', params, 10 * 60_000, onProgress)
    return reply.report
  }

  async speak(params: Record<string, unknown>, onProgress?: (progress: WorkerProgress) => void): Promise<Record<string, unknown>> {
    const reply = await this.#call<{ result: Record<string, unknown> }>('speak', params, 4 * 60_000, onProgress)
    return reply.result
  }

  async dispose(): Promise<void> {
    const child = this.#child
    this.#child = undefined
    this.#ready = false
    this.#info = undefined
    this.#failAll(new VoiceWorkerError('engine-exited', 'The voice worker was closed.'))
    if (!child) return
    try {
      if (child.stdin.writable) child.stdin.write(`${JSON.stringify({ id: 'shutdown', method: 'shutdown', params: {} })}\n`)
    } catch { /* 已经退出就算了 */ }
    await new Promise<void>((resolveClose) => {
      const timer = setTimeout(() => {
        if (this.#child === child) child.kill()
        resolveClose()
      }, 1200)
      child.once('exit', () => {
        clearTimeout(timer)
        resolveClose()
      })
    })
  }
}
