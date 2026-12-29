/**
 * Voice Studio 的共享约定：本机 Qwen3-TTS 音色、引擎状态和导入校验。
 * 宿主端和浏览器端都用这一份，界面不需要猜宿主返回了什么。
 */

export const STUDIO_PREFIX = '/diagnostic-tutor/voice-studio'
export const LOCAL_VOICE_PREFIX = 'local:'

/**
 * 阿里云百炼「音色复刻」的官方入口（2026-12-29 核对）。
 * 登录、创建音色与充值都在阿里云完成；插件只打开这些地址，不接收账号密码、支付信息或 API Key。
 * 注意：百炼的云端音色复刻是独立服务，当前官方支持模型列表不包含开源 Qwen3-TTS，云端音色与本地音色不互通。
 */
export const ALIYUN_LINKS = {
  login: 'https://account.aliyun.com/login/login.htm',
  cloning: 'https://bailian.console.aliyun.com/cn-beijing/model/experience/voice/sound-cloning',
  console: 'https://bailian.console.aliyun.com/',
  billing: 'https://billing-cost.console.aliyun.com/home',
  recharge: 'https://billing-cost.console.aliyun.com/fortune/fund-management/recharge',
  docs: 'https://help.aliyun.com/zh/model-studio/voice-cloning-user-guide',
  billingDocs: 'https://help.aliyun.com/zh/model-studio/bill-query-and-cost-management',
  ttsDocs: 'https://help.aliyun.com/zh/model-studio/tts-model',
  qwenGithub: 'https://github.com/QwenLM/Qwen3-TTS',
} as const

/** 本机音色库和导入文件的边界。音频只在宿主进程和本机工作进程之间传递。 */
export const VOICE_LIMITS = {
  maxAudioBytes: 24 * 1024 * 1024,
  maxBase64Chars: 34 * 1024 * 1024,
  maxAudioSeconds: 60,
  minAudioSeconds: 1.2,
  maxNameChars: 32,
  maxDescriptionChars: 120,
  maxTranscriptChars: 500,
  maxTextChars: 1200,
  maxVoices: 24,
} as const

export type LocalVoiceStatus = 'training' | 'ready' | 'failed'
export type LocalVoiceMode = 'icl' | 'xvector'
export type VoiceEngineState = 'checking' | 'ready' | 'missing' | 'error' | 'disabled'
export type TrainingStage = 'decode' | 'transcribe' | 'load' | 'embed' | 'preview' | 'finish'

/** 训练阶段按顺序排。界面用它画进度条，宿主用它约束进度只往前走。 */
export const TRAINING_STAGES: readonly TrainingStage[] = ['decode', 'transcribe', 'load', 'embed', 'preview', 'finish']

export interface VoiceEngineStatus {
  /** `ready` 能直接训练和合成；`missing` 没找到 Python / 模型；`error` 找到了但 CUDA、qwen_tts 或权重有问题。 */
  readonly state: VoiceEngineState
  readonly python?: string | undefined
  readonly torch?: string | undefined
  readonly cuda?: string | undefined
  readonly device?: string | undefined
  readonly vramMb?: number | undefined
  readonly vramFreeMb?: number | undefined
  readonly qwenTts: boolean
  readonly qwenTtsVersion?: string | undefined
  readonly modelDir?: string | undefined
  readonly modelPresent: boolean
  readonly modelSizeGb?: number | undefined
  readonly whisperPresent: boolean
  readonly error?: string | undefined
  readonly checkedAt?: string | undefined
}

export interface LocalVoiceMetrics {
  readonly peak?: number | undefined
  readonly rms?: number | undefined
  readonly clippedRatio?: number | undefined
}

export interface LocalVoiceError {
  readonly code: string
  readonly message: string
}

export interface TrainingJob {
  readonly voiceId: string
  readonly stage: TrainingStage
  readonly percent: number
  readonly message: string
  readonly startedAt: string
}

export interface LocalVoiceView {
  readonly id: string
  readonly name: string
  readonly description: string
  readonly status: LocalVoiceStatus
  readonly createdAt: string
  readonly updatedAt?: string | undefined
  readonly durationSec?: number | undefined
  readonly language?: string | undefined
  readonly transcript?: string | undefined
  readonly transcriptSource?: 'manual' | 'whisper' | 'none' | undefined
  readonly mode?: LocalVoiceMode | undefined
  readonly similarity?: number | undefined
  readonly preview?: boolean | undefined
  readonly source?: 'library' | 'legacy' | undefined
  readonly metrics?: LocalVoiceMetrics | undefined
  readonly training?: Pick<TrainingJob, 'stage' | 'percent' | 'message'> | undefined
  readonly error?: LocalVoiceError | undefined
}

export interface StudioState {
  readonly ok: true
  readonly engine: VoiceEngineStatus
  readonly voices: readonly LocalVoiceView[]
  readonly job: TrainingJob | null
  readonly dataDir: string
  readonly checkedAt: string
}

export interface VoiceImportRequest {
  readonly name: string
  readonly description?: string | undefined
  readonly filename: string
  readonly audioBase64: string
  readonly transcript?: string | undefined
  readonly languageHint?: 'auto' | 'zh' | 'en' | undefined
}

export const VOICE_ID = /^[a-z0-9][a-z0-9-]{2,39}$/
export const LOCAL_VOICE_CHOICE = /^local:([a-z0-9][a-z0-9-]{2,39})$/

export function validVoiceId(id: string): boolean {
  return VOICE_ID.test(id)
}

/** 从 `local:<id>` 取出音色编号；不是合法的本地音色就返回 undefined。 */
export function localVoiceId(choice: string): string | undefined {
  return LOCAL_VOICE_CHOICE.exec(choice)?.[1]
}

export const localVoiceChoice = (id: string): string => `${LOCAL_VOICE_PREFIX}${id}`

/** 线上合成的音色只能是我们认识的这一组，或者本机音色库里存在的 `local:<id>`。 */
export function validVoiceChoice(voice: string, localIds: readonly string[]): boolean {
  const id = localVoiceId(voice)
  return id !== undefined ? localIds.includes(id) : voice === 'stella' || voice === 'tide'
}

export type AudioKind = 'mp3' | 'wav' | 'flac' | 'm4a' | 'ogg'
const KINDS: Record<AudioKind, string> = { mp3: 'mp3', wav: 'wav', flac: 'flac', m4a: 'm4a', ogg: 'ogg' }

/** 按文件头判断音频类型，不信浏览器给的后缀名。 */
export function sniffAudio(bytes: Uint8Array): AudioKind | null {
  if (bytes.length < 12) return null
  const ascii = (from: number, to: number): string => String.fromCharCode(...bytes.subarray(from, to))
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WAVE') return 'wav'
  if (ascii(0, 4) === 'fLaC') return 'flac'
  if (ascii(0, 4) === 'OggS') return 'ogg'
  if (ascii(4, 8) === 'ftyp') return 'm4a'
  if (ascii(0, 3) === 'ID3') return 'mp3'
  if (bytes[0] === 0xff && (bytes[1]! & 0xe0) === 0xe0) return 'mp3'
  return null
}

export const extensionOf = (kind: AudioKind): string => KINDS[kind]

/** 界面上显示的音色语言：`zh` / `en` / 其他。 */
export function shortLanguage(language: string | undefined): 'zh' | 'en' | 'other' {
  const code = (language ?? '').toLowerCase()
  if (code.startsWith('zh')) return 'zh'
  if (code.startsWith('en')) return 'en'
  return 'other'
}

/** 上传文件的名字去掉后缀，作为默认音色名；去掉控制字符，最多 32 个字。 */
export function defaultVoiceName(filename: string): string {
  const base = filename.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim()
  return [...base].filter((ch) => ch >= ' ' && ch !== '\u007f').join('').slice(0, VOICE_LIMITS.maxNameChars).trim() || '我的声音'
}

/** 引擎探测结果给界面看的一句话总结；中英提示由界面自己写，这里只给代号。 */
export function engineReason(engine: VoiceEngineStatus): string | undefined {
  if (engine.state === 'ready') return undefined
  if (engine.state === 'checking') return 'checking'
  return engine.error ?? (engine.state === 'missing' ? 'engine-missing' : 'engine-error')
}
