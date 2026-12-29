/** 声音工坊的输入校验和错误代号：只接受真正的音频文件头，路径一律由服务端生成。 */
import { basename } from 'node:path'
import { z } from 'zod'

import { defaultVoiceName, extensionOf, sniffAudio, VOICE_LIMITS } from '../../model/lecture/voice-studio.js'
import type { AudioKind, TrainingStage } from '../../model/lecture/voice-studio.js'

export class StudioError extends Error {
  constructor(readonly code: string, message: string) {
    super(message)
    this.name = 'StudioError'
  }
}

export const chars = (value: string): number => [...value].length
export const cut = (value: string, max: number): string => [...value].slice(0, max).join('')
export const cleanLine = (value: string, max: number): string => cut(value.replace(/\s+/g, ' ').trim(), max)
export const iso = (date: Date): string => date.toISOString()

const ImportSchema = z.object({
  name: z.string().trim().max(200).optional(),
  description: z.string().max(1000).optional(),
  filename: z.string().trim().min(1).max(255),
  audioBase64: z.string().min(16).max(VOICE_LIMITS.maxBase64Chars),
  transcript: z.string().max(4000).optional(),
  languageHint: z.enum(['auto', 'zh', 'en']).optional(),
})
const ALLOWED_EXT = /\.(mp3|wav|m4a|flac|ogg)$/i
const STAGES: readonly TrainingStage[] = ['decode', 'transcribe', 'load', 'embed', 'preview', 'finish']

export interface PreparedImport {
  readonly name: string
  readonly description: string
  readonly filename: string
  readonly bytes: Buffer
  readonly kind: AudioKind
  readonly transcript: string
  readonly languageHint: 'auto' | 'zh' | 'en'
}

export function decodeImport(body: unknown): PreparedImport {
  const parsed = ImportSchema.safeParse(body)
  if (!parsed.success) throw new StudioError('invalid-input', parsed.error.issues.map((issue) => `${issue.path.join('.') || 'body'}: ${issue.message}`).join('; '))
  const input = parsed.data
  const rawName = cleanLine(input.name || defaultVoiceName(input.filename), VOICE_LIMITS.maxNameChars)
  if (!rawName) throw new StudioError('invalid-input', 'name is required')
  const filename = basename(input.filename).slice(0, 200)
  if (!ALLOWED_EXT.test(filename)) throw new StudioError('unsupported-audio', 'Choose an MP3, WAV, M4A, FLAC or OGG audio file.')
  const encoded = input.audioBase64.trim().replace(/^data:audio\/[a-z0-9.+-]+;base64,/i, '').replace(/\s+/g, '')
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded) || encoded.length % 4 !== 0) throw new StudioError('invalid-input', 'audioBase64 is not valid base64')
  const bytes = Buffer.from(encoded, 'base64')
  if (bytes.length === 0) throw new StudioError('invalid-input', 'The audio file is empty.')
  if (bytes.length > VOICE_LIMITS.maxAudioBytes) throw new StudioError('audio-too-large', `Audio is too large; keep it under ${Math.round(VOICE_LIMITS.maxAudioBytes / 1024 / 1024)} MB.`)
  const kind = sniffAudio(bytes)
  if (!kind) throw new StudioError('unsupported-audio', 'The file does not look like MP3, WAV, M4A, FLAC or OGG audio.')
  return {
    name: rawName,
    description: cut((input.description ?? '').trim(), VOICE_LIMITS.maxDescriptionChars),
    filename,
    bytes,
    kind,
    transcript: cut((input.transcript ?? '').trim(), VOICE_LIMITS.maxTranscriptChars),
    languageHint: input.languageHint ?? 'auto',
  }
}

export const sourceExtension = (kind: AudioKind): string => extensionOf(kind)

export function mapWorkerErrorCode(code: string): string {
  switch (code) {
    case 'audio_too_short': case 'audio-too-short': return 'audio-too-short'
    case 'audio_too_long': case 'audio-too-long': return 'audio-too-long'
    case 'decode_failed': case 'decode-failed': return 'decode-failed'
    case 'no_speech': case 'no-speech': return 'no-speech'
    case 'missing_audio': case 'missing-audio': return 'missing-audio'
    case 'timeout': return 'timeout'
    case 'cuda_unavailable': case 'qwen_missing': case 'model_missing': return 'engine-unavailable'
    default: return 'training-failed'
  }
}

export const stageOf = (value: string): TrainingStage => (STAGES.includes(value as TrainingStage) ? value as TrainingStage : 'load')
