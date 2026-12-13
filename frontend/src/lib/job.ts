import { parseDrafts } from './drafts'
import type { ApiEvent } from './sse'
import type { Kind, Plan, Result, Task } from './types'

// -------- One job, from request to file: every stream event folds into this state --------
export type Phase = 'compose' | 'planning' | 'plan' | 'running' | 'done' | 'blocked' | 'stopped'

export type JobState = {
  phase: Phase
  planTasks: Task[] // safety check and plan
  runTasks: Task[] // writing, checking, packaging
  jobId: string | null
  plan: Plan | null
  recommended: Kind | null
  drafts: string // the raw "draft" channel; parseDrafts turns it into files
  writing: string | null // the file being written now
  reasons: string[] // why the safety check stopped it
  result: Result | null
  message: string // why it stopped, in the API's words
  nextAt: string | null // when a used-up quota frees up again
}

export const initialJob: JobState = {
  phase: 'compose',
  planTasks: [],
  runTasks: [],
  jobId: null,
  plan: null,
  recommended: null,
  drafts: '',
  writing: null,
  reasons: [],
  result: null,
  message: '',
  nextAt: null,
}

const setTask = (tasks: Task[], e: ApiEvent): Task[] =>
  tasks.map((t) => (t.id === e.id ? { ...t, status: e.status as Task['status'] } : t))

export function onEvent(state: JobState, e: ApiEvent): JobState {
  const planning = state.phase === 'planning'
  switch (e.type) {
    case 'tasks':
      return planning ? { ...state, planTasks: e.tasks as Task[] } : { ...state, runTasks: e.tasks as Task[] }
    case 'task': {
      const id = String(e.id)
      const writing = id.startsWith('write:') && e.status === 'running' ? id.slice(6) : state.writing
      return planning
        ? { ...state, planTasks: setTask(state.planTasks, e) }
        : { ...state, runTasks: setTask(state.runTasks, e), writing }
    }
    case 'token':
      return e.channel === 'draft' ? { ...state, drafts: state.drafts + String(e.text) } : state
    case 'blocked':
      return { ...state, phase: 'blocked', reasons: e.reasons as string[] }
    case 'plan':
      return {
        ...state,
        phase: 'plan',
        jobId: String(e.job_id),
        plan: e.plan as Plan,
        recommended: e.recommended as Kind,
      }
    case 'result':
      return { ...state, phase: 'done', writing: null, result: e as unknown as Result }
    case 'error':
      return { ...state, phase: 'stopped', writing: null, message: String(e.message) }
    default:
      return state
  }
}

/** The files written so far: the sheet shows one at a time. */
export const filesOf = (state: JobState) => parseDrafts(state.drafts)

/** The checklist: the job's real tasks. Before a run sends its own, its two stages wait in outline. */
export function stepsOf(job: JobState): Task[] {
  const wait = (id: string, label: string): Task => ({ id, label, status: 'pending' })
  const plan = job.planTasks.length ? job.planTasks : [wait('safety', 'Safety check'), wait('plan', 'Plan')]
  const run = job.runTasks.length ? job.runTasks.filter((t) => t.status !== 'skipped') : [wait('write', 'Write'), wait('check', 'Check the rules')]
  return [...plan, ...run]
}

/** How far the job is, 0 to 1, from its tasks: planning is the first 40%, writing the rest. */
export function progressOf(job: JobState): number {
  if (job.phase === 'done') return 1
  if (job.phase === 'compose') return 0
  const part = (tasks: Task[]) =>
    tasks.length ? tasks.reduce((n, t) => n + (t.status === 'done' || t.status === 'skipped' ? 1 : t.status === 'running' ? 0.5 : 0), 0) / tasks.length : 0
  return job.runTasks.length || job.phase === 'running' ? 0.4 + 0.6 * part(job.runTasks) : 0.4 * part(job.planTasks)
}
