/**
 * 已有本地网关（默认 127.0.0.1:59765）里的阿里云百炼云端复刻音色「甜心少女」。
 *
 * - 由用户之前部署的 `local-voices/sweetheart/server.py` 转发到百炼，按量计费，不占本机显卡。
 * - 插件只访问回环地址；API Key 和百炼音色编号都留在网关自己的 secrets 里，这里不读。
 */
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

export const BAILIAN_GATEWAY_VOICE = 'sweetheart'
export const BAILIAN_VOICE_CHOICE = 'bailian:sweetheart'
const DEFAULT_URL = 'http://127.0.0.1:59765'

export interface BailianGatewayHealth {
  readonly online: boolean
  readonly provider?: string | undefined
  readonly model?: string | undefined
  readonly voiceId?: string | undefined
  readonly displayName?: string | undefined
  readonly cloudVoiceId?: string | undefined
  readonly mode?: string | undefined
}

export interface BailianCloudVoice {
  readonly id: string
  readonly name: string
  readonly ready: boolean
  readonly provider?: string | undefined
  readonly mode?: string | undefined
  readonly cloudVoiceId?: string | undefined
}

export class BailianGatewayError extends Error {
  constructor(readonly code: 'bailian' = 'bailian') {
    super(code)
    this.name = 'BailianGatewayError'
  }
}

export interface BailianGatewayOptions {
  readonly baseUrl?: string | undefined
  readonly send?: typeof fetch | undefined
  readonly timeoutMs?: number | undefined
  readonly healthTimeoutMs?: number | undefined
}

export class BailianGateway {
  readonly baseUrl: string
  readonly #send: typeof fetch
  readonly #timeoutMs: number
  readonly #healthTimeoutMs: number

  constructor(options: BailianGatewayOptions = {}) {
    this.baseUrl = (options.baseUrl ?? process.env.SWEETHEART_VOICE_URL ?? DEFAULT_URL).replace(/\/+$/, '')
    this.#send = options.send ?? fetch
    this.#timeoutMs = options.timeoutMs ?? 120_000
    this.#healthTimeoutMs = options.healthTimeoutMs ?? 1500
  }

  async health(): Promise<BailianGatewayHealth> {
    try {
      const reply = await this.#send(`${this.baseUrl}/health`, { signal: AbortSignal.timeout(this.#healthTimeoutMs) })
      if (!reply.ok) return { online: false }
      const body = await reply.json() as Record<string, unknown>
      return {
        online: body.ok === true,
        provider: typeof body.provider === 'string' ? body.provider : undefined,
        model: typeof body.model === 'string' ? body.model : undefined,
        voiceId: typeof body.voice_id === 'string' ? body.voice_id : undefined,
        displayName: typeof body.display_name === 'string' ? body.display_name : undefined,
        cloudVoiceId: typeof body.cloud_voice_id === 'string' ? body.cloud_voice_id : undefined,
        mode: typeof body.mode === 'string' ? body.mode : undefined,
      }
    } catch {
      return { online: false }
    }
  }

  /** 网关 `/voices` 暴露的云端音色列表；不支持时返回空数组，由宿主退回 health 里的单音色。 */
  async voices(): Promise<BailianCloudVoice[]> {
    try {
      const reply = await this.#send(`${this.baseUrl}/voices`, { signal: AbortSignal.timeout(this.#healthTimeoutMs) })
      if (!reply.ok) return []
      const body = await reply.json() as { voices?: unknown }
      if (!Array.isArray(body.voices)) return []
      const out: BailianCloudVoice[] = []
      for (const item of body.voices) {
        if (!item || typeof item !== 'object') continue
        const value = item as Record<string, unknown>
        const id = typeof value.id === 'string' ? value.id : ''
        if (!/^[a-z0-9][a-z0-9-]{2,39}$/.test(id)) continue
        out.push({
          id,
          name: typeof value.display_name === 'string' && value.display_name.trim() ? value.display_name : id,
          ready: value.ready === true,
          provider: typeof value.provider === 'string' ? value.provider : undefined,
          mode: typeof value.mode === 'string' ? value.mode : undefined,
          cloudVoiceId: typeof value.cloud_voice_id === 'string' ? value.cloud_voice_id : undefined,
        })
      }
      return out
    } catch {
      return []
    }
  }

  async speak(text: string, voiceId = BAILIAN_GATEWAY_VOICE): Promise<Buffer> {
    try {
      const reply = await this.#send(`${this.baseUrl}/speak`, {
        method: 'POST',
        redirect: 'error',
        signal: AbortSignal.timeout(this.#timeoutMs),
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text, voice: voiceId }),
      })
      if (!reply.ok) throw new BailianGatewayError()
      const wav = Buffer.from(await reply.arrayBuffer())
      if (wav.length < 44 || wav.toString('latin1', 0, 4) !== 'RIFF' || wav.toString('latin1', 8, 12) !== 'WAVE') throw new BailianGatewayError()
      return wav
    } catch (error) {
      if (error instanceof BailianGatewayError) throw error
      throw new BailianGatewayError()
    }
  }
}

/** 启动已有的本机云端网关（只执行原 `sweetheart` 目录里的启动脚本或 server.py，不接受客户端路径）。 */
export function startLocalBailianGateway(env: NodeJS.ProcessEnv = process.env): boolean {
  const home = env.USERPROFILE ?? env.HOME ?? homedir()
  const dataDir = env.DSH_VOICE_STUDIO_DIR || join(env.DSH_HOME || join(home, '.dsh'), 'local-voices')
  const root = join(dataDir, 'sweetheart')
  try {
    if (process.platform === 'win32') {
      const script = join(root, 'scripts', 'start_voice.ps1')
      if (!existsSync(script)) return false
      spawn('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', script], { cwd: root, detached: true, stdio: 'ignore', windowsHide: true }).unref()
      return true
    }
    const python = join(root, '.venv', 'bin', 'python')
    const server = join(root, 'server.py')
    if (!existsSync(python) || !existsSync(server)) return false
    spawn(python, [server], { cwd: root, detached: true, stdio: 'ignore' }).unref()
    return true
  } catch {
    return false
  }
}
