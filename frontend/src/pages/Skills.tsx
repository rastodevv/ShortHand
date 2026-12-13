import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, ApiError, save } from '../lib/api'
import { shortDate } from '../lib/time'
import { useTitle } from '../lib/useTitle'
import type { Generation } from '../lib/types'
import { Popup } from '../screen/Popup'
import { Actions, Lines } from '../screen/Skill'
import './Lists.css'

// -------- My skills: the list pops up; one of them opens on the paper --------
export function Skills() {
  useTitle('My skills')
  const [rows, setRows] = useState<Generation[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api.generations().then(setRows, (e: ApiError) => setError(e.message))
  }, [])

  return (
    <Popup title="My skills">
      {error ? (
        <p className="error">{error}</p>
      ) : !rows ? (
        <p className="muted">Loading your skills…</p>
      ) : !rows.length ? (
        <p className="muted">No skills yet. Your skills and workflows are kept here.</p>
      ) : (
        <ul className="list" aria-label="My skills">
          {rows.map((g) => (
            <li key={g.id}>
              <Link className="row go-on" to={`/skills/${encodeURIComponent(g.id)}`}>
                {g.name}
                <small>
                  {g.kind === 'single' ? 'Skill' : 'Workflow'}, made {shortDate(g.created_at)}
                </small>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Popup>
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

// -------- One saved skill, on the paper: its own letter case, Copy and Download below --------
export function SkillView({ id }: { id: string }) {
  useTitle('Saved skill')
  const [file, setFile] = useState<{ blob: Blob; filename: string } | null>(null)
  const [text, setText] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    api.generationFile(id).then(
      async (f) => {
        setFile(f)
        // A workflow is a .zip: it can't be read here, only downloaded.
        setText(f.filename.endsWith('.zip') ? '' : await f.blob.text())
      },
      (e: ApiError) => setError(e.status === 404 ? "This skill isn't in your list." : e.message),
    )
  }, [id])

  return (
    <>
      <h2 id="rt" tabIndex={-1}>
        {file?.filename ?? 'My skills'}
      </h2>
      {error && <p role="alert">{error}</p>}
      {!error && !file && <p className="demo">Opening the skill…</p>}
      {file?.filename.endsWith('.zip') && <p>{file.filename} is a workflow package. Download it below.</p>}
      {text && <Lines text={text} />}
      <Actions text={text || undefined} filename={file?.filename} download={file ? () => save(file) : undefined}>
        <Link to="/skills">Back to my skills</Link>
      </Actions>
    </>
  )
}
