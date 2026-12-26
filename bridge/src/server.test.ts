import { afterEach, describe, expect, it } from 'vitest'
import { createBridgeServer } from './server.js'

const open = async () => {
  const app = createBridgeServer({ port: 0 })
  const address = await app.listen()
  const base = `http://127.0.0.1:${address.port}`
  return { app, base }
}
const request = (base: string, path: string, init?: RequestInit) => fetch(`${base}${path}`, { ...init, headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) } })
let close: (() => Promise<void>) | undefined

afterEach(async () => { await close?.(); close = undefined })

describe('bridge HTTP contract', () => {
  it('reports mock health, CORS headers, malformed payloads, and preset CRUD', async () => {
    const opened = await open(); close = opened.app.close
    const health = await request(opened.base, '/api/health')
    expect(health.status).toBe(200)
    expect(health.headers.get('access-control-allow-origin')).toBe('*')
    expect(await health.json()).toMatchObject({ status: 'ok', mode: 'mock', queueDepth: 0 })
    const malformed = await request(opened.base, '/api/presets', { method: 'POST', body: '{bad json' })
    expect(malformed.status).toBe(400)
    const invalid = await request(opened.base, '/api/presets', { method: 'POST', body: JSON.stringify({}) })
    expect(invalid.status).toBe(400)
    expect((await request(opened.base, '/api/presets/unknown', { method: 'DELETE' })).status).toBe(404)
    const created = await request(opened.base, '/api/presets', { method: 'POST', body: JSON.stringify({ name: 'Cinematic', genre: 'fantasy', style: 'lean' }) })
    expect(created.status).toBe(201)
    const preset = await created.json() as { id: string }
    expect((await (await request(opened.base, '/api/presets')).json()).length).toBe(1)
    expect((await request(opened.base, `/api/presets/${preset.id}`, { method: 'DELETE' })).status).toBe(200)
    expect((await request(opened.base, `/api/presets/${preset.id}`, { method: 'DELETE' })).status).toBe(404)
  })

  it('rejects malformed batch JSON and empty and invalid batches, then creates valid jobs', async () => {
    const malformedOpened = await open(); close = malformedOpened.app.close
    expect((await request(malformedOpened.base, '/api/batch', { method: 'POST', body: '{bad json' })).status).toBe(400)
    await malformedOpened.app.close(); close = undefined

    const opened = await open(); close = opened.app.close
    for (const body of [{ jobs: [] }, { jobs: [{ type: 'nope' }] }, {}]) {
      expect((await request(opened.base, '/api/batch', { method: 'POST', body: JSON.stringify(body) })).status).toBe(400)
    }
    const response = await request(opened.base, '/api/batch', { method: 'POST', body: JSON.stringify({ jobs: [{ type: 'chapter_continue', input: { chapter: 6 } }, { type: 'chapter_polish' }] }) })
    expect(response.status).toBe(201)
    expect((await response.json()).jobIds).toHaveLength(2)
  })

  it('rejects malformed and unknown job requests', async () => {
    const opened = await open(); close = opened.app.close
    expect((await request(opened.base, '/api/jobs', { method: 'POST', body: '{bad json' })).status).toBe(400)
    expect((await request(opened.base, '/api/jobs', { method: 'POST', body: JSON.stringify({ type: 'unknown' }) })).status).toBe(400)
    expect((await request(opened.base, '/api/jobs/no-such-job')).status).toBe(404)
    expect((await request(opened.base, '/api/jobs/no-such-job/events')).status).toBe(404)
    expect((await request(opened.base, '/api/jobs/no-such-job/cancel', { method: 'POST' })).status).toBe(404)
  })

  it('streams SSE progress and completion, and supports cancellation and disconnect cleanup', async () => {
    const opened = await open(); close = opened.app.close
    const created = await request(opened.base, '/api/jobs', { method: 'POST', body: JSON.stringify({ type: 'chapter_continue' }) })
    const job = await created.json() as { id: string }
    const stream = await request(opened.base, `/api/jobs/${job.id}/events`)
    expect(stream.headers.get('content-type')).toContain('text/event-stream')
    const text = await stream.text()
    expect(text).toContain('event: progress')
    expect(text).toContain('event: complete')
    expect(text).toContain('"status":"completed"')

    const second = await request(opened.base, '/api/jobs', { method: 'POST', body: JSON.stringify({ type: 'outline_200' }) })
    const secondJob = await second.json() as { id: string }
    const disconnected = await request(opened.base, `/api/jobs/${secondJob.id}/events`)
    expect(opened.app.queue.listenerCount(secondJob.id)).toBe(1)
    disconnected.body?.cancel()
    await new Promise((resolve) => setTimeout(resolve, 10))
    expect(opened.app.queue.listenerCount(secondJob.id)).toBe(0)
    const cancelled = await request(opened.base, `/api/jobs/${secondJob.id}/cancel`, { method: 'POST' })
    expect((await cancelled.json()).status).toBe('cancelled')
    expect((await request(opened.base, `/api/jobs/${secondJob.id}`)).status).toBe(200)
  })
})
