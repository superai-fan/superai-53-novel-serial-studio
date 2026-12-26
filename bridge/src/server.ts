import http from 'node:http'
import type { AddressInfo } from 'node:net'
import { URL } from 'node:url'
import { JobQueue } from './jobQueue.js'
import { createUpstreamAdapter } from './upstreamAdapter.js'
import { isJobType, isRecord, type JobCreate, type Preset } from './types.js'

export type BridgeOptions = { port?: number; host?: string }
const startedAt = Date.now()
const json = (res: http.ServerResponse, status: number, value: unknown) => { res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': '*' }); res.end(JSON.stringify(value)) }
const readBody = async (req: http.IncomingMessage) => { let text = ''; for await (const chunk of req) text += chunk; if (!text) return undefined; try { return JSON.parse(text) as unknown } catch { throw new Error('invalid JSON') } }
const validCreate = (value: unknown): value is JobCreate => isRecord(value) && isJobType(value.type) && (value.input === undefined || isRecord(value.input))
const presetValid = (value: unknown) => isRecord(value) && typeof value.name === 'string' && value.name.trim().length > 0 && value.name.length <= 120 && typeof value.genre === 'string' && typeof value.style === 'string'

export function createBridgeServer(options: BridgeOptions = {}) {
  const upstream = createUpstreamAdapter()
  const queue = new JobQueue(upstream)
  const presets = new Map<string, Preset>()
  let presetNumber = 0
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`)
    const path = url.pathname
    const method = req.method ?? 'GET'
    if (method === 'OPTIONS') { res.writeHead(204, { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET,POST,DELETE,OPTIONS', 'access-control-allow-headers': 'content-type' }); return res.end() }
    try {
      if (method === 'GET' && path === '/api/health') return json(res, 200, { status: 'ok', mode: upstream.mode, uptimeSec: Math.floor((Date.now() - startedAt) / 1000), queueDepth: queue.depth() })
      if (method === 'GET' && path === '/api/presets') return json(res, 200, [...presets.values()])
      if (method === 'POST' && path === '/api/presets') {
        const body = await readBody(req); if (!presetValid(body)) return json(res, 400, { error: 'invalid preset payload' })
        const presetBody = body as { name: string; genre: string; style: string }
        const preset: Preset = { id: `preset-${++presetNumber}`, name: presetBody.name.trim(), genre: presetBody.genre, style: presetBody.style, createdAt: new Date().toISOString() }
        presets.set(preset.id, preset); return json(res, 201, preset)
      }
      const presetMatch = path.match(/^\/api\/presets\/([^/]+)$/)
      if (method === 'DELETE' && presetMatch) { if (!presets.delete(presetMatch[1])) return json(res, 404, { error: 'preset not found' }); return json(res, 200, { ok: true }) }
      if (method === 'GET' && path === '/api/jobs') return json(res, 200, queue.list())
      const jobMatch = path.match(/^\/api\/jobs\/([^/]+)$/)
      const eventMatch = path.match(/^\/api\/jobs\/([^/]+)\/events$/)
      if (method === 'GET' && eventMatch) {
        const job = queue.get(eventMatch[1]); if (!job) return json(res, 404, { error: 'job not found' })
        res.writeHead(200, { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-cache', connection: 'keep-alive', 'access-control-allow-origin': '*' })
        const send = (event: { type: string; [key: string]: unknown }) => res.write(`event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`)
        send({ type: 'progress', progress: job.progress, message: 'Connected.' })
        if (job.status === 'completed' || job.status === 'failed' || job.status === 'cancelled') { send({ type: 'complete', job }); return res.end() }
        const unsubscribe = queue.subscribe(job.id, (event) => { send(event as unknown as { type: string; [key: string]: unknown }); if (event.type === 'complete') { unsubscribe(); res.end() } })
        req.on('close', unsubscribe); return
      }
      if (method === 'GET' && jobMatch) { const job = queue.get(jobMatch[1]); return job ? json(res, 200, job) : json(res, 404, { error: 'job not found' }) }
      const cancelMatch = path.match(/^\/api\/jobs\/([^/]+)\/cancel$/)
      if (method === 'POST' && cancelMatch) { const job = queue.cancel(cancelMatch[1]); return job ? json(res, 200, job) : json(res, 404, { error: 'job not found' }) }
      if (method === 'POST' && path === '/api/jobs') {
        const body = await readBody(req); if (!validCreate(body)) return json(res, 400, { error: 'invalid job payload' }); return json(res, 201, queue.enqueue(body))
      }
      if (method === 'POST' && path === '/api/batch') {
        const body = await readBody(req); const raw = isRecord(body) ? (body.jobs ?? body.items) : undefined
        if (!Array.isArray(raw) || raw.length === 0 || raw.length > 200 || raw.some((item) => !validCreate(item))) return json(res, 400, { error: 'batch must contain 1-200 valid jobs' })
        const jobs = raw.map((item) => queue.enqueue(item as JobCreate)); return json(res, 201, { jobIds: jobs.map((job) => job.id), jobs })
      }
      return json(res, 404, { error: 'not found' })
    } catch (error) { return json(res, 400, { error: error instanceof Error ? error.message : 'bad request' }) }
  })
  return { server, queue, listen: () => new Promise<AddressInfo>((resolve) => server.listen(options.port ?? 8787, options.host ?? '127.0.0.1', () => resolve(server.address() as AddressInfo))), close: () => new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve())) }
}

if (process.argv[1]?.endsWith('/server.js')) createBridgeServer().listen().then((address) => console.log(`Bridge listening on http://${address.address}:${address.port}`))
