/** 原本的云端音色：本机 127.0.0.1:59765 百炼网关的健康检查与转发，以及旧的 `bailian:sweetheart` 路由。 */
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
  it('先查 /health；在线时返回 provider / model，离线或超时归为 offline', async () => {
    const send = vi.fn<typeof fetch>(async (url) => {
      expect(String(url)).toBe('http://127.0.0.1:59765/health')
      return new Response(JSON.stringify({ ok: true, provider: 'bailian', model: 'qwen-audio-3.1-tts-flash', display_name: '甜心少女' }), { status: 200 })
    })
    const gateway = new BailianGateway({ baseUrl: 'http://127.0.0.1:59765/', send })
    expect(await gateway.health()).toMatchObject({ online: true, provider: 'bailian', model: 'qwen-audio-3.1-tts-flash', displayName: '甜心少女' })
    const offline = new BailianGateway({ send: vi.fn<typeof fetch>(async () => { throw new TypeError('fetch failed') }) })
    expect(await offline.health()).toEqual({ online: false })
    const notReady = new BailianGateway({ send: vi.fn<typeof fetch>(async () => new Response(JSON.stringify({ ok: false }), { status: 200 })) })
    expect((await notReady.health()).online).toBe(false)
    expect((await new BailianGateway({ send: vi.fn<typeof fetch>(async () => new Response('no', { status: 503 })) }).health()).online).toBe(false)
  })

  it('合成只 POST 文本到 /speak，校验回来的是 WAV；网关报错或回的不是音频就抛 bailian', async () => {
    const send = vi.fn<typeof fetch>(async (url, init) => {
      expect(String(url)).toBe('http://127.0.0.1:59765/speak')
      expect(init?.method).toBe('POST')
      expect(JSON.parse(String(init?.body))).toEqual({ text: '你好' })
      return new Response(new Uint8Array(wav()), { status: 200 })
    })
    const gateway = new BailianGateway({ send })
    const audio = await gateway.speak('你好')
    expect(audio.subarray(0, 4).toString('latin1')).toBe('RIFF')
    for (const reply of [async () => new Response('bad', { status: 502 }), async () => new Response('not wav', { status: 200 }), async () => { throw new TypeError('offline') }] as (typeof fetch)[]) {
      const broken = new BailianGateway({ send: vi.fn<typeof fetch>(reply) })
      await expect(broken.speak('你好')).rejects.toBeInstanceOf(BailianGatewayError)
      await expect(broken.speak('你好')).rejects.toMatchObject({ code: 'bailian' })
    }
  })
})

describe('云端音色的宿主路由', () => {
  async function speak(handler: ReturnType<typeof createVoiceHandler>, path: string, body?: unknown) {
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

  it('GET /gateway 报告网关是否在线；POST /speak 接受 bailian:sweetheart 并转发 WAV', async () => {
    const speech = await makeSpeech()
    const speakMock = vi.fn(async () => wav())
    const gateway = {
      health: vi.fn(async () => ({ online: true, provider: 'bailian', model: 'qwen-audio-3.1-tts-flash' })),
      speak: speakMock,
    }
    const handler = createVoiceHandler(speech, undefined, gateway)
    const health = await speak(handler, '/gateway')
    expect(health.status).toBe(200)
    expect(JSON.parse(health.body.toString())).toEqual({ ok: true, online: true, provider: 'bailian', model: 'qwen-audio-3.1-tts-flash' })
    const ok = await speak(handler, '/speak', { text: '你好', voice: 'bailian:sweetheart' })
    expect(ok.status).toBe(200)
    expect(ok.headers['content-type']).toBe('audio/wav')
    expect(ok.headers['x-voice-id']).toBe('bailian:sweetheart')
    expect(ok.body.subarray(0, 4).toString('latin1')).toBe('RIFF')
    expect(speakMock).toHaveBeenCalledWith('你好')
  })

  it('网关报错或没有网关时返回 502 bailian；不是已知云端音色的值仍是 400', async () => {
    const speech = await makeSpeech()
    const failing = createVoiceHandler(speech, undefined, { health: async () => ({ online: false }), speak: async () => { throw new BailianGatewayError() } })
    const down = await speak(failing, '/speak', { text: '你好', voice: 'bailian:sweetheart' })
    expect([down.status, JSON.parse(down.body.toString()).error.code]).toEqual([502, 'bailian'])
    const none = createVoiceHandler(speech)
    const missing = await speak(none, '/speak', { text: '你好', voice: 'bailian:sweetheart' })
    expect([missing.status, JSON.parse(missing.body.toString()).error.code]).toEqual([502, 'bailian'])
    expect(JSON.parse((await speak(none, '/gateway')).body.toString())).toEqual({ ok: true, online: false })
    expect((await speak(failing, '/speak', { text: '你好', voice: 'bailian:other' })).status).toBe(400)
    expect((await speak(failing, '/speak', { text: '你好', voice: 'deepseek:sweetheart' })).status).toBe(400)
  })
})
