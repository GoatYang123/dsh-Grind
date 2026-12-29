/** 声音工坊：本机音色导入、提炼任务、试听与删除，HTTP 校验，旧实现导入，以及白板朗读的本地路由。 */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { Readable } from 'node:stream'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { VoiceStudio } from '../../src/host/lecture/voice-studio.js'
import { createStudioHandler } from '../../src/host/lecture/voice-studio-http.js'
import type { VoiceWorkerLike } from '../../src/host/lecture/voice-studio.js'
import { createVoiceHandler, Speech, VOICE_PREFIX } from '../../src/host/lecture/speech.js'
import { readLocalEnabled, resolveRuntime, writeLocalEnabled } from '../../src/host/lecture/voice-runtime.js'
import { StudioError } from '../../src/host/lecture/voice-import.js'
import { VoiceWorkerError } from '../../src/host/lecture/voice-engine.js'
import type { EngineInfo, WorkerProgress } from '../../src/host/lecture/voice-engine.js'

function wavBytes(samples = 1600): Buffer {
  const buf = Buffer.alloc(44 + samples * 2)
  buf.write('RIFF', 0)
  buf.writeUInt32LE(36 + samples * 2, 4)
  buf.write('WAVE', 8)
  buf.write('fmt ', 12)
  buf.writeUInt32LE(16, 16)
  buf.writeUInt16LE(1, 20)
  buf.writeUInt16LE(1, 22)
  buf.writeUInt32LE(24_000, 24)
  buf.writeUInt32LE(48_000, 28)
  buf.writeUInt16LE(2, 32)
  buf.writeUInt16LE(16, 34)
  buf.write('data', 36)
  buf.writeUInt32LE(samples * 2, 40)
  return buf
}

function mp3Bytes(): Buffer {
  return Buffer.concat([Buffer.from('ID3'), Buffer.alloc(64)])
}

class FakeWorker implements VoiceWorkerLike {
  info: EngineInfo = {
    python: '3.12.14',
    torch: '2.11.0+cu128',
    cuda: '12.8',
    cudaAvailable: true,
    device: 'Fake RTX',
    qwenTts: true,
    qwenTtsVersion: '0.1.1',
    modelDir: 'D:/models/Qwen3-TTS-12Hz-1.7B-Base',
    modelPresent: true,
    modelSizeGb: 4.54,
    whisperPresent: true,
  }
  probeCalls = 0
  speaks: Record<string, unknown>[] = []
  disposed = 0
  pending: { params: Record<string, unknown>; onProgress?: ((progress: WorkerProgress) => void) | undefined; resolve: (value: Record<string, unknown>) => void; reject: (error: Error) => void } | null = null

  async probe(): Promise<EngineInfo> {
    this.probeCalls += 1
    return { ...this.info }
  }

  train(params: Record<string, unknown>, onProgress?: (progress: WorkerProgress) => void): Promise<Record<string, unknown>> {
    return new Promise((resolve, reject) => {
      this.pending = { params, onProgress, resolve, reject }
    })
  }

  async speak(params: Record<string, unknown>): Promise<Record<string, unknown>> {
    this.speaks.push(params)
    return { audioBase64: wavBytes(400).toString('base64'), audioSeconds: 0.03, engine: { ...this.info } }
  }

  async dispose(): Promise<void> {
    this.disposed += 1
  }

  progress(stage: string, percent: number, message = ''): void {
    this.pending?.onProgress?.({ stage, percent, message })
  }

  succeed(overrides: Record<string, unknown> = {}): void {
    const waiting = this.pending
    if (!waiting) throw new Error('nothing is training')
    const dir = dirname(String(waiting.params.audioPath))
    writeFileSync(join(dir, 'reference.wav'), wavBytes())
    writeFileSync(join(dir, 'preview.wav'), wavBytes(800))
    this.pending = null
    waiting.resolve({
      durationSec: 5.13,
      transcript: '这是克隆音色参考音频',
      transcriptSource: 'whisper',
      language: 'zh',
      mode: 'icl',
      similarity: 0.971,
      metrics: { peak: 0.9, rms: 0.12, clippedRatio: 0 },
      elapsed: 2.1,
      engine: { ...this.info },
      ...overrides,
    })
  }

  fail(code: string, message: string): void {
    const waiting = this.pending
    if (!waiting) throw new Error('nothing is training')
    this.pending = null
    waiting.reject(new VoiceWorkerError(code, message))
  }
}

const dirs: string[] = []
afterEach(async () => {
  while (dirs.length) await rm(dirs.pop()!, { recursive: true, force: true })
})

async function setup() {
  const dataDir = await mkdtemp(join(tmpdir(), 'voice-studio-'))
  dirs.push(dataDir)
  const worker = new FakeWorker()
  const studio = new VoiceStudio({ runtime: { dataDir, env: {} }, worker })
  return { dataDir, worker, studio }
}

const importMp3 = (overrides: Record<string, unknown> = {}) => ({
  name: '我的声音',
  description: '讲物理时用',
  filename: 'demo.mp3',
  audioBase64: mp3Bytes().toString('base64'),
  ...overrides,
})

const ready = async (studio: VoiceStudio, id: string) => {
  await vi.waitFor(async () => {
    const found = (await studio.state(false)).voices.find((voice) => voice.id === id)
    expect(found?.status).toBe('ready')
  })
  return (await studio.state(false)).voices.find((voice) => voice.id === id)!
}

describe('本机音色库与提炼', () => {
  it('导入 MP3 后进入训练，进度只前进；完成后可试听、朗读、删除', async () => {
    const { studio, worker, dataDir } = await setup()
    const voice = await studio.importVoice(importMp3())
    expect(voice.status).toBe('training')
    expect(voice.name).toBe('我的声音')
    expect(worker.pending?.params.voiceId).toBe(voice.id)
    expect(worker.pending?.params.transcript).toBe('')
    expect(String(worker.pending?.params.audioPath)).toContain('source.mp3')
    expect(existsSync(join(dataDir, 'voices', voice.id, 'source.mp3'))).toBe(true)

    let state = await studio.state(false)
    expect(state.job).toMatchObject({ voiceId: voice.id, stage: 'decode', percent: 3 })
    worker.progress('load', 45, '加载 Qwen3-TTS 模型')
    state = await studio.state(false)
    expect(state.job).toMatchObject({ stage: 'load', percent: 45, message: '加载 Qwen3-TTS 模型' })
    worker.progress('decode', 10, '迟到的旧进度')
    state = await studio.state(false)
    expect(state.job?.percent).toBe(45)
    worker.progress('unknown-stage', 250, '封顶')
    state = await studio.state(false)
    expect(state.job).toMatchObject({ stage: 'load', percent: 96 })

    worker.progress('finish', 96, '试听样音已生成')
    worker.succeed()
    const done = await ready(studio, voice.id)
    expect(done).toMatchObject({
      durationSec: 5.13,
      transcript: '这是克隆音色参考音频',
      transcriptSource: 'whisper',
      mode: 'icl',
      similarity: 0.971,
      preview: true,
      source: 'library',
    })
    expect((await studio.state(false)).job).toBeNull()
    expect(JSON.parse(await readFile(join(dataDir, 'voices', voice.id, 'voice.json'), 'utf8'))).toMatchObject({ id: voice.id, status: 'ready' })

    // 试听：没有指定句子时，直接回已生成的预览样音，不再调用模型。
    const preview = await studio.sample(voice.id)
    expect(preview.cached).toBe(true)
    expect(preview.audio.subarray(0, 4).toString('latin1')).toBe('RIFF')
    expect(worker.speaks).toHaveLength(0)
    // 指定新句子：调用一次工作进程并缓存到音色目录。
    const custom = await studio.sample(voice.id, '换一句试试')
    expect(custom.cached).toBe(false)
    expect(worker.speaks).toHaveLength(1)
    expect(worker.speaks[0]).toMatchObject({ voiceId: voice.id, text: '换一句试试', transcript: '这是克隆音色参考音频' })
    const again = await studio.sample(voice.id, '换一句试试')
    expect(again.cached).toBe(true)
    expect(worker.speaks).toHaveLength(1)

    // 白板朗读走同一条工作进程接口。
    const spoken = await studio.speak(voice.id, ' 你好，   导师。 ')
    expect(spoken.length).toBeGreaterThan(44)
    expect(worker.speaks.at(-1)).toMatchObject({ voiceId: voice.id, text: '你好， 导师。' })
    await expect(studio.speak('missing-voice', '你好')).rejects.toMatchObject({ code: 'local-missing' })
    await expect(studio.speak(voice.id, '   ')).rejects.toMatchObject({ code: 'local-failed' })

    // 删除：只删自己音色库里的文件，之后朗读按「本地不可用」处理。
    studio.removeVoice(voice.id)
    expect(existsSync(join(dataDir, 'voices', voice.id))).toBe(false)
    expect((await studio.state(false)).voices).toHaveLength(0)
    await expect(studio.speak(voice.id, '你好')).rejects.toMatchObject({ code: 'local-missing' })
  })

  it('只收真正的音频、名字不重复、同一时间只提炼一个音色', async () => {
    const { studio, worker } = await setup()
    await expect(studio.importVoice(importMp3({ filename: 'demo.txt', audioBase64: Buffer.from('not audio at all, just text').toString('base64') }))).rejects.toMatchObject({ code: 'unsupported-audio' })
    await expect(studio.importVoice(importMp3({ filename: 'demo.mp3', audioBase64: Buffer.from('plain text, no audio header').toString('base64') }))).rejects.toMatchObject({ code: 'unsupported-audio' })
    await expect(studio.importVoice(importMp3({ filename: 'demo.mp3', audioBase64: '!!!!' + 'a'.repeat(20) }))).rejects.toMatchObject({ code: 'invalid-input' })
    await expect(studio.importVoice(importMp3({ languageHint: 'fr' }))).rejects.toMatchObject({ code: 'invalid-input' })

    const first = await studio.importVoice(importMp3())
    await expect(studio.importVoice(importMp3({ name: '另一个声音' }))).rejects.toMatchObject({ code: 'busy' })
    const thrown = (task: () => void): string | undefined => {
      try { task() } catch (error) { return error instanceof StudioError ? error.code : 'unknown' }
      return undefined
    }
    expect(thrown(() => studio.removeVoice(first.id))).toBe('busy')
    worker.succeed()
    await ready(studio, first.id)
    await expect(studio.importVoice(importMp3())).rejects.toMatchObject({ code: 'duplicate-name' })
    const second = await studio.importVoice(importMp3({ name: '另一个声音', filename: 'second.wav', audioBase64: wavBytes().toString('base64') }))
    worker.succeed()
    await ready(studio, second.id)
    expect(thrown(() => studio.removeVoice('../voices'))).toBe('not-found')
    expect(worker.speaks).toHaveLength(0)
  })

  it('引擎没就绪时拒收；提炼失败留下失败原因和原音频，可以重新提炼', async () => {
    const { studio, worker, dataDir } = await setup()
    worker.info = { ...worker.info, cudaAvailable: false, error: 'CUDA unavailable' }
    expect((await studio.refresh()).engine).toMatchObject({ state: 'error', error: 'CUDA unavailable' })
    await expect(studio.importVoice(importMp3())).rejects.toMatchObject({ code: 'engine-unavailable' })
    worker.info = { ...worker.info, cudaAvailable: true, error: null }
    const done = await studio.refresh()
    expect(done.engine.state).toBe('ready')

    const voice = await studio.importVoice(importMp3())
    worker.progress('decode', 18, '音频已就绪')
    worker.fail('audio_too_short', 'The usable audio is only 0.5s; record at least 2 seconds.')
    await vi.waitFor(async () => {
      expect((await studio.state(false)).voices.find((one) => one.id === voice.id)?.status).toBe('failed')
    })
    let failed = (await studio.state(false)).voices.find((one) => one.id === voice.id)!
    expect(failed.error).toMatchObject({ code: 'audio-too-short' })
    expect((await studio.state(false)).job).toBeNull()
    expect(existsSync(join(dataDir, 'voices', voice.id, 'source.mp3'))).toBe(true)
    await expect(studio.sample(voice.id)).rejects.toMatchObject({ code: 'not-ready' })

    const retried = await studio.retrainVoice(voice.id)
    expect(retried.status).toBe('training')
    expect(worker.pending?.params.voiceId).toBe(voice.id)
    worker.succeed({ transcriptSource: 'manual', transcript: '手填的参考文本' })
    const readyVoice = await ready(studio, voice.id)
    expect(readyVoice.transcriptSource).toBe('manual')
    expect(readyVoice.transcript).toBe('手填的参考文本')
    expect(readyVoice.error).toBeUndefined()
  })

  it('重新打开时发现上次训练被中断，标成失败而不是一直显示训练中', async () => {
    const { dataDir, worker } = await setup()
    const studio = new VoiceStudio({ runtime: { dataDir, env: {} }, worker })
    const voice = await studio.importVoice(importMp3())
    worker.succeed()
    await ready(studio, voice.id)
    // 手动把 voice.json 改回 training，模拟宿主在提炼中途退出。
    const file = join(dataDir, 'voices', voice.id, 'voice.json')
    const stored = JSON.parse(await readFile(file, 'utf8')) as Record<string, unknown>
    stored.status = 'training'
    await writeFile(file, JSON.stringify(stored), 'utf8')
    const reopened = new VoiceStudio({ runtime: { dataDir, env: {} }, worker: new FakeWorker() })
    const found = (await reopened.state(false)).voices.find((one) => one.id === voice.id)!
    expect(found.status).toBe('failed')
    expect(found.error?.code).toBe('interrupted')
  })

  it('本地克隆开关：训练中不能关；关闭后不探测、不训练、不朗读，重启仍保持关闭，重新开启后恢复', async () => {
    const { studio, worker, dataDir } = await setup()
    const voice = await studio.importVoice(importMp3())
    await expect(studio.setLocalEnabled(false)).rejects.toMatchObject({ code: 'busy' })
    worker.succeed()
    await ready(studio, voice.id)
    const off = await studio.setLocalEnabled(false)
    expect(off.engine.state).toBe('disabled')
    expect(studio.localEnabled).toBe(false)
    expect(JSON.parse(await readFile(join(dataDir, 'voice-studio.json'), 'utf8'))).toMatchObject({ localEnabled: false })
    await expect(studio.speak(voice.id, '你好')).rejects.toMatchObject({ code: 'local-missing' })
    await expect(studio.sample(voice.id)).rejects.toMatchObject({ code: 'local-disabled' })
    await expect(studio.retrainVoice(voice.id)).rejects.toMatchObject({ code: 'local-disabled' })
    await expect(studio.importVoice(importMp3({ name: '关闭后的新声音' }))).rejects.toMatchObject({ code: 'local-disabled' })
    const probes = worker.probeCalls
    expect((await studio.refresh()).engine.state).toBe('disabled')
    expect(worker.probeCalls).toBe(probes)
    expect(studio.localIds()).toEqual([])
    // 模拟重启：设置从 voice-studio.json 读回来，不探测、不启动工作进程。
    const idle = new FakeWorker()
    const reopened = new VoiceStudio({ runtime: { dataDir, env: {} }, worker: idle })
    expect(reopened.localEnabled).toBe(false)
    expect((await reopened.state(false)).engine.state).toBe('disabled')
    expect(idle.probeCalls).toBe(0)
    const on = await reopened.setLocalEnabled(true)
    expect(on.engine.state).toBe('ready')
    expect(reopened.localEnabled).toBe(true)
    expect(idle.probeCalls).toBeGreaterThan(0)
    expect((await reopened.importVoice(importMp3({ name: '重新开启后的声音' }))).status).toBe('training')
  })
})

describe('已有的 sweetheart 本地实现', () => {
  it('复制参考音频进音色库并识别为可用音色，不改原目录，也不会重复导入', async () => {
    const dataDir = await mkdtemp(join(tmpdir(), 'voice-legacy-'))
    dirs.push(dataDir)
    const legacy = join(dataDir, 'sweetheart')
    mkdirSync(join(legacy, 'assets'), { recursive: true })
    writeFileSync(join(legacy, 'config.json'), JSON.stringify({ display_name: '甜心少女', reference_audio: 'assets/tianxin_reference.wav', reference_text: '这是克隆音色参考音频，很高兴在这再次与你相见！', language: 'Chinese' }))
    const legacyAudio = join(legacy, 'assets', 'tianxin_reference.wav')
    writeFileSync(legacyAudio, wavBytes(2400))
    const before = statSync(legacyAudio).mtimeMs
    const worker = new FakeWorker()
    const studio = new VoiceStudio({ runtime: { dataDir, env: {} }, worker })
    const voices = (await studio.state(false)).voices
    expect(voices).toHaveLength(1)
    expect(voices[0]).toMatchObject({ id: 'sweetheart', name: '甜心少女', status: 'ready', mode: 'icl', source: 'legacy', language: 'zh', transcript: '这是克隆音色参考音频，很高兴在这再次与你相见！' })
    expect(voices[0]!.durationSec).toBeCloseTo(0.1, 3)
    expect(readFileSync(join(dataDir, 'voices', 'sweetheart', 'reference.wav')).equals(readFileSync(legacyAudio))).toBe(true)
    expect(statSync(legacyAudio).mtimeMs).toBe(before)

    // 再开一次：不重复导入、不覆盖；删掉音色库里的副本，原始 sweetheart 还在。
    const reopened = new VoiceStudio({ runtime: { dataDir, env: {} }, worker })
    expect((await reopened.state(false)).voices).toHaveLength(1)
    reopened.removeVoice('sweetheart')
    expect(existsSync(legacyAudio)).toBe(true)
    expect(existsSync(join(dataDir, 'voices', 'sweetheart'))).toBe(false)
  })

  it('旧实现没有参考 WAV 时不创建音色', async () => {
    const dataDir = await mkdtemp(join(tmpdir(), 'voice-legacy-'))
    dirs.push(dataDir)
    mkdirSync(join(dataDir, 'sweetheart'), { recursive: true })
    writeFileSync(join(dataDir, 'sweetheart', 'config.json'), JSON.stringify({ display_name: '甜心少女' }))
    const studio = new VoiceStudio({ runtime: { dataDir, env: {} }, worker: new FakeWorker() })
    expect((await studio.state(false)).voices).toHaveLength(0)
  })
})

describe('引擎路径发现', () => {
  it('复用已有 sweetheart 的 .venv、Qwen3-TTS 模型和 Whisper', () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'voice-paths-'))
    dirs.push(dataDir)
    const python = join(dataDir, 'sweetheart', '.venv', process.platform === 'win32' ? 'Scripts' : 'bin', process.platform === 'win32' ? 'python.exe' : 'python')
    mkdirSync(dirname(python), { recursive: true })
    writeFileSync(python, '')
    const model = join(dataDir, 'sweetheart', 'models', 'Qwen3-TTS-12Hz-1.7B-Base')
    mkdirSync(join(model, 'speech_tokenizer'), { recursive: true })
    writeFileSync(join(model, 'model.safetensors'), '')
    writeFileSync(join(model, 'speech_tokenizer', 'model.safetensors'), '')
    const whisper = join(dataDir, 'sweetheart', 'models', 'faster-whisper-small')
    mkdirSync(whisper, { recursive: true })
    writeFileSync(join(whisper, 'model.bin'), '')
    const runtime = resolveRuntime({ dataDir, env: {} })
    expect(runtime.python).toBe(python)
    expect(runtime.modelDir).toBe(model)
    expect(runtime.whisperDir).toBe(whisper)
    expect(runtime.voicesDir).toBe(join(dataDir, 'voices'))
    expect(runtime.workerScript.endsWith(join('voice_runtime', 'qwen_tts_worker.py'))).toBe(true)
  })

  it('本地克隆开关能读带 BOM 的 voice-studio.json，写回时不再带 BOM', () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'voice-settings-'))
    dirs.push(dataDir)
    const file = join(dataDir, 'voice-studio.json')
    writeFileSync(file, '\uFEFF{"localEnabled":false,"python":"D:/env/python.exe"}', 'utf8')
    expect(readLocalEnabled(dataDir)).toBe(false)
    writeLocalEnabled(dataDir, true)
    const saved = readFileSync(file, 'utf8')
    expect(saved.charCodeAt(0)).not.toBe(0xfeff)
    expect(JSON.parse(saved)).toEqual({ localEnabled: true, python: 'D:/env/python.exe' })
    expect(readLocalEnabled(dataDir)).toBe(true)
  })
})

describe('HTTP 接口', () => {
  async function call(handler: ReturnType<typeof createStudioHandler>, method: string, path: string, body?: unknown, ...rest: [] | [unknown]) {
    const peer: unknown = rest.length > 0 ? rest[0] : {}
    const payload = method === 'GET' || method === 'DELETE' || method === 'HEAD' ? [] : [Buffer.from(typeof body === 'string' ? body : JSON.stringify(body ?? {}))]
    const req = Object.assign(Readable.from(payload), { method, url: `/diagnostic-tutor/voice-studio${path}`, headers: {} })
    const res = {
      statusCode: 200,
      headers: {} as Record<string, string>,
      chunks: [] as Buffer[],
      setHeader(name: string, value: string) { this.headers[name.toLowerCase()] = value },
      end(value?: unknown) { if (value !== undefined) this.chunks.push(Buffer.isBuffer(value) ? value : Buffer.from(String(value))) },
    }
    await handler(req as unknown as IncomingMessage, res as unknown as ServerResponse, peer)
    return { status: res.statusCode, headers: res.headers, body: Buffer.concat(res.chunks) }
  }
  const json = (response: { body: Buffer }) => JSON.parse(response.body.toString('utf8')) as Record<string, any>

  it('没登录的不给用；状态、导入、试听、删除走通', async () => {
    const { studio, worker, dataDir } = await setup()
    const handler = createStudioHandler(studio)
    expect((await call(handler, 'GET', '/state', undefined, undefined)).status).toBe(401)

    const empty = await call(handler, 'GET', '/state')
    expect(json(empty)).toMatchObject({ ok: true, dataDir, voices: [], job: null })
    expect(json(empty).engine).toMatchObject({ state: 'ready', device: 'Fake RTX' })

    const imported = await call(handler, 'POST', '/import', importMp3())
    expect(imported.status).toBe(202)
    const voice = json(imported).voice as { id: string; status: string }
    expect(voice.status).toBe('training')
    worker.progress('preview', 78, '合成试听')
    const during = json(await call(handler, 'GET', '/state'))
    expect(during.job).toMatchObject({ voiceId: voice.id, stage: 'preview', percent: 78 })
    worker.succeed()
    await ready(studio, voice.id)

    const after = json(await call(handler, 'GET', '/state'))
    expect(after.job).toBeNull()
    expect(after.voices[0]).toMatchObject({ id: voice.id, status: 'ready', preview: true })

    const sample = await call(handler, 'POST', `/voices/${voice.id}/sample`, {})
    expect(sample.status).toBe(200)
    expect(sample.headers['content-type']).toBe('audio/wav')
    expect(sample.headers['x-audio-cached']).toBe('1')
    expect(sample.body.subarray(0, 4).toString('latin1')).toBe('RIFF')

    const preview = await call(handler, 'GET', `/voices/${voice.id}/preview`)
    expect(preview.status).toBe(200)
    expect(preview.body.subarray(0, 4).toString('latin1')).toBe('RIFF')

    expect((await call(handler, 'POST', `/voices/${voice.id}/sample`, { text: '新句子' })).headers['x-audio-cached']).toBe('0')
    expect(worker.speaks).toHaveLength(1)
    expect((await call(handler, 'POST', '/nope', {})).status).toBe(404)
    expect((await call(handler, 'PUT', '/state', {})).status).toBe(404)
    expect((await call(handler, 'POST', '/import', 'not json')).status).toBe(400)
    expect((await call(handler, 'DELETE', `/voices/${voice.id}`)).status).toBe(200)
    expect((await call(handler, 'DELETE', `/voices/${voice.id}`)).status).toBe(404)
    expect((await call(handler, 'POST', `/voices/${voice.id}/sample`, {})).status).toBe(404)
    expect((await call(handler, 'GET', `/voices/${voice.id}/preview`)).status).toBe(404)
  })

  it('刷新会重新探测引擎；坏输入给出明确的错误代号', async () => {
    const { studio, worker } = await setup()
    const handler = createStudioHandler(studio)
    await call(handler, 'GET', '/state')
    const before = worker.probeCalls
    const refreshed = await call(handler, 'POST', '/refresh')
    expect(refreshed.status).toBe(200)
    expect(worker.probeCalls).toBeGreaterThan(before)
    const bad = await call(handler, 'POST', '/import', importMp3({ filename: 'voice.txt', audioBase64: mp3Bytes().toString('base64') }))
    expect(bad.status).toBe(400)
    expect(json(bad).error.code).toBe('unsupported-audio')
    const invalid = await call(handler, 'POST', '/import', { filename: 'x.mp3' })
    expect(invalid.status).toBe(400)
    expect(json(invalid).error.code).toBe('invalid-input')
    const off = await call(handler, 'POST', '/local', { enabled: false })
    expect(off.status).toBe(200)
    expect(json(off).engine.state).toBe('disabled')
    expect((await call(handler, 'POST', '/local', { enabled: 'no' })).status).toBe(400)
    expect((await call(handler, 'GET', '/local')).status).toBe(404)
  })
})

describe('白板朗读的本地路由', () => {
  async function speak(handler: ReturnType<typeof createVoiceHandler>, body: unknown) {
    const req = Object.assign(Readable.from([Buffer.from(JSON.stringify(body))]), { method: 'POST', url: `${VOICE_PREFIX}/speak`, headers: {} })
    const res = {
      statusCode: 200,
      headers: {} as Record<string, string>,
      chunks: [] as Buffer[],
      setHeader(name: string, value: string) { this.headers[name.toLowerCase()] = value },
      end(value?: unknown) { if (value !== undefined) this.chunks.push(Buffer.isBuffer(value) ? value : Buffer.from(String(value))) },
    }
    await handler(req as unknown as IncomingMessage, res as unknown as ServerResponse, {})
    return { status: res.statusCode, headers: res.headers, body: Buffer.concat(res.chunks) }
  }

  it('local:<id> 交给声音工坊，错误代号让界面换回系统语音；不存在的编号照旧是 400', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'voice-speak-'))
    dirs.push(dir)
    const speech = new Speech({ ready: async () => false, key: async () => undefined }, vi.fn() as unknown as typeof fetch, dir, 0)
    const seen: [string, string][] = []
    const handler = createVoiceHandler(speech, async (id, text) => {
      seen.push([id, text])
      if (id === 'missing-voice') throw new StudioError('local-missing', 'gone')
      if (id === 'busy-voice') throw new StudioError('local-busy', 'busy')
      if (id === 'broken-voice') throw new Error('boom')
      return wavBytes()
    })
    const ok = await speak(handler, { text: '你好', voice: 'local:my-voice' })
    expect(ok.status).toBe(200)
    expect(ok.headers['content-type']).toBe('audio/wav')
    expect(ok.headers['x-voice-id']).toBe('local:my-voice')
    expect(seen).toEqual([['my-voice', '你好']])

    const missing = await speak(handler, { text: '你好', voice: 'local:missing-voice' })
    expect([missing.status, JSON.parse(missing.body.toString()).error.code]).toEqual([502, 'local-missing'])
    const busy = await speak(handler, { text: '你好', voice: 'local:busy-voice' })
    expect([busy.status, JSON.parse(busy.body.toString()).error.code]).toEqual([503, 'local-busy'])
    const broken = await speak(handler, { text: '你好', voice: 'local:broken-voice' })
    expect([broken.status, JSON.parse(broken.body.toString()).error.code]).toEqual([502, 'local-failed'])

    expect((await speak(handler, { text: '你好', voice: 'local:x' })).status).toBe(400)
    expect((await speak(handler, { text: '你好', voice: 'local:../x' })).status).toBe(400)
    expect((await speak(handler, { text: '你好', voice: 'deepseek:nope' })).status).toBe(400)

    const noStudio = createVoiceHandler(speech)
    const offline = await speak(noStudio, { text: '你好', voice: 'local:my-voice' })
    expect([offline.status, JSON.parse(offline.body.toString()).error.code]).toEqual([502, 'local-failed'])
  })
})
