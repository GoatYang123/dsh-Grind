/** 一键导入云端音色：真实合成验证、保存/缓存、凭据隔离、错误映射，以及删除与路由。 */
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { mkdtemp, rm } from 'node:fs/promises'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { CloudVoiceError, CloudVoiceManager, normalizeBailianBase } from '../../src/host/lecture/cloud-voice-manager.js'
import { createVoiceHandler, Speech, VOICE_PREFIX } from '../../src/host/lecture/speech.js'

function wav(samples = 500): Buffer {
  const buf = Buffer.alloc(44 + samples * 2)
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + samples * 2, 4); buf.write('WAVE', 8); buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(24_000, 24); buf.writeUInt32LE(48_000, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(samples * 2, 40)
  return buf
}

const dirs: string[] = []
afterEach(async () => { while (dirs.length) await rm(dirs.pop()!, { recursive: true, force: true }) })

function fixture(withGatewayKey = true): string {
  const dataDir = mkdtempSync(join(tmpdir(), 'cloud-voices-'))
  dirs.push(dataDir)
  if (withGatewayKey) {
    mkdirSync(join(dataDir, 'sweetheart', 'secrets'), { recursive: true })
    writeFileSync(join(dataDir, 'sweetheart', 'secrets', 'bailian.json'), JSON.stringify({
      api_key: 'gateway-secret-key', api_base: 'https://ws-test.cn-beijing.maas.aliyuncs.com/api/v1/', region: 'cn-beijing',
    }))
  }
  return dataDir
}

interface Seen { url: string; auth: string | null; body: Record<string, unknown> | null }

function fakeBailian(options: { fail?: () => Response | null } = {}) {
  const seen: Seen[] = []
  const send = vi.fn<typeof fetch>(async (input, init) => {
    const url = String(input)
    const auth = new Headers(init?.headers ?? {}).get('authorization')
    if (url.endsWith('/services/audio/tts/SpeechSynthesizer')) {
      const body = JSON.parse(String(init?.body)) as Record<string, unknown>
      seen.push({ url, auth, body })
      const failure = options.fail?.()
      if (failure) return failure
      return new Response(JSON.stringify({ output: { audio: { url: 'https://audio.example/result.wav' } }, usage: { output_tokens: 12 } }), { status: 200 })
    }
    if (url === 'https://audio.example/result.wav') {
      seen.push({ url, auth, body: null })
      return new Response(new Uint8Array(wav()), { status: 200 })
    }
    return new Response('no', { status: 404 })
  })
  return { send, seen }
}

const body = (overrides: Record<string, unknown> = {}) => ({
  name: '我的云端声音', cloudVoiceId: 'qwen-audio-3.1-tts-flash-myvoice-123456', model: 'qwen-audio-3.1-tts-flash', ...overrides,
})

describe('云端音色导入管理', () => {
  it('留空 API Key 时复用本机网关凭据和 API 地址；先真实合成试听，成功后才保存，且不复制 Key', async () => {
    const dataDir = fixture(true)
    const { send, seen } = fakeBailian()
    const manager = new CloudVoiceManager(dataDir, { send, now: () => new Date('2026-12-29T10:00:00Z') })
    expect(manager.credentials()).toEqual({ available: true, apiBase: 'https://ws-test.cn-beijing.maas.aliyuncs.com/api/v1' })
    const result = await manager.importVoice(body())
    expect(result.voice).toMatchObject({ name: '我的云端声音', cloudVoiceId: 'qwen-audio-3.1-tts-flash-myvoice-123456', model: 'qwen-audio-3.1-tts-flash', provider: 'bailian', source: 'imported', ready: true, createdAt: '2026-12-29T10:00:00.000Z' })
    expect(result.voice.id).toMatch(/^c-[a-f0-9]{8}$/)
    expect(Buffer.from(result.audioBase64, 'base64').subarray(0, 4).toString('latin1')).toBe('RIFF')
    expect(seen[0]).toMatchObject({ url: 'https://ws-test.cn-beijing.maas.aliyuncs.com/api/v1/services/audio/tts/SpeechSynthesizer', auth: 'Bearer gateway-secret-key' })
    expect(seen[0]!.body).toMatchObject({ model: 'qwen-audio-3.1-tts-flash', input: { text: '你好，我是你的导师。我们一边画，一边把它弄明白。', voice: 'qwen-audio-3.1-tts-flash-myvoice-123456', format: 'wav', sample_rate: 24000 } })
    expect(manager.views()).toHaveLength(1)
    const stored = JSON.parse(readFileSync(join(dataDir, 'cloud-voices.json'), 'utf8')) as Record<string, unknown>[]
    expect(stored[0]).toMatchObject({ name: '我的云端声音', keySource: 'gateway', model: 'qwen-audio-3.1-tts-flash' })
    expect(JSON.stringify(stored)).not.toContain('gateway-secret-key')
    expect(JSON.parse(readFileSync(join(dataDir, 'cloud-secrets.json'), 'utf8'))).toEqual({})
    await expect(manager.importVoice(body())).rejects.toMatchObject({ code: 'duplicate' })
    const reopened = new CloudVoiceManager(dataDir, { send })
    expect(reopened.views()).toHaveLength(1)
    expect(reopened.views()[0]).toMatchObject({ name: '我的云端声音', source: 'imported', model: 'qwen-audio-3.1-tts-flash' })
  })

  it('填写新 API Key 时单独保存且不出现在返回/配置里；不同凭据按所属音色使用', async () => {
    const dataDir = fixture(false)
    const { send, seen } = fakeBailian()
    const manager = new CloudVoiceManager(dataDir, { send })
    expect(manager.credentials()).toEqual({ available: false, apiBase: undefined })
    await expect(manager.importVoice(body())).rejects.toMatchObject({ code: 'no-key' })
    const imported = await manager.importVoice(body({ apiKey: 'new-secret-key', apiBase: 'https://dashscope.aliyuncs.com' }))
    expect(seen[0]).toMatchObject({ url: 'https://dashscope.aliyuncs.com/api/v1/services/audio/tts/SpeechSynthesizer', auth: 'Bearer new-secret-key' })
    expect(JSON.stringify(manager.views())).not.toContain('new-secret-key')
    expect(JSON.parse(readFileSync(join(dataDir, 'cloud-voices.json'), 'utf8'))[0]).toMatchObject({ keySource: 'stored', apiBase: 'https://dashscope.aliyuncs.com/api/v1' })
    expect(JSON.parse(readFileSync(join(dataDir, 'cloud-secrets.json'), 'utf8'))).toEqual({ [imported.voice.id]: 'new-secret-key' })
    expect(JSON.parse(readFileSync(join(dataDir, 'cloud-secrets.json'), 'utf8'))[imported.voice.id]).toBe('new-secret-key')
  })

  it('试听/朗读走本地缓存；删除后清除配置、凭据和缓存', async () => {
    const dataDir = fixture(true)
    const { send, seen } = fakeBailian()
    const manager = new CloudVoiceManager(dataDir, { send })
    const imported = await manager.importVoice(body({ apiKey: 'voice-key' }))
    const id = imported.voice.id
    const before = seen.length
    const audio = await manager.speak(id, '你好呀')
    expect(audio.subarray(0, 4).toString('latin1')).toBe('RIFF')
    expect(seen.length).toBe(before + 2)
    expect(seen[before]).toMatchObject({ auth: 'Bearer voice-key', body: { input: { voice: 'qwen-audio-3.1-tts-flash-myvoice-123456', text: '你好呀' } } })
    await manager.speak(id, '你好呀')
    expect(seen.length).toBe(before + 2)
    await expect(manager.speak('c-00000000', '你好')).rejects.toMatchObject({ code: 'not-found' })
    manager.removeVoice(id)
    expect(manager.views()).toEqual([])
    expect(JSON.parse(readFileSync(join(dataDir, 'cloud-secrets.json'), 'utf8'))).toEqual({})
    await expect(manager.speak(id, '你好')).rejects.toMatchObject({ code: 'not-found' })
    expect(() => manager.removeVoice(id)).toThrow(CloudVoiceError)
  })

  it('校验名称/音色 ID/模型/API 地址；失败不保存；百炼错误翻成明确代号', async () => {
    const dataDir = fixture(true)
    const { send } = fakeBailian()
    const manager = new CloudVoiceManager(dataDir, { send })
    await expect(manager.importVoice(body({ name: '  ' }))).rejects.toMatchObject({ code: 'invalid-input' })
    await expect(manager.importVoice(body({ cloudVoiceId: 'bad/../id' }))).rejects.toMatchObject({ code: 'invalid-input' })
    await expect(manager.importVoice(body({ model: 'Not A Model' }))).rejects.toMatchObject({ code: 'invalid-input' })
    await expect(manager.importVoice(body({ apiBase: 'https://evil.example.com/api/v1' }))).rejects.toMatchObject({ code: 'invalid-input' })
    expect(normalizeBailianBase('https://dashscope.aliyuncs.com')).toBe('https://dashscope.aliyuncs.com/api/v1')
    expect(normalizeBailianBase('https://ws-a.cn-beijing.maas.aliyuncs.com/api/v1/')).toBe('https://ws-a.cn-beijing.maas.aliyuncs.com/api/v1')
    expect(() => normalizeBailianBase('http://dashscope.aliyuncs.com')).toThrow(CloudVoiceError)

    const unauthorized = new CloudVoiceManager(fixture(true), { send: fakeBailian({ fail: () => new Response(JSON.stringify({ message: 'Invalid API-key' }), { status: 401 }) }).send })
    await expect(unauthorized.importVoice(body())).rejects.toMatchObject({ code: 'no-account' })
    expect(unauthorized.views()).toEqual([])
    const noMoney = new CloudVoiceManager(fixture(true), { send: fakeBailian({ fail: () => new Response(JSON.stringify({ message: 'Arrearage: account balance is insufficient' }), { status: 400 }) }).send })
    await expect(noMoney.importVoice(body())).rejects.toMatchObject({ code: 'no-balance' })
    const busy = new CloudVoiceManager(fixture(true), { send: fakeBailian({ fail: () => new Response('busy', { status: 429 }) }).send })
    await expect(busy.importVoice(body())).rejects.toMatchObject({ code: 'busy' })
    const badAudio = new CloudVoiceManager(fixture(true), { send: vi.fn<typeof fetch>(async (input) => String(input).includes('SpeechSynthesizer') ? new Response(JSON.stringify({ output: { audio: { url: 'https://audio.example/result.wav' } } })) : new Response('not wav')) })
    await expect(badAudio.importVoice(body())).rejects.toMatchObject({ code: 'failed' })
    expect(badAudio.views()).toEqual([])
  })
})

describe('云端音色导入的 HTTP 路由', () => {
  async function call(handler: ReturnType<typeof createVoiceHandler>, method: string, path: string, payload?: unknown) {
    const req = Object.assign(Readable.from(payload === undefined ? [] : [Buffer.from(JSON.stringify(payload))]), { method, url: `${VOICE_PREFIX}${path}`, headers: {} })
    const res = { statusCode: 200, headers: {} as Record<string, string>, chunks: [] as Buffer[], setHeader(name: string, value: string) { this.headers[name.toLowerCase()] = value }, end(value?: unknown) { if (value !== undefined) this.chunks.push(Buffer.isBuffer(value) ? value : Buffer.from(String(value))) } }
    await handler(req as unknown as IncomingMessage, res as unknown as ServerResponse, {})
    return { status: res.statusCode, body: Buffer.concat(res.chunks) }
  }

  it('POST /cloud-voices/import 保存并返回试听、GET /gateway 合并列表、朗读可用、DELETE 删除', async () => {
    const dataDir = fixture(true)
    const { send } = fakeBailian()
    const manager = new CloudVoiceManager(dataDir, { send })
    const dir = await mkdtemp(join(tmpdir(), 'cloud-voice-http-'))
    dirs.push(dir)
    const speech = new Speech({ ready: async () => false, key: async () => undefined }, vi.fn() as unknown as typeof fetch, dir, 0)
    const gatewaySpeak = vi.fn(async () => wav())
    const handler = createVoiceHandler(speech, undefined, {
      health: async () => ({ online: true, provider: 'bailian', model: 'qwen-audio-3.1-tts-flash', voiceId: 'sweetheart', displayName: '甜心少女', cloudVoiceId: 'gw-voice-id', mode: 'bailian' }),
      voices: async () => [{ id: 'sweetheart', name: '甜心少女', ready: true, provider: 'bailian', mode: 'bailian' }],
      speak: gatewaySpeak,
    }, undefined, manager)
    const imported = await call(handler, 'POST', '/cloud-voices/import', body())
    expect(imported.status).toBe(200)
    const importedJson = JSON.parse(imported.body.toString()) as { voice: { id: string; source: string; name: string }; audioBase64: string }
    expect(importedJson.voice).toMatchObject({ source: 'imported', name: '我的云端声音' })
    expect(importedJson.audioBase64.length).toBeGreaterThan(40)
    const catalog = JSON.parse((await call(handler, 'GET', '/gateway')).body.toString()) as { online: boolean; credentials: { available: boolean }; voices: { id: string; source: string }[] }
    expect(catalog.online).toBe(true)
    expect(catalog.credentials).toMatchObject({ available: true })
    expect(catalog.voices.map((voice) => `${voice.source}:${voice.id}`)).toEqual(['gateway:sweetheart', `imported:${importedJson.voice.id}`])
    const importedSpeak = await call(handler, 'POST', '/speak', { text: '导入后的朗读', voice: `bailian:${importedJson.voice.id}` })
    expect(importedSpeak.status).toBe(200)
    expect(importedSpeak.body.subarray(0, 4).toString('latin1')).toBe('RIFF')
    expect(gatewaySpeak).not.toHaveBeenCalled()
    const dup = await call(handler, 'POST', '/cloud-voices/import', body())
    expect(dup.status).toBe(409)
    const unauthorized = await call(handler, 'POST', '/cloud-voices/import', body({ cloudVoiceId: 'qwen-audio-3.1-tts-flash-other-123456', apiKey: 'bad', apiBase: 'http://evil' }))
    expect(unauthorized.status).toBe(400)
    const deleted = await call(handler, 'DELETE', `/cloud-voices/${importedJson.voice.id}`)
    expect(deleted.status).toBe(200)
    expect((await call(handler, 'DELETE', `/cloud-voices/${importedJson.voice.id}`)).status).toBe(404)
    const after = JSON.parse((await call(handler, 'GET', '/gateway')).body.toString()) as { voices: { id: string; source: string }[] }
    expect(after.voices.map((voice) => `${voice.source}:${voice.id}`)).toEqual(['gateway:sweetheart'])
  })
})
