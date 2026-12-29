/** 原本的云端音色：本机 127.0.0.1:59765 百炼网关的健康检查、音色目录与转发，以及云端音色路由。 */
import { mkdtemp, rm } from 'node:fs/promises'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { BailianGateway, BailianGatewayError } from '../../src/host/lecture/bailian-gateway.js'
import { createVoiceHandler, Speech, VOICE_PREFIX } from '../../src/host/lecture/speech.js'

function wav(samples = 400): Buffer {
  const buf = Buffer.alloc(44 + samples * 2)
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + samples * 2, 4); buf.write('WAVE', 8); buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(24_000, 24); buf.writeUInt32LE(48_000, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(samples * 2, 40)
  return buf
}

const dirs: string[] = []
afterEach(async () => { while (dirs.length) await rm(dirs.pop()!, { recursive: true, force: true }) })

describe('本机百炼网关客户端', () => {
  it('先查 /health；在线时返回 provider / model / 云端音色 ID，离线或超时归为 offline', async () => {
    const send = vi.fn<typeof fetch>(async (url) => {
      expect(String(url)).toBe('http://127.0.0.1:59765/health')
      return new Response(JSON.stringify({ ok: true, provider: 'bailian', model: 'qwen-audio-3.1-tts-flash', voice_id: 'sweetheart', display_name: '甜心少女', cloud_voice_id: 'qwen-audio-3.1-tts-flash-sweetheart-6e1d1c8145b24114823798c0d94f09e4', mode: 'bailian' }), { status: 200 })
    })
    const gateway = new BailianGateway({ baseUrl: 'http://127.0.0.1:59765/', send })
    expect(await gateway.health()).toMatchObject({ online: true, provider: 'bailian', model: 'qwen-audio-3.1-tts-flash', displayName: '甜心少女', voiceId: 'sweetheart', cloudVoiceId: 'qwen-audio-3.1-tts-flash-sweetheart-6e1d1c8145b24114823798c0d94f09e4' })
    const offline = new BailianGateway({ send: vi.fn<typeof fetch>(async () => { throw new TypeError('fetch failed') }) })
    expect(await offline.health()).toEqual({ online: false })
    const notReady = new BailianGateway({ send: vi.fn<typeof fetch>(async () => new Response(JSON.stringify({ ok: false }), { status: 200 })) })
    expect((await notReady.health()).online).toBe(false)
    expect((await new BailianGateway({ send: vi.fn<typeof fetch>(async () => new Response('no', { status: 503 })) }).health()).online).toBe(false)
  })

  it('/voices 列出网关提供的音色并过滤非法编号；不可用时返回空数组', async () => {
    const send = vi.fn<typeof fetch>(async (url) => {
      expect(String(url)).toBe('http://127.0.0.1:59765/voices')
      return new Response(JSON.stringify({ ok: true, voices: [
        { id: 'sweetheart', display_name: '甜心少女', ready: true, provider: 'bailian', mode: 'bailian' },
        { id: 'second-voice', display_name: '第二个声音', ready: false, provider: 'bailian' },
        { id: '../../etc', display_name: 'bad', ready: true },
        { id: 'x' },
      ] }), { status: 200 })
    })
    const gateway = new BailianGateway({ send })
    expect(await gateway.voices()).toEqual([
      { id: 'sweetheart', name: '甜心少女', ready: true, provider: 'bailian', mode: 'bailian', cloudVoiceId: undefined },
      { id: 'second-voice', name: '第二个声音', ready: false, provider: 'bailian', mode: undefined, cloudVoiceId: undefined },
    ])
    expect(await new BailianGateway({ send: vi.fn<typeof fetch>(async () => { throw new TypeError('down') }) }).voices()).toEqual([])
    expect(await new BailianGateway({ send: vi.fn<typeof fetch>(async () => new Response('no', { status: 503 })) }).voices()).toEqual([])
    expect(await new BailianGateway({ send: vi.fn<typeof fetch>(async () => new Response(JSON.stringify({ ok: true }), { status: 200 })) }).voices()).toEqual([])
  })

  it('合成只 POST 文本和音色编号到 /speak，校验回来的是 WAV；网关报错或回的不是音频就抛 bailian', async () => {
    const seen: unknown[] = []
    const send = vi.fn<typeof fetch>(async (url, init) => {
      expect(String(url)).toBe('http://127.0.0.1:59765/speak')
      expect(init?.method).toBe('POST')
      seen.push(JSON.parse(String(init?.body)))
      return new Response(new Uint8Array(wav()), { status: 200 })
    })
    const gateway = new BailianGateway({ send })
    const audio = await gateway.speak('你好')
    expect(audio.subarray(0, 4).toString('latin1')).toBe('RIFF')
    await gateway.speak('第二句', 'second-voice')
    expect(seen).toEqual([{ text: '你好', voice: 'sweetheart' }, { text: '第二句', voice: 'second-voice' }])
    for (const reply of [async () => new Response('bad', { status: 502 }), async () => new Response('not wav', { status: 200 }), async () => { throw new TypeError('offline') }] as (typeof fetch)[]) {
      const broken = new BailianGateway({ send: vi.fn<typeof fetch>(reply) })
      await expect(broken.speak('你好')).rejects.toBeInstanceOf(BailianGatewayError)
      await expect(broken.speak('你好')).rejects.toMatchObject({ code: 'bailian' })
    }
  })
})

describe('云端音色的宿主路由', () => {
  async function call(handler: ReturnType<typeof createVoiceHandler>, path: string, body?: unknown) {
    const req = Object.assign(Readable.from(body === undefined ? [] : [Buffer.from(JSON.stringify(body))]), { method: body === undefined ? 'GET' : 'POST', url: `${VOICE_PREFIX}${path}`, headers: {} })
    const res = { statusCode: 200, headers: {} as Record<string, string>, chunks: [] as Buffer[], setHeader(name: string, value: string) { this.headers[name.toLowerCase()] = value }, end(value?: unknown) { if (value !== undefined) this.chunks.push(Buffer.isBuffer(value) ? value : Buffer.from(String(value))) } }
    await handler(req as unknown as IncomingMessage, res as unknown as ServerResponse, {})
    return { status: res.statusCode, headers: res.headers, body: Buffer.concat(res.chunks) }
  }
  const makeSpeech = async () => {
    const dir = await mkdtemp(join(tmpdir(), 'bailian-voice-'))
    dirs.push(dir)
    return new Speech({ ready: async () => false, key: async () => undefined }, vi.fn() as unknown as typeof fetch, dir, 0)
  }
  const cloudId = 'qwen-audio-3.1-tts-flash-sweetheart-6e1d1c8145b24114823798c0d94f09e4'

  it('GET /gateway 返回网关状态与音色列表；POST /speak 接受 bailian:<id> 并把编号交给网关', async () => {
    const speech = await makeSpeech()
    const speakMock = vi.fn(async () => wav())
    const gateway = {
      health: vi.fn(async () => ({ online: true, provider: 'bailian', model: 'qwen-audio-3.1-tts-flash', voiceId: 'sweetheart', displayName: '甜心少女', cloudVoiceId: cloudId, mode: 'bailian' })),
      voices: vi.fn(async () => [{ id: 'sweetheart', name: '甜心少女', ready: true, provider: 'bailian', mode: 'bailian' }, { id: 'second-voice', name: '第二个声音', ready: true, provider: 'bailian', mode: 'bailian' }]),
      speak: speakMock,
    }
    const handler = createVoiceHandler(speech, undefined, gateway)
    const health = await call(handler, '/gateway')
    expect(health.status).toBe(200)
    expect(JSON.parse(health.body.toString())).toEqual({
      ok: true, online: true, provider: 'bailian', model: 'qwen-audio-3.1-tts-flash', cloudVoiceId: cloudId,
      credentials: { available: false },
      voices: [
        { id: 'sweetheart', name: '甜心少女', cloudVoiceId: cloudId, model: 'qwen-audio-3.1-tts-flash', provider: 'bailian', mode: 'bailian', source: 'gateway', ready: true },
        { id: 'second-voice', name: '第二个声音', cloudVoiceId: cloudId, model: 'qwen-audio-3.1-tts-flash', provider: 'bailian', mode: 'bailian', source: 'gateway', ready: true },
      ],
    })
    const ok = await call(handler, '/speak', { text: '你好', voice: 'bailian:sweetheart' })
    expect(ok.status).toBe(200)
    expect(ok.headers['content-type']).toBe('audio/wav')
    expect(ok.headers['x-voice-id']).toBe('bailian:sweetheart')
    expect(ok.body.subarray(0, 4).toString('latin1')).toBe('RIFF')
    expect(speakMock).toHaveBeenLastCalledWith('你好', 'sweetheart')
    const second = await call(handler, '/speak', { text: '第二句', voice: 'bailian:second-voice' })
    expect(second.status).toBe(200)
    expect(speakMock).toHaveBeenLastCalledWith('第二句', 'second-voice')
  })

  it('网关不提供 /voices 时，GET /gateway 退回 health 里的单音色信息', async () => {
    const speech = await makeSpeech()
    const handler = createVoiceHandler(speech, undefined, {
      health: async () => ({ online: true, provider: 'bailian', model: 'qwen-audio-3.1-tts-flash', voiceId: 'sweetheart', displayName: '甜心少女', cloudVoiceId: cloudId, mode: 'bailian' }),
      speak: async () => wav(),
    })
    expect(JSON.parse((await call(handler, '/gateway')).body.toString())).toMatchObject({
      ok: true, online: true, voices: [{ id: 'sweetheart', name: '甜心少女', ready: true, provider: 'bailian', mode: 'bailian', cloudVoiceId: cloudId }],
    })
  })

  it('网关报错或没有网关时返回 502 bailian；不是合法云端音色编号仍是 400', async () => {
    const speech = await makeSpeech()
    const failing = createVoiceHandler(speech, undefined, { health: async () => ({ online: false }), speak: async () => { throw new BailianGatewayError() } })
    const down = await call(failing, '/speak', { text: '你好', voice: 'bailian:sweetheart' })
    expect([down.status, JSON.parse(down.body.toString()).error.code]).toEqual([502, 'bailian'])
    const none = createVoiceHandler(speech)
    const missing = await call(none, '/speak', { text: '你好', voice: 'bailian:sweetheart' })
    expect([missing.status, JSON.parse(missing.body.toString()).error.code]).toEqual([502, 'bailian'])
    expect(JSON.parse((await call(none, '/gateway')).body.toString())).toEqual({ ok: true, online: false, voices: [], credentials: { available: false } })
    expect((await call(failing, '/speak', { text: '你好', voice: 'bailian:x' })).status).toBe(400)
    expect((await call(failing, '/speak', { text: '你好', voice: 'bailian:../x' })).status).toBe(400)
    expect((await call(failing, '/speak', { text: '你好', voice: 'deepseek:sweetheart' })).status).toBe(400)
  })

  it('POST /gateway/start 调用宿主提供的启动器，并在上线后返回音色列表', async () => {
    const speech = await makeSpeech()
    let up = false
    const starter = vi.fn(async () => { up = true; return true })
    const handler = createVoiceHandler(speech, undefined, {
      health: async () => up
        ? { online: true, provider: 'bailian', model: 'qwen-audio-3.1-tts-flash', voiceId: 'sweetheart', displayName: '甜心少女', cloudVoiceId: cloudId, mode: 'bailian' }
        : { online: false },
      speak: async () => wav(),
    }, starter)
    expect(JSON.parse((await call(handler, '/gateway')).body.toString())).toMatchObject({ online: false, voices: [] })
    const started = await call(handler, '/gateway/start', {})
    expect(started.status).toBe(200)
    expect(starter).toHaveBeenCalledTimes(1)
    expect(JSON.parse(started.body.toString())).toMatchObject({ online: true, voices: [{ id: 'sweetheart', name: '甜心少女', ready: true, cloudVoiceId: cloudId }] })
    const noStarter = createVoiceHandler(speech, undefined, { health: async () => ({ online: false }), speak: async () => wav() })
    expect(JSON.parse((await call(noStarter, '/gateway/start', {})).body.toString())).toMatchObject({ online: false, voices: [] })
  })
})
