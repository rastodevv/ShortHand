import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { marksFor } from '../components/marks'
import { api, save } from '../lib/api'
import { useConversation } from '../lib/conversation'
import { filesOf } from '../lib/job'
import { countdown } from '../lib/time'
import type { Task } from '../lib/types'
import { useNow } from '../lib/useNow'
import { Attach } from './Attach'
import { Code } from './FileView'
import { copy, fileLabel, saveText } from './files'

// -------- The job in the chat: real tasks as tool steps, the choice, the files as they stream --------

/** One task, with a timer while it runs (kept from when this page first saw it running). */
function Step({ task, detail }: { task: Task; detail?: string }) {
  const [start] = useState(() => performance.now())
  const [now, setNow] = useState(start) // stops moving when the task does
  const running = task.status === 'running'
  useEffect(() => {
    if (!running) return
    const tick = () => setNow(performance.now())
    const id = setInterval(tick, 100)
    return () => (clearInterval(id), tick())
  }, [running])
  const seconds = (now - start) / 1000
  return (
    <details className={`tool ${task.status}`}>
      <summary>
        <span className="ic" aria-hidden="true" />
        {task.label}
        <span className="sr-only">: {task.status}</span>
        {task.status !== 'pending' && <time>{seconds.toFixed(1)}s</time>}
      </summary>
      <p>{detail ?? { pending: 'Waiting.', running: 'Working on it.', done: 'Done.', failed: 'This step failed.', skipped: 'Not needed.' }[task.status]}</p>
    </details>
  )
}

function Choice() {
  const c = useConversation()
  const { job, kind } = c
  const plan = job.plan!
  const why = (k: 'single' | 'workflow') => (job.recommended === k ? 'Recommended for this plan' : k === 'single' ? 'One SKILL.md file' : 'Several skills, run in order')
  return (
    <div className="card">
      <h3>Single skill or workflow?</h3>
      <p>{plan.summary}</p>
      <div className="row" role="group" aria-label="What to write">
        <button type="button" className="btn primary" onClick={() => c.run('single')}>
          Single skill<small>{why('single')}</small>
        </button>
        <button type="button" className="btn" aria-pressed={kind === 'workflow'} onClick={() => c.setKind('workflow')}>
          Workflow<small>{why('workflow')}</small>
        </button>
      </div>
      {kind === 'workflow' && (
        <>
          <ol className="stops" aria-label="Stops">
            {plan.steps.map((s) => {
              const mine = c.have.has(s.skill)
              return (
                <li key={s.skill}>
                  <span>
                    {s.skill}
                    <small>{s.purpose}</small>
                  </span>
                  <button type="button" className="btn" aria-pressed={mine} aria-label={`I have ${s.skill}`} onClick={() => c.toggleHave(s.skill, !mine)}>
                    {mine ? (s.skill in c.pasted ? 'Yours, attached' : 'Yours') : 'Write it'}
                  </button>
                  {mine && !(s.skill in c.pasted) && <Attach label={`Attach the SKILL.md for ${s.skill}`} />}
                </li>
              )
            })}
          </ol>
          <p>It arrives at {plan.final_output.replaceAll('_', '-')}.</p>
          {c.formError && (
            <p className="form-error" role="alert">
              {c.formError}
            </p>
          )}
          <button type="button" className="btn primary" onClick={() => c.run('workflow')}>
            Write the workflow
          </button>
        </>
      )}
    </div>
  )
}

/** Blocked, out of quota, or stopped: what happened and the one thing to do about it. */
function Stopped() {
  const c = useConversation()
  const navigate = useNavigate()
  const now = useNow()
  const { job } = c
  const [title, text, label, act] =
    job.phase === 'blocked'
      ? ['Request blocked', `${job.reasons.join(' ')} Blocked requests count toward today's limit.`, 'Edit my message', c.reword]
      : job.message === 'quota'
        ? [
            'Limit reached',
            `You can make one skill a day and one workflow every three days; requests that fail don't count.${job.nextAt ? ` The next one is free in ${countdown(new Date(job.nextAt).getTime() - now.getTime())}.` : ''}`,
            'See my skills',
            () => navigate('/skills'),
          ]
        : job.jobId
          ? ['Writing stopped', job.message, 'Resume', c.resume]
          : ['Writing stopped', job.message, 'Try again', c.reword]
  return (
    <div className="card stop" role="alert">
      <h3>{title}</h3>
      <p>{text}</p>
      <div className="row">
        <button type="button" className="btn primary" onClick={act}>
          {label}
        </button>
      </div>
    </div>
  )
}

export function JobView({ onOpen }: { onOpen: (path: string) => void }) {
  const c = useConversation()
  const { job, kind } = c
  const [failed, setFailed] = useState('')
  if (job.phase === 'compose') return null
  const files = filesOf(job)
  const done = job.phase === 'done' && !!job.result
  const marks = done ? marksFor(kind, job.result!.issues ?? []) : []
  const broken = done ? (job.result!.issues?.filter((i) => i.severity === 'error') ?? []) : []
  const writes = job.runTasks.filter((t) => !t.id.startsWith('write:'))
  const detail = (t: Task) =>
    t.id === 'plan' && job.plan ? job.plan.summary : t.id === 'validate' && done ? `${marks.filter((m) => m.state === 'pass').length} of ${marks.length} rules pass.` : undefined
  return (
    <>
      <div className="tools" role="status" aria-label="Your request">
        {job.planTasks.map((t) => (
          <Step key={t.id} task={t} detail={detail(t)} />
        ))}
        {job.runTasks
          .filter((t) => t.id.startsWith('write:') || t.id === 'read')
          .map((t) => (
            <Step key={t.id} task={t} detail={t.id.startsWith('write:') ? t.id.slice(6) : undefined} />
          ))}
      </div>
      {job.phase === 'plan' && <Choice />}
      {(job.phase === 'running' || done) && (
        <section className="files-in-chat" aria-label="Your skill">
          {Object.entries(files).map(([path, text]) => (
            <div key={path} className="file">
              <header>
                <span>{path}</span>
                <button type="button" className="btn" onClick={() => onOpen(path)}>
                  Open<span className="sr-only"> {fileLabel(path)}</span>
                </button>
                <button type="button" className="btn" onClick={() => copy(text)}>
                  Copy<span className="sr-only"> {fileLabel(path)}</span>
                </button>
                <button type="button" className="btn" onClick={() => saveText(fileLabel(path).endsWith('.md') ? fileLabel(path) : `${fileLabel(path)}.md`, text)}>
                  Save<span className="sr-only"> {fileLabel(path)}</span>
                </button>
              </header>
              <Code text={text} />
            </div>
          ))}
          {job.phase === 'running' && !Object.keys(files).length && (
            <div className="file">
              <Code text="" />
            </div>
          )}
        </section>
      )}
      {writes.length > 0 && (
        <div className="tools" aria-label="Checks">
          {writes.filter((t) => t.status !== 'skipped').map((t) => (
            <Step key={t.id} task={t} detail={detail(t)} />
          ))}
        </div>
      )}
      {done && (
        <div className={`card${job.result!.ok ? '' : ' stop'}`}>
          <h3>{job.result!.ok ? 'Your skill is ready' : 'Some rules still fail'}</h3>
          <p>
            Rules: {marks.filter((m) => m.state === 'pass').length} of {marks.length} pass
            {broken.map((i) => (
              <span key={i.rule + i.where} className="rule-fail">
                {i.rule} fails: {i.message}
              </span>
            ))}
          </p>
          {failed && (
            <p className="form-error" role="alert">
              {failed}
            </p>
          )}
          <div className="row">
            {job.result!.ok ? (
              <button
                type="button"
                className="btn primary"
                onClick={() => {
                  setFailed('')
                  api.jobFile(job.jobId!).then(save, () => setFailed("Couldn't download the file. Try again."))
                }}
              >
                Download {job.result!.filename}
              </button>
            ) : (
              <button type="button" className="btn primary" onClick={c.reword}>
                Reword and try again
              </button>
            )}
            <button type="button" className="btn" onClick={() => onOpen('SKILL.md')}>
              Open in the panel
            </button>
          </div>
        </div>
      )}
      {(job.phase === 'blocked' || job.phase === 'stopped') && <Stopped />}
    </>
  )
}
