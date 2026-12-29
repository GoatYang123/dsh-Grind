/** 把工作进程的 probe 结果翻成界面用的引擎状态：就绪、缺环境、环境错误或已关闭。 */
import type { StudioState } from '../../model/lecture/voice-studio.js'
import type { EngineInfo } from './voice-engine.js'
import type { RuntimePaths } from './voice-runtime.js'

export interface EngineMapContext {
  readonly paths: RuntimePaths
  readonly fixedWorker: boolean
  readonly now: Date
  readonly extraError?: string | undefined
}

export function mapEngineStatus(info: EngineInfo, { paths, fixedWorker, now, extraError }: EngineMapContext): StudioState['engine'] {
  const base = {
    python: info.python ?? undefined,
    torch: info.torch ?? undefined,
    cuda: info.cuda ?? undefined,
    device: info.device ?? undefined,
    vramMb: info.vramMb ?? undefined,
    vramFreeMb: info.vramFreeMb ?? undefined,
    qwenTts: info.qwenTts === true,
    qwenTtsVersion: info.qwenTtsVersion ?? undefined,
    modelDir: info.modelDir ?? paths.modelDir,
    modelPresent: info.modelPresent === true,
    modelSizeGb: info.modelSizeGb ?? undefined,
    whisperPresent: info.whisperPresent === true,
    checkedAt: now.toISOString(),
  }
  let error = extraError ?? info.error ?? undefined
  let state: StudioState['engine']['state'] = 'ready'
  if (!fixedWorker) {
    if (!paths.python) { state = 'missing'; error = 'python-not-found' }
    else if (!paths.modelDir) { state = 'missing'; error = 'model-not-found' }
  }
  if (state !== 'missing' && (!base.qwenTts || !base.modelPresent || info.cudaAvailable !== true)) {
    state = 'error'
    error ||= !base.modelPresent ? 'model-incomplete' : !base.qwenTts ? 'qwen-tts-missing' : 'cuda-unavailable'
  }
  return { state, ...base, ...(error ? { error } : {}) }
}

export function missingEngineStatus(paths: RuntimePaths, reason: string, now: Date): StudioState['engine'] {
  return {
    state: 'missing', qwenTts: false, modelPresent: false, whisperPresent: Boolean(paths.whisperDir),
    modelDir: paths.modelDir, error: reason, checkedAt: now.toISOString(),
  }
}

export function disabledEngineStatus(paths: RuntimePaths, now: Date): StudioState['engine'] {
  return {
    state: 'disabled', qwenTts: false, modelPresent: Boolean(paths.modelDir), whisperPresent: Boolean(paths.whisperDir),
    modelDir: paths.modelDir, error: 'local-disabled', checkedAt: now.toISOString(),
  }
}
