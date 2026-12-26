export const jobTypes = ['outline_200', 'consistency_audit', 'chapter_continue', 'chapter_polish', 'export_bundle'] as const
export type JobType = (typeof jobTypes)[number]
export type JobStatus = 'queued' | 'running' | 'completed' | 'failed' | 'cancelled'
export type JobInput = Record<string, unknown>
export type JobCreate = { type: JobType; input?: JobInput }
export type Preset = { id: string; name: string; genre: string; style: string; createdAt: string }
export type Job = {
  id: string; type: JobType; input: JobInput; status: JobStatus; progress: number
  createdAt: string; updatedAt: string; result?: { output: string }; error?: string
}
export type Health = { status: 'ok'; mode: 'mock' | 'proxy'; uptimeSec: number; queueDepth: number }
export type JobEvent =
  | { type: 'progress'; progress: number; message: string }
  | { type: 'log'; message: string }
  | { type: 'complete'; job: Job }
  | { type: 'error'; message: string }
export function isJobType(value: unknown): value is JobType {
  return typeof value === 'string' && (jobTypes as readonly string[]).includes(value)
}
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
