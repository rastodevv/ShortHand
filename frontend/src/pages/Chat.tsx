import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { Tasks } from '../components/Tasks'
import { useConversation, type Message } from '../lib/conversation'
import { parseDrafts } from '../lib/drafts'
import { useSession } from '../lib/session'
import { countdown } from '../lib/time'
import type { Kind } from '../lib/types'
import { useNow } from '../lib/useNow'
import { useTitle } from '../lib/useTitle'
import { Board } from '../station/Board'
import { RailMap, type StopState } from '../station/RailMap'

// -------- Chat: the board for short lines, the notice under it for every word --------
const NAMES: Record<Kind, string> = { single: 'Skill', workflow: 'Workflow' }
const SHOWN = 8 // the notice keeps the latest messages; Earlier messages has them all

/** The board's short line for where the job is; the notice has the details. */
function boardLine(c: ReturnType<typeof useConversation>, now: Date): string {
  const { job, talking, messages } = c
  if (talking) return 'One moment'
  if (job.phase === 'planning') return 'Checking and planning'
  if (job.phase === 'plan') return job.plan!.steps.length === 1 ? 'Plan ready: one skill' : `Plan ready: ${job.plan!.steps.length} stops`
  if (job.phase === 'running') return 'Writing your skill. The ticket is printing'
  if (job.phase === 'done') return job.result?.ok ? 'Your ticket is printed' : 'Some rules still fail'
  if (job.phase === 'blocked') return 'Stopped by the safety check'
  if (job.phase === 'stopped')
    return job.message === 'quota' && job.nextAt ? `Next request in ${countdown(new Date(job.nextAt).getTime() - now.getTime())}` : 'The job stopped'
  return [...messages].reverse().find((m) => m.from === 'shorthand')?.text ?? ''
}

function Line({ message, now }: { message: Message; now: Date }) {
  return (
    <li className={`said said-${message.from} ${message.tone ? 'said-error' : ''}`}>
      <span className="said-who">{message.from === 'you' ? 'You' : 'Shorthand'}</span>
      <p>
        {message.text}
        {message.nextAt && ` The next one is free in ${countdown(new Date(message.nextAt).getTime() - now.getTime())}.`}
      </p>
    </li>
  )
}

function Quota() {
  const { me } = useSession()
  const now = useNow()
  if (!me) return null
  if (me.role === 'admin') return <span>No limits (admin)</span>
  return (
    <>
      {(Object.keys(NAMES) as Kind[]).map((kind) => {
        const q = me.quota[kind]
        const ready = q.left !== 0 || !q.next_at
        return (
          <span key={kind}>
            {ready ? `${NAMES[kind]} ready` : `${NAMES[kind]} in ${countdown(new Date(q.next_at!).getTime() - now.getTime())}`}
          </span>
        )
      })}
      {me.quota.chat && <span>{me.quota.chat.left ?? me.quota.chat.limit} messages left today</span>}
    </>
  )
}

function JobPanel() {
  const c = useConversation()
  const { job, kind, have, request } = c
  const now = useNow()
  const steps = job.plan?.steps ?? []
  const files = parseDrafts(job.drafts)
  const skillOf = (path: string) => (path.startsWith('skills/') && path.endsWith('/SKILL.md') ? path.split('/')[1] : null)
  const stateOf = (skill: string): StopState => {
    if (have.has(skill)) return 'yours'
    if (job.phase === 'running' && job.writing && skillOf(job.writing) === skill) return 'writing'
    return Object.keys(files).some((p) => skillOf(p) === skill) ? 'written' : 'write'
  }

  if (job.phase === 'compose') return null
  const errors = job.result?.issues?.filter((i) => i.severity === 'error') ?? []
  return (
    <section className="job" aria-label="Your request">
      <p className="job-request">
        <span className="muted">You asked for: </span>
        <span className="yours">{request}</span>
      </p>
      {job.planTasks.length > 0 && job.phase !== 'running' && job.phase !== 'done' && <Tasks tasks={job.planTasks} />}

      {job.plan && (
        <div className="plan">
          <p>{job.plan.summary}</p>
          {job.phase === 'plan' && (
            <div className="row" role="group" aria-label="What to write">
              {(['single', 'workflow'] as Kind[]).map((k) => (
                <button key={k} type="button" className="btn-line" aria-pressed={kind === k} onClick={() => c.setKind(k)}>
                  {k === 'single' ? 'One skill' : 'Workflow'}
                  {job.recommended === k && <span className="muted"> (suggested)</span>}
                </button>
              ))}
            </div>
          )}
          {kind === 'workflow' && (
            <RailMap
              steps={steps}
              final={job.plan.final_output.replaceAll('_', '-')}
              stateOf={stateOf}
              locked={job.phase !== 'plan'}
              choose={c.toggleHave}
              paste={c.stepPaste}
              setPaste={c.setStepPaste}
              pastedAlready={c.pasted}
            />
          )}
          {job.phase === 'plan' && (
            <>
              {c.formError && <p className="error" role="alert">{c.formError}</p>}
              <div className="row">
                <button type="button" className="btn" onClick={c.run}>
                  {kind === 'single' ? 'Write the skill' : 'Write the workflow'}
                </button>
                <button type="button" className="btn-text" onClick={c.reset}>Start over</button>
              </div>
            </>
          )}
        </div>
      )}

      {job.runTasks.length > 0 && <Tasks tasks={job.runTasks} />}
      {job.phase === 'running' && <p><Link to="/ticket">Watch the ticket print</Link></p>}
      {job.phase === 'done' && job.result?.ok && (
        <p>Your ticket is printed. <Link to="/ticket">Open the ticket</Link> to copy or download {job.result.filename}.</p>
      )}
      {job.phase === 'done' && !job.result?.ok && (
        <>
          <p className="error">It still broke {errors.length} {errors.length === 1 ? 'rule' : 'rules'} after 2 rounds of fixes. The ticket has the file and the marks.</p>
          <ul className="issues">{errors.map((i) => <li key={i.rule + i.message}><span className="signal">{i.rule}</span> {i.message}</li>)}</ul>
          <div className="row"><button type="button" className="btn" onClick={c.reword}>Reword and try again</button></div>
        </>
      )}
      {job.phase === 'blocked' && (
        <p className="error" role="alert">Stopped by the safety check: {job.reasons.join(' ')} Blocked requests count toward today's limit.</p>
      )}
      {job.phase === 'stopped' && job.message === 'quota' && (
        <p className="error" role="alert">
          You've used your requests for now. The next one is free in {job.nextAt ? countdown(new Date(job.nextAt).getTime() - now.getTime()) : 'a while'}.
          The limits are one skill a day and one workflow every three days; requests that fail don't count.
        </p>
      )}
      {job.phase === 'stopped' && job.message !== 'quota' && (
        <>
          <p className="error" role="alert">{job.message}</p>
          <div className="row">
            {job.jobId && <button type="button" className="btn" onClick={c.resume}>Resume</button>}
            <button type="button" className="btn-text" onClick={c.reset}>Start over</button>
          </div>
        </>
      )}
    </section>
  )
}

export function Chat() {
  useTitle('')
  const c = useConversation()
  const now = useNow()
  const notice = useRef<HTMLDivElement>(null)
  const recent = c.messages.slice(-SHOWN)
  const yours = [...c.messages].reverse().find((m) => m.from === 'you')?.text ?? ''

  // Keep the newest words in view.
  useEffect(() => {
    notice.current?.scrollTo({ top: notice.current.scrollHeight })
  }, [c.messages.length, c.job.phase, c.job.runTasks])

  return (
    <div className="chat">
      <Board yours={yours} reply={boardLine(c, now)} footer={<Quota />} />
      <div className="notice" ref={notice}>
        <h1 className="sr-only">Chat with Shorthand</h1>
        {c.messages.length > SHOWN && <p className="muted small"><Link to="/earlier">Earlier messages</Link></p>}
        <ol className="said-list" role="log" aria-live="polite" aria-label="Conversation">
          {recent.map((m) => <Line key={m.id} message={m} now={now} />)}
          {c.talking && <li className="said said-shorthand"><span className="said-who">Shorthand</span><p className="muted">Replying…</p></li>}
        </ol>
        {Object.keys(c.pasted).length > 0 && (
          <ul className="attached" aria-label="Skills you attached">
            {Object.keys(c.pasted).map((name) => (
              <li key={name}>
                <code>{name}</code>
                <button type="button" className="btn-text" onClick={() => c.unattach(name)} aria-label={`Remove ${name}`}>Remove</button>
              </li>
            ))}
          </ul>
        )}
        {c.formError && c.job.phase !== 'plan' && <p className="error" role="alert">{c.formError}</p>}
        <JobPanel />
      </div>
    </div>
  )
}
