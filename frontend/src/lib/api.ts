import { demoApi } from './demo'
import { ApiError } from './errors'
import { sseParser, type ApiEvent } from './sse'
import { DEMO, supabase } from './supabase'
import type { ChatAnswer, ChatLine, Flagged, Generation, Kind, Me } from './types'

async function call(path: string, init: RequestInit = {}): Promise<Response> {
  const { data } = await supabase().auth.getSession()
  const headers = new Headers(init.headers)
  if (data.session) headers.set('Authorization', `Bearer ${data.session.access_token}`)
  if (init.body) headers.set('Content-Type', 'application/json')
  let response: Response
  try {
    response = await fetch(path, { ...init, headers })
  } catch (error) {
    if (init.signal?.aborted) throw error // stopped on purpose
    throw new ApiError(0, "Can't reach Shorthand. Check your connection and try again.")
  }
  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    throw new ApiError(response.status, body.detail)
  }
  return response
}

const json = async <T,>(path: string): Promise<T> => (await call(path)).json()

async function stream(path: string, body: unknown, onEvent: (e: ApiEvent) => void, signal?: AbortSignal) {
  const response = await call(path, { method: 'POST', body: JSON.stringify(body), signal })
  const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader()
  const feed = sseParser(onEvent)
  for (;;) {
    const { value, done } = await reader.read()
    if (done) return
    feed(value)
  }
}

async function file(path: string): Promise<{ blob: Blob; filename: string }> {
  const response = await call(path)
  const name = /filename="([^"]+)"/.exec(response.headers.get('Content-Disposition') ?? '')
  return { blob: await response.blob(), filename: name?.[1] ?? 'download' }
}

// -------- The API, one function per endpoint --------
const realApi = {
  me: () => json<Me>('/api/me'),
  // jobId: the latest job, so the chat can answer questions about it (the server reads it itself).
  chat: async (messages: ChatLine[], signal?: AbortSignal, jobId?: string | null): Promise<ChatAnswer> =>
    (await call('/api/chat', { method: 'POST', body: JSON.stringify({ messages, job_id: jobId ?? null }), signal })).json(),
  generations: () => json<Generation[]>('/api/generations'),
  allGenerations: () => json<Generation[]>('/api/admin/generations'),
  flagged: () => json<Flagged[]>('/api/admin/flagged'),
  newJob: (request: string, pasted: Record<string, string>, onEvent: (e: ApiEvent) => void, signal?: AbortSignal) =>
    stream('/api/jobs', { request, pasted }, onEvent, signal),
  run: (jobId: string, kind: Kind, pasted: Record<string, string>, onEvent: (e: ApiEvent) => void) =>
    stream(`/api/jobs/${jobId}/run`, { kind, pasted }, onEvent),
  resume: (jobId: string, onEvent: (e: ApiEvent) => void) =>
    stream(`/api/jobs/${jobId}/resume`, {}, onEvent),
  jobFile: (jobId: string) => file(`/api/jobs/${jobId}/download`),
  generationFile: (id: string) => file(`/api/generations/${id}/download`),
}

export type Api = typeof realApi
export const api: Api = DEMO ? demoApi : realApi

/** Save a downloaded file through the browser's own download. */
export function save({ blob, filename }: { blob: Blob; filename: string }) {
  const url = URL.createObjectURL(blob)
  const link = Object.assign(document.createElement('a'), { href: url, download: filename })
  link.click()
  URL.revokeObjectURL(url)
}

export { ApiError }
