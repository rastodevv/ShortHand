import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { marksFor } from '../components/marks'
import { Sheet } from '../components/Sheet'
import { api, save } from '../lib/api'
import { useConversation } from '../lib/conversation'
import { filesOf } from '../lib/job'
import { countdown } from '../lib/time'
import { useNow } from '../lib/useNow'
import { useTitle } from '../lib/useTitle'

// -------- The printed ticket: the skill as it's written, its rule marks, Copy and Download --------
// SKILL.md; a sub-skill by its name; a bundled file by its own name ("summarize.py").
const fileLabel = (path: string) =>
  path === 'SKILL.md' ? 'SKILL.md' : path.endsWith('/SKILL.md') ? path.split('/').at(-2)! : path.split('/').at(-1)!

export function Ticket() {
  useTitle('Ticket')
  const c = useConversation()
  const { job, kind, shown } = c
  const now = useNow()
  const navigate = useNavigate()
  const location = useLocation()
  const dialog = useRef<HTMLDialogElement>(null)
  const [note, setNote] = useState('')

  useEffect(() => {
    const d = dialog.current!
    if (!d.open) d.showModal()
  }, [])
  // Closing the ticket goes back to where you were (or the chat, if you came straight here).
  const close = () => (location.key !== 'default' ? navigate(-1) : navigate('/'))

  const files = filesOf(job)
  const paths = Object.keys(files)
  const current = shown ?? job.writing ?? (paths.includes('SKILL.md') ? 'SKILL.md' : paths.at(-1)) ?? null
  const result = job.result
  const text = files[current ?? ''] ?? ''
  const marks = job.phase === 'done' && result ? marksFor(kind, result.issues ?? []) : []

  const copy = () =>
    navigator.clipboard.writeText(text).then(
      () => setNote(`Copied ${current ? fileLabel(current) : 'the file'}.`),
      () => setNote('Copying is blocked here. Select the text and copy it.'),
    )
  const download = () => {
    setNote('')
    api.jobFile(job.jobId!).then(save, () => setNote("Couldn't download the file. Try again."))
  }

  let label: React.ReactNode = <span>No ticket yet. Send a message in the chat, and the skill prints here.</span>
  if (job.phase === 'running')
    label = (
      <>
        <span>{current ? fileLabel(current) : 'Starting'}</span>
        <span className="live">
          <span className="dot" /> Writing {countdown(now.getTime() - c.started).replace(/^00h /, '')}
        </span>
      </>
    )
  if (job.phase === 'done' && result)
    label = result.ok ? (
      <span>{result.filename}, written in {result.seconds} s</span>
    ) : (
      <span className="error">Some rules still fail; the marks show which</span>
    )
  if (job.phase === 'stopped') label = <span className="error">{job.message === 'quota' ? "You've used your requests for now" : job.message}</span>

  return (
    <dialog ref={dialog} className="ticket" aria-labelledby="ticket-title" onClose={close}>
      <div className="ticket-head">
        <h1 id="ticket-title">Your skill</h1>
        <button type="button" className="btn-line" onClick={() => dialog.current?.close()}>Close</button>
      </div>
      <Sheet
        fill // the text scrolls inside the ticket; Copy and Download stay below it
        text={text}
        writing={job.phase === 'running' && current === job.writing}
        marks={marks}
        label={label}
        tabs={
          paths.length > 1 && (
            <div className="tabs" role="tablist" aria-label="Files">
              {paths.map((p) => (
                <button key={p} role="tab" aria-selected={p === current} className="tab" onClick={() => c.setShown(p)}>
                  {fileLabel(p)}
                </button>
              ))}
            </div>
          )
        }
        footer={
          job.phase === 'done' && (
            <>
              <button type="button" className="btn-line" onClick={copy} disabled={!text}>Copy</button>
              {result?.ok && (
                <button type="button" className="btn" onClick={download}>Download {result.filename}</button>
              )}
              {note && <span role="status">{note}</span>}
            </>
          )
        }
      />
    </dialog>
  )
}
