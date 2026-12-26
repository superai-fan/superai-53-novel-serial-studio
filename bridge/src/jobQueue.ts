import { randomUUID } from 'node:crypto'
import type { Job, JobCreate, JobEvent } from './types.js'
import type { UpstreamAdapter } from './upstreamAdapter.js'

type Listener = (event: JobEvent) => void
export class JobQueue {
  private readonly jobs = new Map<string, Job>()
  private readonly listeners = new Map<string, Set<Listener>>()
  private readonly timers = new Map<string, ReturnType<typeof setTimeout>>()
  constructor(private readonly upstream: UpstreamAdapter) {}
  list() { return [...this.jobs.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt)) }
  get(id: string) { return this.jobs.get(id) }
  depth() { return [...this.jobs.values()].filter((j) => j.status === 'queued' || j.status === 'running').length }
  listenerCount(id: string) { return this.listeners.get(id)?.size ?? 0 }
  enqueue(input: JobCreate): Job {
    const now = new Date().toISOString()
    const job: Job = { id: randomUUID(), type: input.type, input: input.input ?? {}, status: 'queued', progress: 0, createdAt: now, updatedAt: now }
    this.jobs.set(job.id, job)
    queueMicrotask(() => void this.process(job.id))
    return job
  }
  cancel(id: string) {
    const job = this.jobs.get(id)
    if (!job || job.status === 'completed' || job.status === 'failed' || job.status === 'cancelled') return job
    job.status = 'cancelled'; job.updatedAt = new Date().toISOString()
    const timer = this.timers.get(id); if (timer) clearTimeout(timer)
    this.emit(id, { type: 'log', message: 'Job cancelled.' }); this.emit(id, { type: 'complete', job: { ...job } })
    return job
  }
  subscribe(id: string, listener: Listener) {
    const set = this.listeners.get(id) ?? new Set<Listener>(); set.add(listener); this.listeners.set(id, set)
    return () => { set.delete(listener); if (!set.size) this.listeners.delete(id) }
  }
  private emit(id: string, event: JobEvent) { this.listeners.get(id)?.forEach((listener) => listener(event)) }
  private update(job: Job, progress: number, message: string) {
    job.progress = progress; job.updatedAt = new Date().toISOString(); this.emit(job.id, { type: 'progress', progress, message })
  }
  private async process(id: string) {
    const job = this.jobs.get(id); if (!job || job.status === 'cancelled') return
    job.status = 'running'; job.updatedAt = new Date().toISOString(); this.emit(id, { type: 'log', message: `Started ${job.type}.` })
    try {
      for (const progress of [15, 40, 70]) {
        await new Promise<void>((resolve) => { this.timers.set(id, setTimeout(resolve, 18)) })
        this.timers.delete(id)
        const current = this.jobs.get(id); if (!current || current.status === 'cancelled') return
        this.update(current, progress, progress < 70 ? 'Processing input.' : 'Finalizing output.')
      }
      const result = await this.upstream.generate({ type: job.type, input: job.input })
      const current = this.jobs.get(id); if (!current || current.status === 'cancelled') return
      current.result = result; current.status = 'completed'; this.update(current, 100, 'Completed.')
      this.emit(id, { type: 'complete', job: { ...current } })
    } catch (error) {
      const current = this.jobs.get(id); if (!current || current.status === 'cancelled') return
      current.status = 'failed'; current.error = error instanceof Error ? error.message : 'upstream error'; current.updatedAt = new Date().toISOString()
      this.emit(id, { type: 'error', message: current.error }); this.emit(id, { type: 'complete', job: { ...current } })
    }
  }
}
