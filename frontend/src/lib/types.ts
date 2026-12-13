// -------- Shapes the API sends (see api/routes.py and api/flow) --------
export type Kind = 'single' | 'workflow'
export type TaskStatus = 'pending' | 'running' | 'done' | 'failed' | 'skipped'
export type Task = { id: string; label: string; status: TaskStatus }

export type PlannedStep = { skill: string; purpose: string; external: boolean; existing: boolean }
export type Plan = { steps: PlannedStep[]; final_output: string; summary: string }

export type Issue = { rule: string; message: string; severity: 'error' | 'warning'; where: string }
export type Result = {
  ok: boolean
  filename?: string
  issues?: Issue[]
  seconds?: number
  stopped?: string
}

export type Quota = { used: number; limit: number; left: number | null; next_at: string | null }
export type Me = { user_id: string; role: 'admin' | 'user'; quota: Record<Kind, Quota> & { chat?: Quota } }

// -------- Chat (POST /api/chat): talk until the task is clear, then plan it --------
export type ChatLine = { role: 'user' | 'assistant'; content: string }
export type ChatAnswer =
  | { type: 'reply'; reply: string; ready: boolean; task: string }
  | { type: 'blocked'; layer: string; reasons: string[] }

export type Generation = { id: string; kind: Kind; name: string; created_at: string; user_id: string }
export type Flagged = {
  id: number
  layer: string
  reasons: string[]
  request_start: string
  created_at: string
}
