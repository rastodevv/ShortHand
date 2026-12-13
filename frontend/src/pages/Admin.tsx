import { useEffect, useState } from 'react'
import { api, ApiError } from '../lib/api'
import { shortDate } from '../lib/time'
import { useTitle } from '../lib/useTitle'
import type { Flagged, Generation } from '../lib/types'
import { GenerationTable } from './Skills'
import './Lists.css'
import { Board } from '../station/Board'

// -------- Review (admins only): everyone's saved work, and the requests the safety check stopped --------
export function Admin() {
  useTitle('Review')
  const [loaded, setLoaded] = useState(false)
  const [view, setView] = useState<'work' | 'blocked'>('work')
  const [work, setWork] = useState<Generation[]>([])
  const [blocked, setBlocked] = useState<Flagged[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    const fail = (e: ApiError) => setError(e.status === 403 ? 'Only admins can see this page.' : e.message)
    Promise.all([api.allGenerations().then(setWork, fail), api.flagged().then(setBlocked, fail)]).then(() =>
      setLoaded(true),
    )
  }, [])

  if (error)
    return (
      <Board title="Review">
        <section className="page">
          <h1 className="title">Review</h1>
          <p className="error">{error}</p>
        </section>
      </Board>
    )
  return (
    <Board title="Review">
      <section className="page">
        <h1 className="title">Review</h1>
        {!loaded && <p className="muted">Loading…</p>}
        <div className="tabs" role="tablist" aria-label="Review">
          <button role="tab" className="tab" aria-selected={view === 'work'} onClick={() => setView('work')}>
            Saved work ({work.length})
          </button>
          <button role="tab" className="tab" aria-selected={view === 'blocked'} onClick={() => setView('blocked')}>
            Blocked requests ({blocked.length})
          </button>
        </div>
        {view === 'work' ? (
          <GenerationTable rows={work} owner onError={setError} />
        ) : (
          <table className="index">
            <thead>
              <tr>
                <th scope="col">When</th>
                <th scope="col">Stopped by</th>
                <th scope="col">Why</th>
                <th scope="col">Request (start)</th>
              </tr>
            </thead>
            <tbody>
              {blocked.map((f) => (
                <tr key={f.id}>
                  <td className="muted">{shortDate(f.created_at)}</td>
                  <td className="muted">{f.layer}</td>
                  <td>{f.reasons.join('; ')}</td>
                  {/* Untrusted text: React shows it as text, never as HTML. */}
                  <td className="yours index-clip">{f.request_start}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </Board>
  )
}
