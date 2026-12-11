import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { marksFor } from '../components/marks'
import { Sheet } from '../components/Sheet'
import { Tasks } from '../components/Tasks'
import { WorkflowMap } from '../components/WorkflowMap'
import { api, ApiError, save } from '../lib/api'
import { filesOf, initialJob, onEvent, type JobState } from '../lib/job'
import { useSession } from '../lib/session'
import type { ApiEvent } from '../lib/sse'
import { countdown } from '../lib/time'
import type { Kind, Plan } from '../lib/types'
import { useNow } from '../lib/useNow'
import { useTitle } from '../lib/useTitle'
import './Create.css'

// -------- Helpers --------
/** The name in a pasted SKILL.md's header, so we can file it under that skill. */
const nameOf = (text: string) => /^name:\s*([a-z0-9-]+)\s*$/m.exec(text)?.[1] ?? ''

// SKILL.md; a sub-skill by its name; a bundled file by its own name ("summarize.py").
const fileLabel = (path: string) =>
  path === 'SKILL.md' ? 'SKILL.md' : path.endsWith('/SKILL.md') ? path.split('/').at(-2)! : path.split('/').at(-1)!

function Step({ n, title, active, children }: { n: number; title: string; active: boolean; children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    // A new step that becomes active scrolls into view, so the run is never off screen.
    if (active && n > 1) ref.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [active, n])
  return (
    <motion.section
      ref={ref}
      className={`step ${active ? 'step-active' : ''}`}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      aria-label={`Step ${n}: ${title}`}
    >
      <div className="step-head">
        <span className="step-n">{n}</span>
        <h2>{title}</h2>
      </div>
      <div className="step-body">{children}</div>
    </motion.section>
  )
}

// -------- Create: request, plan, write. Left: the conversation. Right: the sheet. --------
export function Create() {
  useTitle('New request')
  const { refreshMe } = useSession()
  const [downloadError, setDownloadError] = useState('')
  const [job, setJob] = useState<JobState>(initialJob)
  const location = useLocation()
  const navigate = useNavigate()
  const fromHome = (location.state as { request?: string } | null)?.request ?? ''
  const [request, setRequest] = useState(fromHome)
  const [pasted, setPasted] = useState<Record<string, string>>({})
  const [pasteText, setPasteText] = useState('')
  const [pasteOpen, setPasteOpen] = useState(false)
  const [kind, setKind] = useState<Kind>('single')
  const [have, setHave] = useState<Set<string>>(new Set())
  const [stepPaste, setStepPaste] = useState<Record<string, string>>({})
  const [shown, setShown] = useState<string | null>(null) // a file tab the user picked
  const [nextAt, setNextAt] = useState<string | null>(null)
  const [formError, setFormError] = useState('')
  const [started, setStarted] = useState(0)
  const now = useNow()

  const files = filesOf(job)
  const paths = Object.keys(files)
  const current = shown ?? job.writing ?? (paths.includes('SKILL.md') ? 'SKILL.md' : paths.at(-1)) ?? null
  const steps = job.plan?.steps ?? []
  // The orbit lights each sub-skill as it's written: skills/<name>/SKILL.md.
  const skillOf = (path: string | null) => (path?.startsWith('skills/') && path.endsWith('/SKILL.md') ? path.split('/')[1] : null)
  const writingSkill = job.phase === 'running' ? skillOf(job.writing) : null
  const written = new Set(paths.map(skillOf).filter((s): s is string => !!s && s !== writingSkill))

  // -------- Streaming: fold each event into the job; turn failures into a stopped job --------
  const listen = (e: ApiEvent) => {
    setJob((s) => onEvent(s, e))
    if (e.type === 'result' || e.type === 'blocked') refreshMe() // the quota changed: show it now
    if (e.type === 'plan') {
      // Start from the plan's suggestion and the skills the user said they have.
      const plan = e.plan as Plan
      setKind(e.recommended as Kind)
      setHave(new Set(plan.steps.filter((s) => s.existing || s.skill in pasted).map((s) => s.skill)))
    }
  }

  async function streamInto(phase: JobState['phase'], call: () => Promise<void>) {
    setJob((s) => ({ ...s, phase }))
    try {
      await call()
      // A stream that ends while still in this phase ended without a result: the connection dropped.
      setJob((s) => (s.phase === phase ? { ...s, phase: 'stopped', message: 'Lost the connection. Your job is saved; resume it.' } : s))
    } catch (err) {
      const e = err instanceof ApiError ? err : new ApiError(0, 'Lost the connection. Your job is saved; resume it.')
      if (e.status === 429) {
        setNextAt(e.nextAt ?? null)
        setJob((s) => ({ ...s, phase: 'stopped', message: 'quota' }))
      } else if (e.status === 403) {
        setJob((s) => ({ ...s, phase: 'blocked', reasons: ["One of the skills you pasted didn't pass the safety check."] }))
      } else {
        setJob((s) => ({ ...s, phase: 'stopped', message: e.message }))
      }
    } finally {
      refreshMe()
    }
  }

  // A request sent from the home page is planned straight away, once; then it leaves the
  // history entry, so reloading the page doesn't plan it again.
  const askedFromHome = useRef(false)
  useEffect(() => {
    if (!fromHome || askedFromHome.current) return
    askedFromHome.current = true
    navigate('/create', { replace: true, state: null })
    streamInto('planning', () => api.newJob(fromHome, {}, listen))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once per request from home
  }, [fromHome])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!request.trim()) return setFormError('Describe the task first.')
    setFormError('')
    streamInto('planning', () => api.newJob(request.trim(), pasted, listen))
  }

  const addPasted = () => {
    const name = nameOf(pasteText)
    if (!name) return setFormError("That skill has no name in its header (a line like 'name: my-skill').")
    setPasted((p) => ({ ...p, [name]: pasteText }))
    setPasteText('')
    setPasteOpen(false)
    setFormError('')
  }

  const run = () => {
    const forRun =
      kind === 'workflow'
        ? Object.fromEntries(steps.filter((s) => have.has(s.skill) && !(s.skill in pasted)).map((s) => [s.skill, stepPaste[s.skill] ?? '']))
        : {}
    const missing = Object.entries(forRun).find(([, text]) => !text.trim())
    if (missing) return setFormError(`Paste the SKILL.md for ${missing[0]}, or choose "Write it".`)
    setFormError('')
    setStarted(Date.now())
    streamInto('running', () => api.run(job.jobId!, kind, forRun, listen))
  }

  const resume = () => {
    setJob((s) => ({ ...s, drafts: '', runTasks: [] }))
    setStarted(Date.now())
    streamInto('running', () => api.resume(job.jobId!, listen))
  }

  const reset = (keepRequest = false) => {
    setJob(initialJob)
    if (!keepRequest) setRequest('')
    setPasted({})
    setStepPaste({})
    setShown(null)
    setNextAt(null)
    setFormError('')
  }

  const toggleHave = (skill: string, owned: boolean) =>
    setHave((h) => {
      const next = new Set(h)
      if (owned) next.add(skill)
      else next.delete(skill)
      return next
    })

  // -------- The sheet: what it shows in each phase --------
  const result = job.result
  const quotaLeft = nextAt ? new Date(nextAt).getTime() - now.getTime() : 0
  let sheetText = files[current ?? ''] ?? ''
  let headline: string | undefined
  let label: React.ReactNode = <span className="muted">Your file will be written here</span>
  if (job.phase === 'running')
    label = (
      <>
        <span>{current ? fileLabel(current) : 'Starting'}</span>
        <span className="live">
          <span className="dot" /> Writing {countdown(now.getTime() - started).replace(/^00h /, '')}
        </span>
      </>
    )
  if (job.phase === 'done' && result)
    label = result.ok ? (
      <span>
        {result.filename}, written in {result.seconds} s
      </span>
    ) : (
      <span className="error">
        {(() => {
          const n = result.issues?.filter((i) => i.severity === 'error').length ?? 0
          return `It still broke ${n} ${n === 1 ? 'rule' : 'rules'} after 2 rounds of fixes`
        })()}
      </span>
    )
  if (job.message === 'quota') {
    label = <span className="muted">You've used your requests for now</span>
    headline = countdown(quotaLeft)
    sheetText = `until your next request.\n\nThe limits are one skill a day and one workflow every three days. Requests that fail don't count.`
  } else if (job.phase === 'blocked') {
    label = <span className="error">Stopped by the safety check</span>
    headline = 'Not written'
    sheetText = `${job.reasons.join('\n')}\n\nBlocked requests count toward today's limit.`
  } else if (job.phase === 'stopped') {
    label = <span className="error">The job stopped</span>
    sheetText = job.message
  }

  const marks = job.phase === 'done' && result ? marksFor(kind, result.issues ?? []) : []
  const composing = job.phase === 'compose'

  return (
    <div className="create">
      <div className="create-left">
        {/* 1. Request */}
        <Step n={1} title="Request" active={composing || job.phase === 'planning'}>
          {composing ? (
            <form onSubmit={submit} className="compose">
              <div className="field">
                <label htmlFor="request" className="sr-only">
                  Describe the task
                </label>
                <textarea
                  id="request"
                  className="yours"
                  rows={5}
                  value={request}
                  onChange={(e) => setRequest(e.target.value)}
                  placeholder="Turn my week's Git commits into a short changelog for the team"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submit(e)
                  }}
                />
              </div>
              {Object.keys(pasted).length > 0 && (
                <ul className="pasted">
                  {Object.keys(pasted).map((name) => (
                    <li key={name}>
                      <span className="yours">{name}</span>
                      <button
                        type="button"
                        className="btn-text"
                        onClick={() => setPasted(({ [name]: _gone, ...rest }) => rest)}
                        aria-label={`Remove ${name}`}
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {pasteOpen && (
                <div className="field">
                  <label htmlFor="paste">Paste a SKILL.md you already have</label>
                  <textarea id="paste" className="yours" rows={6} value={pasteText} onChange={(e) => setPasteText(e.target.value)} />
                  <div>
                    <button type="button" className="btn-line" onClick={addPasted}>
                      Add this skill
                    </button>
                  </div>
                </div>
              )}
              {formError && (
                <p className="error" role="alert">
                  {formError}
                </p>
              )}
              <div className="row">
                <button className="btn">Plan it</button>
                {!pasteOpen && (
                  <button type="button" className="btn-text" onClick={() => setPasteOpen(true)}>
                    Add a skill you have
                  </button>
                )}
              </div>
            </form>
          ) : (
            <>
              <p className="yours">{request}</p>
              {Object.keys(pasted).length > 0 && <p className="muted">With your skills: {Object.keys(pasted).join(', ')}</p>}
              <Tasks tasks={job.planTasks} />
            </>
          )}
        </Step>

        {/* 2. Plan */}
        <AnimatePresence>
          {job.plan && (
            <Step n={2} title="Plan" active={job.phase === 'plan'}>
              <p>{job.plan.summary}</p>
              <div className="row" role="group" aria-label="What to write">
                {(['single', 'workflow'] as Kind[]).map((k) => (
                  <button
                    key={k}
                    type="button"
                    className="btn-line"
                    aria-pressed={kind === k}
                    disabled={job.phase !== 'plan'}
                    onClick={() => setKind(k)}
                  >
                    {k === 'single' ? 'One skill' : 'Workflow'}
                    {job.recommended === k && <span className="muted"> (suggested)</span>}
                  </button>
                ))}
              </div>
              {kind === 'workflow' && (
                <>
                  <WorkflowMap name={job.plan.final_output.replaceAll('_', '-')} steps={steps} have={have} writing={writingSkill} written={written} />
                  <ol className="wf-steps">
                    {steps.map((s) => {
                      const owned = have.has(s.skill)
                      return (
                        <li key={s.skill}>
                          <div>
                            {s.skill} <span className="muted">{s.purpose}</span>
                          </div>
                          <div className="row" role="group" aria-label={`${s.skill}: write it or use yours`}>
                            <button type="button" className="btn-line" aria-pressed={!owned} disabled={job.phase !== 'plan'} onClick={() => toggleHave(s.skill, false)}>
                              Write it
                            </button>
                            <button type="button" className="btn-line" aria-pressed={owned} disabled={job.phase !== 'plan'} onClick={() => toggleHave(s.skill, true)}>
                              I have it
                            </button>
                          </div>
                          {owned && !(s.skill in pasted) && job.phase === 'plan' && (
                            <div className="field">
                              <label htmlFor={`paste-${s.skill}`}>Paste your {s.skill} SKILL.md</label>
                              <textarea
                                id={`paste-${s.skill}`}
                                className="yours"
                                rows={4}
                                value={stepPaste[s.skill] ?? ''}
                                onChange={(e) => setStepPaste((p) => ({ ...p, [s.skill]: e.target.value }))}
                              />
                            </div>
                          )}
                        </li>
                      )
                    })}
                  </ol>
                </>
              )}
              {job.phase === 'plan' && (
                <>
                  {formError && (
                    <p className="error" role="alert">
                      {formError}
                    </p>
                  )}
                  <div className="row">
                    <button type="button" className="btn" onClick={run}>
                      {kind === 'single' ? 'Write the skill' : 'Write the workflow'}
                    </button>
                    <button type="button" className="btn-text" onClick={() => reset()}>
                      Start over
                    </button>
                  </div>
                </>
              )}
            </Step>
          )}
        </AnimatePresence>

        {/* 3. Write */}
        {job.runTasks.length > 0 && (
          <Step n={3} title="Write" active={job.phase === 'running'}>
            <Tasks tasks={job.runTasks} />
            {result && !result.ok && (
              <ul className="issues">
                {result.issues
                  ?.filter((i) => i.severity === 'error')
                  .map((i) => (
                    <li key={i.rule + i.message}>
                      <span className="signal">{i.rule}</span> {i.message}
                    </li>
                  ))}
              </ul>
            )}
          </Step>
        )}

        {['done', 'blocked', 'stopped'].includes(job.phase) && (
          <div className="row">
            {job.phase === 'stopped' && job.message !== 'quota' && job.jobId && (
              <button type="button" className="btn" onClick={resume}>
                Resume
              </button>
            )}
            <button type="button" className={job.phase === 'done' && !result?.ok ? 'btn' : 'btn-line'} onClick={() => reset(job.phase === 'done' && !result?.ok)}>
              {job.phase === 'done' && !result?.ok ? 'Reword and try again' : 'New request'}
            </button>
          </div>
        )}
      </div>

      <div className="create-right">
        <Sheet
          key={job.message === 'quota' ? 'quota' : job.phase === 'blocked' ? 'blocked' : 'file'}
          text={sheetText}
          headline={headline}
          fill
          tabs={
            paths.length > 1 && (
            <div className="tabs" role="tablist" aria-label="Files">
              {paths.map((p) => (
                <button key={p} role="tab" aria-selected={p === current} className="tab" onClick={() => setShown(p)}>
                  {fileLabel(p)}
                </button>
              ))}
            </div>
          )
          }
          writing={job.phase === 'running' && current === job.writing}
          marks={marks}
          label={label}
          footer={
            job.phase === 'done' &&
            result?.ok && (
              <>
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    setDownloadError('')
                    api.jobFile(job.jobId!).then(save, () => setDownloadError("Couldn't download the file. Try again."))
                  }}
                >
                  Download {result.filename}
                </button>
                {downloadError && (
                  <span className="error" role="alert">
                    {downloadError}
                  </span>
                )}
              </>
            )
          }
        />
      </div>
    </div>
  )
}
