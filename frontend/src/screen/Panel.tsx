import { useEffect, useState } from 'react'
import { useMatch, useNavigate } from 'react-router-dom'
import { marksFor } from '../components/marks'
import { api, save } from '../lib/api'
import { useConversation } from '../lib/conversation'
import { filesOf, stepsOf } from '../lib/job'
import { useSession } from '../lib/session'
import { countdown } from '../lib/time'
import { useNow } from '../lib/useNow'
import { GalleryFile } from '../pages/Gallery'
import { SkillView } from '../pages/Skills'
import { Attach } from './Attach'
import example from './example-skill.md?raw'
import { Scroller } from './Scroller'
import { Actions, Lines } from './Skill'

// -------- The right half: an example, the job as it happens, a stop, or an opened skill --------

// SKILL.md; a sub-skill by its name; a bundled file by its own name ("summarize.py").
const fileLabel = (path: string) =>
  path === 'SKILL.md' ? 'SKILL.md' : path.endsWith('/SKILL.md') ? path.split('/').at(-2)! : path.split('/').at(-1)!

const Ring = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="10" pathLength="1" />
    <path d="M7 12.5l3.5 3.5L17 9" pathLength="1" />
  </svg>
)

function Example() {
  return (
    <>
      <h2 id="rt">An example skill</h2>
      <p className="demo">This is what you get. Yours appears here as it is written.</p>
      <Lines text={example} />
      <Actions text={example} download={() => save({ blob: new Blob([example], { type: 'text/markdown' }), filename: 'SKILL.md' })} filename="SKILL.md" />
    </>
  )
}

/** Blocked, out of quota, or stopped: what happened and the one thing to do about it. */
function Stopped() {
  const c = useConversation()
  const navigate = useNavigate()
  const now = useNow()
  const { job } = c
  const quota = job.message === 'quota'
  const [title, text, label, act] =
    job.phase === 'blocked'
      ? ['Request blocked', `${job.reasons.join(' ')} Blocked requests count toward today's limit.`, 'Edit my message', c.reword]
      : quota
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
    <>
      <h2 id="rt">Stopped</h2>
      <div className="alert" role="alert">
        <h3>{title}</h3>
        <p>{text}</p>
        <button type="button" className="big" onClick={act}>
          {label}
        </button>
      </div>
    </>
  )
}

/** The plan: one skill or a workflow, and for a workflow which stops you already have. */
function Choice() {
  const c = useConversation()
  const { job, kind } = c
  const plan = job.plan!
  const note = (k: 'single' | 'workflow', other: string) => (job.recommended === k ? 'Recommended for this plan' : other)
  return (
    <>
      <p>{plan.summary}</p>
      <div className="choices" role="group" aria-label="What to write">
        <button type="button" onClick={() => c.run('single')}>
          Single skill<small>{note('single', 'One SKILL.md file')}</small>
        </button>
        <button type="button" aria-pressed={kind === 'workflow'} onClick={() => c.setKind('workflow')}>
          Workflow<small>{note('workflow', 'Several skills, run in order')}</small>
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
                  <button type="button" aria-pressed={mine} aria-label={`I have ${s.skill}`} onClick={() => c.toggleHave(s.skill, !mine)}>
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
          <button type="button" className="big" onClick={() => c.run('workflow')}>
            Write the workflow
          </button>
        </>
      )}
    </>
  )
}

function Job() {
  const c = useConversation()
  const { job, kind } = c
  const [failed, setFailed] = useState('')
  const files = filesOf(job)
  const paths = Object.keys(files)
  const current = c.shown ?? (paths.includes('SKILL.md') ? 'SKILL.md' : paths.at(-1)) ?? null
  const text = current ? (files[current] ?? '') : ''
  const done = job.phase === 'done' && !!job.result
  const marks = done ? marksFor(kind, job.result!.issues ?? []) : []
  const broken = done ? (job.result!.issues?.filter((i) => i.severity === 'error') ?? []) : []
  return (
    <>
      <h2 id="rt">Your skill</h2>
      <div role="status" aria-label="Your request">
        <ul className={`steps${job.phase === 'running' || done ? ' folded' : ''}`}>
          {stepsOf(job).map((s) => (
            <li key={s.id} className={s.status}>
              <Ring />
              <b>{s.label}</b>
              <span className="sr-only">: {s.status}</span>
            </li>
          ))}
        </ul>
      </div>
      {job.phase === 'plan' && <Choice />}
      {(job.phase === 'running' || done) && (
        <section aria-label="Your skill">
          <p className="sr-only" role="status">
            {job.phase === 'running' ? 'Writing your skill.' : job.result?.ok ? 'Your skill is ready.' : 'Some rules still fail.'}
          </p>
          {done && paths.length > 1 && (
            <div className="files" role="group" aria-label="Files">
              {paths.map((p) => (
                <button key={p} type="button" aria-pressed={p === current} onClick={() => c.setShown(p)}>
                  {fileLabel(p)}
                </button>
              ))}
            </div>
          )}
          {/* While writing, the files stack up, so the page only grows and your place is kept.
              Once done, one file at a time, chosen above. */}
          {done ? current && <Lines key={current} text={text} headings /> : paths.map((p) => <Lines key={p} text={files[p]} headings />)}
          {done && (
            <div className="rules">
              <p>
                Rules: {marks.filter((m) => m.state === 'pass').length} of {marks.length} pass
              </p>
              {broken.map((i) => (
                <p key={i.rule + i.where}>
                  {i.rule} fails: {i.message}
                </p>
              ))}
            </div>
          )}
          {failed && (
            <p className="form-error" role="alert">
              {failed}
            </p>
          )}
          {done &&
            (job.result!.ok ? (
              <Actions
                text={text}
                filename={job.result!.filename}
                download={() => {
                  setFailed('')
                  api.jobFile(job.jobId!).then(save, () => setFailed("Couldn't download the file. Try again."))
                }}
              />
            ) : (
              <Actions text={text}>
                <button type="button" onClick={c.reword}>
                  Reword and try again
                </button>
              </Actions>
            ))}
        </section>
      )}
    </>
  )
}

export function Panel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { job } = useConversation()
  const { email } = useSession()
  const skill = useMatch('/skills/:id')
  const gallery = useMatch('/gallery/:name')
  const opened = (email && skill) || gallery
  const view = opened ? opened.pathname : job.phase === 'compose' ? 'example' : job.phase === 'blocked' || job.phase === 'stopped' ? 'stopped' : 'job'

  // An opened skill takes keyboard focus, so screen readers hear where they are.
  useEffect(() => {
    if (opened) document.getElementById('rt')?.focus()
  }, [view]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <aside id="right" className={open ? 'open' : ''} aria-labelledby="rt">
      <button type="button" id="close" onClick={onClose}>
        Close
      </button>
      {/* A run starts from the top and follows; finishing it keeps your place. */}
      <Scroller resetKey={view === 'job' && (job.phase === 'running' || job.phase === 'done') ? 'writing' : view} follow={view === 'job' && job.phase === 'running'} contentClass="panel-body">
        {skill && email ? (
          <SkillView key={skill.pathname} id={skill.params.id!} />
        ) : gallery ? (
          <GalleryFile key={gallery.pathname} name={gallery.params.name!} />
        ) : view === 'example' ? (
          <Example />
        ) : view === 'stopped' ? (
          <Stopped />
        ) : (
          <Job />
        )}
      </Scroller>
    </aside>
  )
}
