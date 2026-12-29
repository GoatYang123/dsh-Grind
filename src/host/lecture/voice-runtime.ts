/** 找到本机 Qwen3-TTS 的 Python、模型和 Whisper：优先复用已有的 `sweetheart` 实现，也接受环境变量和 `voice-studio.json`。 */
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { isAbsolute, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const IS_WIN = process.platform === 'win32'
const MODEL_NAMES = ['Qwen3-TTS-12Hz-1.7B-Base', 'Qwen3-TTS-12Hz-0.6B-Base'] as const
const WHISPER_NAMES = ['faster-whisper-small', 'faster-whisper-base', 'faster-whisper-large-v3-turbo'] as const

export interface RuntimeOptions {
  readonly dataDir?: string | undefined
  readonly python?: string | undefined
  readonly modelDir?: string | undefined
  readonly whisperDir?: string | undefined
  readonly workerScript?: string | undefined
  readonly env?: NodeJS.ProcessEnv | undefined
}

export interface RuntimePaths {
  readonly dataDir: string
  readonly voicesDir: string
  readonly logsDir: string
  readonly workerScript: string
  readonly workerLog: string
  readonly python?: string | undefined
  readonly modelDir?: string | undefined
  readonly whisperDir?: string | undefined
}

interface RuntimeConfig {
  readonly python?: unknown
  readonly modelDir?: unknown
  readonly whisperDir?: unknown
}

function readConfig(dataDir: string): RuntimeConfig {
  try {
    const value = JSON.parse(readFileSync(join(dataDir, 'voice-studio.json'), 'utf8').replace(/^\uFEFF/, '')) as unknown
    return value !== null && typeof value === 'object' ? (value as RuntimeConfig) : {}
  } catch {
    return {}
  }
}

const isFile = (path: string | undefined): path is string => path !== undefined && existsSync(path) && statSync(path).isFile()
const isDir = (path: string | undefined): path is string => path !== undefined && existsSync(path) && statSync(path).isDirectory()
const relativeTo = (dataDir: string, value: string): string => (isAbsolute(value) ? value : resolve(dataDir, value))
const defaultWorkerScript = (): string => fileURLToPath(new URL('../../../voice_runtime/qwen_tts_worker.py', import.meta.url))

/** 本地克隆总开关存在同一个 `voice-studio.json` 里；没有设置时默认开启（保持向后兼容）。 */
export function readLocalEnabled(dataDir: string): boolean {
  try {
    const value = JSON.parse(readFileSync(join(dataDir, 'voice-studio.json'), 'utf8').replace(/^\uFEFF/, '')) as { localEnabled?: unknown }
    return value.localEnabled !== false
  } catch {
    return true
  }
}

export function writeLocalEnabled(dataDir: string, enabled: boolean): void {
  let config: Record<string, unknown> = {}
  try {
    const value = JSON.parse(readFileSync(join(dataDir, 'voice-studio.json'), 'utf8').replace(/^\uFEFF/, '')) as unknown
    if (value && typeof value === 'object' && !Array.isArray(value)) config = value as Record<string, unknown>
  } catch { /* 新建配置 */ }
  config.localEnabled = enabled
  mkdirSync(dataDir, { recursive: true })
  const tmp = join(dataDir, 'voice-studio.json.tmp')
  writeFileSync(tmp, JSON.stringify(config, null, 2) + '\n', 'utf8')
  renameSync(tmp, join(dataDir, 'voice-studio.json'))
}

export function resolveRuntime(options: RuntimeOptions = {}): RuntimePaths {
  const env = options.env ?? process.env
  const home = env.USERPROFILE ?? env.HOME ?? homedir()
  const dshHome = env.DSH_HOME || join(home, '.dsh')
  const dataDir = resolve(options.dataDir ?? env.DSH_VOICE_STUDIO_DIR ?? join(dshHome, 'local-voices'))
  const config = readConfig(dataDir)
  const configValue = (value: unknown): string | undefined => (typeof value === 'string' && value.trim() !== '' ? relativeTo(dataDir, value.trim()) : undefined)

  const pythonExecutable = IS_WIN ? 'Scripts/python.exe' : 'bin/python'
  const python = [
    options.python,
    env.DSH_VOICE_PYTHON,
    configValue(config.python),
    env.VIRTUAL_ENV ? join(env.VIRTUAL_ENV, pythonExecutable) : undefined,
    join(dataDir, '.venv', pythonExecutable),
    join(dataDir, 'sweetheart', '.venv', pythonExecutable),
  ].find(isFile)

  const modelRoots = [dataDir, join(dataDir, 'sweetheart')]
  const modelCandidates: (string | undefined)[] = [
    options.modelDir,
    env.DSH_VOICE_MODEL_DIR,
    configValue(config.modelDir),
    ...MODEL_NAMES.flatMap((name) => modelRoots.map((root) => join(root, 'models', name))),
  ]
  let modelDir = modelCandidates.find((candidate) => isDir(candidate) && isFile(join(candidate, 'model.safetensors')))
  if (!modelDir) {
    for (const root of modelRoots) {
      const models = join(root, 'models')
      if (!isDir(models)) continue
      try {
        const found = readdirSync(models, { withFileTypes: true })
          .filter((entry) => entry.isDirectory() && /^Qwen3-TTS-.*Base$/.test(entry.name))
          .map((entry) => join(models, entry.name))
          .find((candidate) => isFile(join(candidate, 'model.safetensors')))
        if (found) { modelDir = found; break }
      } catch { /* 读不了就继续找下一个目录 */ }
    }
  }

  const whisperCandidates: (string | undefined)[] = [
    options.whisperDir,
    env.DSH_VOICE_WHISPER_DIR,
    configValue(config.whisperDir),
    ...WHISPER_NAMES.flatMap((name) => modelRoots.map((root) => join(root, 'models', name))),
  ]
  const whisperDir = whisperCandidates.find((candidate) => isDir(candidate) && isFile(join(candidate, 'model.bin')))
  const workerScript = options.workerScript ? resolve(options.workerScript) : defaultWorkerScript()

  return {
    dataDir,
    voicesDir: join(dataDir, 'voices'),
    logsDir: join(dataDir, 'logs'),
    workerScript,
    workerLog: join(dataDir, 'logs', 'voice-worker.log'),
    python,
    modelDir,
    whisperDir,
  }
}
