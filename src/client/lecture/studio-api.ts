/** 声音工坊的浏览器端请求。所有路径都走同源 `/diagnostic-tutor/voice-studio`，不碰第三方地址。 */
import { STUDIO_PREFIX } from '../../model/lecture/voice-studio.js'
import type { LocalVoiceView, StudioState, VoiceImportRequest } from '../../model/lecture/voice-studio.js'
import type { CloudCredentialsInfo, CloudImportRequest, CloudImportSuccess, CloudVoiceSource } from '../../model/lecture/cloud-voice.js'

export class StudioApiError extends Error {
  constructor(readonly code: string, message: string) {
    super(message)
    this.name = 'StudioApiError'
  }
}

/** 本机云端网关暴露的一个云端音色。 */
export interface CloudGatewayVoice {
  readonly id: string
  readonly name: string
  readonly ready: boolean
  readonly source: CloudVoiceSource
  readonly createdAt?: string | undefined
  readonly provider?: string | undefined
  readonly model?: string | undefined
  readonly mode?: string | undefined
  readonly cloudVoiceId?: string | undefined
}

export interface CloudGatewayState {
  readonly online: boolean
  readonly provider?: string | undefined
  readonly model?: string | undefined
  readonly cloudVoiceId?: string | undefined
  readonly credentials: CloudCredentialsInfo
  readonly voices: readonly CloudGatewayVoice[]
}

const OFFLINE_GATEWAY: CloudGatewayState = { online: false, credentials: { available: false }, voices: [] }

function gatewayOf(body: unknown): CloudGatewayState {
  if (!body || typeof body !== 'object') return OFFLINE_GATEWAY
  const value = body as Record<string, unknown>
  const rawVoices = Array.isArray(value.voices) ? value.voices : []
  const voices: CloudGatewayVoice[] = []
  for (const item of rawVoices) {
    if (!item || typeof item !== 'object') continue
    const voice = item as Record<string, unknown>
    const id = typeof voice.id === 'string' ? voice.id : ''
    if (!/^[a-z0-9][a-z0-9-]{2,39}$/.test(id)) continue
    voices.push({
      id,
      name: typeof voice.name === 'string' && voice.name.trim() ? voice.name : id,
      ready: voice.ready === true,
      source: voice.source === 'imported' ? 'imported' : 'gateway',
      createdAt: typeof voice.createdAt === 'string' ? voice.createdAt : undefined,
      provider: typeof voice.provider === 'string' ? voice.provider : undefined,
      model: typeof voice.model === 'string' ? voice.model : undefined,
      mode: typeof voice.mode === 'string' ? voice.mode : undefined,
      cloudVoiceId: typeof voice.cloudVoiceId === 'string' ? voice.cloudVoiceId : undefined,
    })
  }
  const rawCredentials = value.credentials && typeof value.credentials === 'object' ? value.credentials as Record<string, unknown> : {}
  return {
    online: value.online === true,
    provider: typeof value.provider === 'string' ? value.provider : undefined,
    model: typeof value.model === 'string' ? value.model : undefined,
    cloudVoiceId: typeof value.cloudVoiceId === 'string' ? value.cloudVoiceId : undefined,
    credentials: {
      available: rawCredentials.available === true,
      apiBase: typeof rawCredentials.apiBase === 'string' ? rawCredentials.apiBase : undefined,
    },
    voices,
  }
}

async function gatewayRequest(path: string, init: RequestInit, ms: number): Promise<CloudGatewayState> {
  try {
    const response = await fetch(path, { ...init, headers: { accept: 'application/json', ...(init.headers ?? {}) }, signal: timeoutOf(ms) as AbortSignal })
    if (!response.ok) return OFFLINE_GATEWAY
    return gatewayOf(await response.json())
  } catch {
    return OFFLINE_GATEWAY
  }
}

/** 云端音色管理用：状态 + 网关暴露的音色列表。 */
export const gatewayState = (): Promise<CloudGatewayState> =>
  gatewayRequest('/diagnostic-tutor/voice/gateway', { method: 'GET' }, 8000)

/** 网关离线时调用：让宿主启动已有的本机 59765 网关，等它上线后返回新状态。 */
export const startCloudGateway = (): Promise<CloudGatewayState> =>
  gatewayRequest('/diagnostic-tutor/voice/gateway/start', { method: 'POST' }, 30_000)

/** 一键导入云端音色：宿主会先真实合成试听，成功后才保存。 */
export async function importCloudVoice(input: CloudImportRequest): Promise<CloudImportSuccess> {
  const response = await fetch('/diagnostic-tutor/voice/cloud-voices/import', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify(input),
    signal: timeoutOf(120_000) as AbortSignal,
  })
  if (!response.ok) throw await errorOf(response)
  return await response.json() as CloudImportSuccess
}

export async function removeCloudVoice(id: string): Promise<void> {
  const response = await fetch(`/diagnostic-tutor/voice/cloud-voices/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { accept: 'application/json' },
    signal: timeoutOf(30_000) as AbortSignal,
  })
  if (!response.ok) throw await errorOf(response)
}

function timeoutOf(ms: number): AbortSignal | undefined {
  return typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function' ? AbortSignal.timeout(ms) : undefined
}

async function errorOf(response: Response): Promise<StudioApiError> {
  let code = 'failed'
  let message = `HTTP ${response.status}`
  try {
    const body = await response.json() as { error?: { code?: unknown; message?: unknown } }
    if (typeof body.error?.code === 'string') code = body.error.code
    if (typeof body.error?.message === 'string') message = body.error.message
  } catch { /* 不是 JSON 就用 HTTP 状态 */ }
  return new StudioApiError(code, message)
}

async function requestJson<T>(path: string, init: RequestInit, ms: number): Promise<T> {
  const response = await fetch(`${STUDIO_PREFIX}${path}`, {
    ...init,
    headers: { accept: 'application/json', ...(init.headers ?? {}) },
    signal: timeoutOf(ms) as AbortSignal,
  })
  if (!response.ok) throw await errorOf(response)
  let body: unknown
  try {
    body = await response.json()
  } catch {
    throw new StudioApiError('failed', 'unreadable response')
  }
  if (body && typeof body === 'object' && (body as { ok?: unknown }).ok === false) throw await errorOf(response)
  return body as T
}

export const loadStudio = (refresh = false): Promise<StudioState> =>
  requestJson<StudioState>(refresh ? '/state?refresh=1' : '/state', { method: 'GET' }, refresh ? 90_000 : 30_000)

export const refreshStudio = (): Promise<StudioState> =>
  requestJson<StudioState>('/refresh', { method: 'POST' }, 90_000)

/** 开/关本地克隆；关闭时宿主会结束 Python 工作进程并释放显存。 */
export const setLocalStudio = (enabled: boolean): Promise<StudioState> =>
  requestJson<StudioState>('/local', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ enabled }) }, 90_000)

export const importStudioVoice = (input: VoiceImportRequest): Promise<{ ok: true; voice: LocalVoiceView }> =>
  requestJson('/import', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(input) }, 180_000)

export const retrainStudioVoice = (id: string): Promise<{ ok: true; voice: LocalVoiceView }> =>
  requestJson(`/voices/${encodeURIComponent(id)}/retrain`, { method: 'POST' }, 30_000)

export const deleteStudioVoice = (id: string): Promise<{ ok: true }> =>
  requestJson(`/voices/${encodeURIComponent(id)}`, { method: 'DELETE' }, 30_000)

export async function sampleStudioVoice(id: string, text?: string): Promise<Blob> {
  const response = await fetch(`${STUDIO_PREFIX}/voices/${encodeURIComponent(id)}/sample`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'audio/wav, application/json' },
    body: JSON.stringify(text ? { text } : {}),
    signal: timeoutOf(240_000) as AbortSignal,
  })
  if (!response.ok) throw await errorOf(response)
  return response.blob()
}

/** 文件读成 base64。走浏览器自己的 FileReader，几 MB 的 MP3 不会卡住页面。 */
export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new StudioApiError('invalid-input', 'Could not read the audio file.'))
    reader.onload = () => {
      const value = typeof reader.result === 'string' ? reader.result : ''
      const comma = value.indexOf(',')
      if (comma < 0) reject(new StudioApiError('invalid-input', 'Could not read the audio file.'))
      else resolve(value.slice(comma + 1))
    }
    reader.readAsDataURL(file)
  })
}
