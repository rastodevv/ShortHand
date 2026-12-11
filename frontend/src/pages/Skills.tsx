import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Sheet } from '../components/Sheet'
import { api, ApiError, save } from '../lib/api'
import { shortDate } from '../lib/time'
import { useTitle } from '../lib/useTitle'
import type { Generation } from '../lib/types'
import './Lists.css'

// -------- Your skills: an index list, newest first --------
export function Skills() {
  useTitle('Your skills')
  const [rows, setRows] = useState<Generation[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api.generations().then(setRows, (e: ApiError) => setError(e.message))
  }, [])

  return (
    <section className="page">
      <h1 className="title">
        Your skills {rows && rows.length > 0 && <span className="count">{rows.length}</span>}
      </h1>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {!rows && !error && <p className="muted">Loading your skills…</p>}
      {rows && rows.length === 0 && (
        <div className="empty">
          <p>Your skills and workflows are kept here, ready to download again.</p>
          <div>
            <Link to="/create" className="btn">
              Write your first skill
            </Link>
          </div>
        </div>
      )}
      {rows && rows.length > 0 && <GenerationTable rows={rows} onError={setError} />}
    </section>
  )
}

export function GenerationTable({
  rows,
  owner = false,
  onError,
}: {
  rows: Generation[]
  owner?: boolean
  onError: (message: string) => void
}) {
  return (
    <table className="index">
      <thead>
        <tr>
          <th scope="col">Name</th>
          <th scope="col">Kind</th>
          {owner && <th scope="col">Account</th>}
          <th scope="col">Made</th>
          <th scope="col">
            <span className="sr-only">Download</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((g) => (
          <tr key={g.id}>
            <td>{g.kind === 'single' ? <Link to={`/skills/${encodeURIComponent(g.id)}`}>{g.name}</Link> : g.name}</td>
            <td className="muted">{g.kind === 'single' ? 'Skill' : 'Workflow'}</td>
            {owner && <td className="muted">{g.user_id.slice(0, 8)}</td>}
            <td className="muted">{shortDate(g.created_at)}</td>
            <td className="index-action">
              <button type="button" className="btn-text" onClick={() => api.generationFile(g.id).then(save, () => onError(`Couldn't download ${g.name}. Try again.`))}>
                Download<span className="sr-only"> {g.name}</span>
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

// -------- One saved skill, on its sheet --------
export function SkillView() {
  const { id = '' } = useParams()
  useTitle('Saved skill')
  const [file, setFile] = useState<{ blob: Blob; filename: string } | null>(null)
  const [text, setText] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    api.generationFile(id).then(
      async (f) => {
        setFile(f)
        setText(await f.blob.text())
      },
      (e: ApiError) => setError(e.status === 404 ? "This skill isn't in your list." : e.message),
    )
  }, [id])

  return (
    <section className="page">
      <p>
        <Link to="/skills" className="btn-text">
          Your skills
        </Link>
      </p>
      {!file && !error && <p className="muted">Opening the skill…</p>}
      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : (
        file && (
          <Sheet
            text={text}
            label={<span>{file.filename}</span>}
            footer={
              <button type="button" className="btn" onClick={() => save(file)}>
                Download {file.filename}
              </button>
            }
          />
        )
      )}
    </section>
  )
}
