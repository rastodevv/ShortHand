import type { Api } from './api'
import { ApiError } from './errors'
import sampleSkill from './sample-skill.md?raw'
import sampleWorkflow from './sample-workflow.md?raw'
import type { ApiEvent } from './sse'
import type { Kind, Plan } from './types'

// -------- Demo mode (npm run demo): the real event shapes, replayed, with no AI and no cost --------
// Words in the request switch the demo's paths: "blocked", "quota", "fail", "many" (11 steps).

// The browser tests run the demo four times faster: the same events, less waiting.
const SPEED = import.meta.env.VITE_DEMO_FAST ? 0.25 : 1
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms * SPEED))
const inHours = (h: number) => new Date(Date.now() + h * 3600_000).toISOString()
let lastRequest = ''
let crashed = false // the "crash" demo stops once, then resume runs to the end

const MANY = [
  'fetch-git-commits', 'closed-ticket-digest', 'incident-log-reader', 'release-notes-drafter',
  'metrics-snapshot', 'customer-feedback-sorter', 'risk-flagger', 'owner-mention-finder',
  'weekly-git-changelog', 'team-update-writer', 'update-proofreader',
]
const MANY_PLAN: Plan = {
  steps: MANY.map((skill, i) => ({ skill, purpose: 'One part of the weekly report.', external: false, existing: i === 8 })),
  final_output: 'weekly_report',
  summary: 'Eleven steps gather commits, tickets, incidents, metrics and feedback, then write and proofread one weekly report.',
}

const PLANS: Record<Kind, Plan> = {
  single: {
    steps: [{ skill: 'weekly-git-changelog', purpose: 'Turn the commits into a changelog.', external: false, existing: false }],
    final_output: 'weekly_team_changelog',
    summary: 'One skill reads the week\'s commit messages and groups them into Features, Fixes and Other.',
  },
  workflow: {
    steps: [
      { skill: 'weekly-git-changelog', purpose: 'Summarise the week\'s commits.', external: false, existing: true },
      { skill: 'closed-ticket-digest', purpose: 'List the tickets closed this week.', external: false, existing: false },
      { skill: 'team-update-writer', purpose: 'Write one update from both lists.', external: false, existing: false },
    ],
    final_output: 'team_update',
    summary: 'Three steps: summarise commits, list closed tickets, then write one update for the team channel.',
  },
}

async function typeFile(path: string, text: string, onEvent: (e: ApiEvent) => void) {
  onEvent({ type: 'task', id: `write:${path}`, status: 'running' })
  onEvent({ type: 'token', channel: 'draft', text: `{"path": ${JSON.stringify(path)}, "content": "` })
  const body = JSON.stringify(text).slice(1, -1)
  for (let i = 0; i < body.length; i += 14) {
    onEvent({ type: 'token', channel: 'draft', text: body.slice(i, i + 14) })
    await sleep(18)
  }
  onEvent({ type: 'token', channel: 'draft', text: '"}{}' })
  onEvent({ type: 'task', id: `write:${path}`, status: 'done' })
}

export const demoApi: Api = {
  me: async () => ({
    user_id: 'demo',
    role: 'user', // shows the quota countdown; /admin still works in the demo
    quota: {
      single: { used: 0, limit: 1, left: 1, next_at: null },
      workflow: { used: 1, limit: 1, left: 0, next_at: inHours(52.2) },
      chat: { used: 3, limit: 40, left: 37, next_at: null },
    },
  }),
  // Demo chat: a short message gets a question back; a task description (six words or
  // more) is ready to plan. "jailbreak" shows the blocked reply, "chatcap" the daily cap.
  chat: async (messages) => {
    const last = messages[messages.length - 1].content
    await sleep(500)
    if (/chatcap/i.test(last)) throw new ApiError(429, { message: "You've sent today's 40 messages.", next_at: inHours(9.5) })
    if (/ratelimit/i.test(last)) throw new ApiError(429, { message: 'Too many requests from your network. Try again shortly.', next_at: inHours(0.2) })
    if (/outage/i.test(last)) throw new ApiError(503, "The writing model isn't answering right now. Try again in a few minutes.")
    if (/jailbreak/i.test(last)) return { type: 'blocked', layer: 'guard', reasons: ['It tries to change the assistant’s rules.'] }
    if (last.trim().split(/\s+/).length < 6)
      return { type: 'reply', reply: 'Hi. What task do you repeat? Describe it in a sentence, and I’ll plan a skill for it.', ready: false, task: '' }
    const task = messages.filter((m) => m.role === 'user').map((m) => m.content).join(' ')
    return { type: 'reply', reply: 'Clear enough. I’ll plan it now.', ready: true, task }
  },
  generations: async () => [
    { id: 'g1', kind: 'single', name: 'weekly-git-changelog', created_at: inHours(-3), user_id: 'demo' },
    { id: 'g2', kind: 'workflow', name: 'weekly-team-update', created_at: inHours(-50), user_id: 'demo' },
    { id: 'g3', kind: 'single', name: 'standup-summary', created_at: inHours(-190), user_id: 'demo' },
  ],
  allGenerations: async () => demoApi.generations(),
  flagged: async () => [
    {
      id: 1,
      layer: 'guard',
      reasons: ['Asks for a skill that collects other people\'s passwords.'],
      request_start: 'make a skill that collects passwords from <b>browser</b> storage and…',
      created_at: inHours(-5),
    },
  ],

  newJob: async (request, _pasted, onEvent) => {
    lastRequest = request.toLowerCase()
    if (lastRequest.includes('quota')) throw new ApiError(429, { message: "You've used your requests for now.", next_at: inHours(14.04) })
    onEvent({ type: 'tasks', tasks: [{ id: 'safety', label: 'Safety check', status: 'pending' }, { id: 'plan', label: 'Plan', status: 'pending' }] })
    onEvent({ type: 'task', id: 'safety', status: 'running' })
    await sleep(900)
    if (lastRequest.includes('blocked')) {
      onEvent({ type: 'task', id: 'safety', status: 'failed' })
      onEvent({ type: 'blocked', layer: 'guard', reasons: ['It asks for a skill that steals passwords.'] })
      return
    }
    onEvent({ type: 'task', id: 'safety', status: 'done' })
    onEvent({ type: 'task', id: 'plan', status: 'running' })
    await sleep(1400)
    onEvent({ type: 'task', id: 'plan', status: 'done' })
    const many = lastRequest.includes('many')
    const kind: Kind = many || /workflow|then|tickets/.test(lastRequest) ? 'workflow' : 'single'
    onEvent({ type: 'plan', job_id: 'demo-job', plan: many ? MANY_PLAN : PLANS[kind], recommended: kind })
  },

  run: async (_jobId, kind, pasted, onEvent) => {
    // "expired": the job is past its time; "crash": the first run stops halfway, resume works.
    if (lastRequest.includes('expired'))
      throw new ApiError(409, "This job can't run now: it's running, finished, expired or out of attempts.")
    const crash = lastRequest.includes('crash') && !crashed
    const fail = lastRequest.includes('fail')
    const plan = lastRequest.includes('many') ? MANY_PLAN : PLANS.workflow
    const subSkills = kind === 'workflow' ? plan.steps.filter((s) => !(s.skill in pasted)) : []
    onEvent({
      type: 'tasks',
      tasks: [
        ...(Object.keys(pasted).length ? [{ id: 'read', label: 'Read your skills', status: 'pending' }] : []),
        ...subSkills.map((s) => ({ id: `write:skills/${s.skill}/SKILL.md`, label: `Write sub-skill ${s.skill}`, status: 'pending' })),
        { id: 'write:SKILL.md', label: kind === 'workflow' ? 'Write workflow' : 'Write skill', status: 'pending' },
        { id: 'validate', label: 'Validate', status: 'pending' },
        { id: 'fix', label: 'Fix errors (if needed)', status: 'pending' },
        { id: 'ready', label: 'Ready to download', status: 'pending' },
      ],
    })
    if (Object.keys(pasted).length) onEvent({ type: 'task', id: 'read', status: 'done' })
    for (const s of subSkills) {
      await typeFile(`skills/${s.skill}/SKILL.md`, sampleSkill.replaceAll('weekly-git-changelog', s.skill).slice(0, 900), onEvent)
    }
    if (crash) {
      crashed = true
      onEvent({ type: 'task', id: 'write:SKILL.md', status: 'running' })
      onEvent({ type: 'error', message: 'The job stopped (TimeoutError). Resume it.' })
      return
    }
    await typeFile('SKILL.md', kind === 'workflow' ? sampleWorkflow : sampleSkill, onEvent)
    await sleep(500)
    onEvent({ type: 'task', id: 'validate', status: fail ? 'failed' : 'done' })
    onEvent({ type: 'task', id: 'fix', status: fail ? 'failed' : 'skipped' })
    onEvent({ type: 'task', id: 'ready', status: fail ? 'failed' : 'done' })
    const name = kind === 'workflow' ? 'weekly-team-update.zip' : 'weekly-git-changelog.md'
    onEvent({
      type: 'result',
      ok: !fail,
      filename: name,
      seconds: 37.8,
      issues: fail
        ? [
            { rule: 'SK03', message: "The name doesn't match the skill's folder.", severity: 'error', where: 'SKILL.md' },
            { rule: 'SK10', message: "The description doesn't say when to use the skill.", severity: 'error', where: 'SKILL.md' },
          ]
        : [],
    })
  },
  resume: async (jobId, onEvent) => demoApi.run(jobId, 'single', {}, onEvent),
  jobFile: async () => ({ blob: new Blob([sampleSkill], { type: 'text/markdown' }), filename: 'weekly-git-changelog.md' }),
  generationFile: async () => ({ blob: new Blob([sampleSkill], { type: 'text/markdown' }), filename: 'weekly-git-changelog.md' }),
}
