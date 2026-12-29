/** 云端音色管理与一键导入的共享形状（宿主与浏览器端共用，不依赖 zod）。 */

export type CloudVoiceSource = 'gateway' | 'imported'

export interface CloudVoiceView {
  readonly id: string
  readonly name: string
  readonly cloudVoiceId: string
  readonly model: string
  readonly provider: string
  readonly mode: string
  readonly source: CloudVoiceSource
  readonly ready: boolean
  readonly createdAt?: string | undefined
}

/** 只暴露 API 地址和「本机是否已有可复用 Key」，绝不返回 Key 本身。 */
export interface CloudCredentialsInfo {
  readonly available: boolean
  readonly apiBase?: string | undefined
}

export interface CloudImportRequest {
  readonly name: string
  readonly cloudVoiceId: string
  readonly model?: string | undefined
  readonly apiKey?: string | undefined
  readonly apiBase?: string | undefined
}

export interface CloudImportSuccess {
  readonly ok: true
  readonly voice: CloudVoiceView
  readonly audioBase64: string
}

export const CLOUD_IMPORT_LIMITS = {
  maxNameChars: 32,
  maxVoices: 20,
  maxVoiceIdChars: 160,
  maxKeyChars: 512,
  maxBaseChars: 200,
  defaultModel: 'qwen-audio-3.1-tts-flash',
} as const
