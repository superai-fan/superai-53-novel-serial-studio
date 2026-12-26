export const BRIDGE_URL = 'http://127.0.0.1:8787'
export type BridgeJobType = 'outline_200' | 'consistency_audit' | 'chapter_continue' | 'chapter_polish' | 'export_bundle'
export type BridgeJob = { id: string; type: BridgeJobType; status: 'queued' | 'running' | 'completed' | 'failed' | 'cancelled'; progress: number; result?: { output: string }; error?: string }
export type BridgeEvent = { type: 'progress'; progress: number; message: string } | { type: 'log'; message: string } | { type: 'complete'; job: BridgeJob } | { type: 'error'; message: string }
const request = async <T>(path: string, init?: RequestInit, base = BRIDGE_URL): Promise<T> => {
  const response = await fetch(`${base}${path}`, { ...init, headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) } })
  if (!response.ok) throw new Error(`Bridge request failed (${response.status})`)
  return response.json() as Promise<T>
}
export const bridgeHealth = (base = BRIDGE_URL) => request<{ status: 'ok'; mode: 'mock' | 'proxy'; uptimeSec: number; queueDepth: number }>('/api/health', undefined, base)
export const createBridgeJob = (type: BridgeJobType, input: Record<string, unknown> = {}, base = BRIDGE_URL) => request<BridgeJob>('/api/jobs', { method: 'POST', body: JSON.stringify({ type, input }) }, base)
export const cancelBridgeJob = (id: string, base = BRIDGE_URL) => request<BridgeJob>(`/api/jobs/${encodeURIComponent(id)}/cancel`, { method: 'POST' }, base)
export function subscribeBridgeJob(id: string, onEvent: (event: BridgeEvent) => void, base = BRIDGE_URL) {
  const source = new EventSource(`${base}/api/jobs/${encodeURIComponent(id)}/events`)
  const parse = (event: MessageEvent) => { try { onEvent(JSON.parse(event.data) as BridgeEvent) } catch { /* ignore malformed event */ } }
  for (const name of ['progress', 'log', 'complete', 'error']) source.addEventListener(name, parse)
  return () => source.close()
}
