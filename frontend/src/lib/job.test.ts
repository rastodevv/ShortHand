import type { Task } from './types'
import { describe, expect, it, test } from 'vitest'
import { filesOf, initialJob, onEvent, type JobState, progressOf, stepsOf } from './job'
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

describe('the checklist and the sky follow the real tasks', () => {
  const task = (id: string, status: Task['status']): Task => ({ id, label: id, status })

  it('shows the writing stages in outline until the run sends its own tasks', () => {
    expect(stepsOf(initialJob).map((t) => t.label)).toEqual(['Safety check', 'Plan', 'Write', 'Check the rules'])
    const run = { ...initialJob, planTasks: [task('safety', 'done')], runTasks: [task('write:SKILL.md', 'running'), task('fix', 'skipped')] }
    expect(stepsOf(run).map((t) => t.id)).toEqual(['safety', 'write:SKILL.md'])
  })

  it('never goes backwards from planning to writing, and ends at 1', () => {
    const planned = { ...initialJob, phase: 'plan' as const, planTasks: [task('safety', 'done'), task('plan', 'done')] }
    const started = { ...planned, phase: 'running' as const }
    const written = { ...started, runTasks: [task('write:SKILL.md', 'done'), task('validate', 'running')] }
    expect([initialJob, planned, started, written, { ...written, phase: 'done' as const }].map(progressOf)).toEqual([0, 0.4, 0.4, 0.85, 1])
  })
})

describe('the preview reads the header', () => {
  it('joins a folded description onto its key', async () => {
    const { frontMatter } = await import('../screen/files')
    expect(frontMatter('name: x\ndescription: >-\n  One line\n  and another\nlicense: MIT')).toEqual([
      ['name', 'x'],
      ['description', 'One line and another'],
      ['license', 'MIT'],
    ])
  })
})
