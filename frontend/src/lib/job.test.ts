import { expect, test } from 'vitest'
import { filesOf, initialJob, onEvent, type JobState } from './job'
import type { ApiEvent } from './sse'

const play = (start: JobState, events: ApiEvent[]) => events.reduce(onEvent, start)

test('planning ticks the safety and plan tasks, then shows the plan', () => {
  const s = play({ ...initialJob, phase: 'planning' }, [
    { type: 'tasks', tasks: [{ id: 'safety', label: 'Safety check', status: 'pending' }] },
    { type: 'task', id: 'safety', status: 'done' },
    { type: 'plan', job_id: 'j1', plan: { steps: [], final_output: 'x', summary: 's' }, recommended: 'single' },
  ])
  expect(s.planTasks[0].status).toBe('done')
  expect([s.phase, s.jobId, s.recommended]).toEqual(['plan', 'j1', 'single'])
})

test('a blocked request stops with the reasons', () => {
  const s = play({ ...initialJob, phase: 'planning' }, [{ type: 'blocked', layer: 'guard', reasons: ['no'] }])
  expect([s.phase, s.reasons]).toEqual(['blocked', ['no']])
})

test('a run streams the file, tracks which file is being written, then finishes', () => {
  const s = play({ ...initialJob, phase: 'running' }, [
    { type: 'tasks', tasks: [{ id: 'write:SKILL.md', label: 'Write skill', status: 'pending' }] },
    { type: 'task', id: 'write:SKILL.md', status: 'running' },
    { type: 'token', channel: 'draft', text: '{"path":"SKILL.md","content":"---\\nname' },
    { type: 'token', channel: 'text', text: 'thinking out loud' },
  ])
  expect(s.writing).toBe('SKILL.md')
  expect(filesOf(s)).toEqual({ 'SKILL.md': '---\nname' })
  const done = onEvent(s, { type: 'result', ok: true, filename: 'x.md' })
  expect([done.phase, done.writing, done.result?.ok]).toEqual(['done', null, true])
})

test('a stopped run keeps the API message', () => {
  const s = onEvent({ ...initialJob, phase: 'running' }, { type: 'error', message: 'The job stopped. Resume it.' })
  expect([s.phase, s.message]).toEqual(['stopped', 'The job stopped. Resume it.'])
})
