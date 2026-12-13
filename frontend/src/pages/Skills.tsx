import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, ApiError, save } from '../lib/api'
import { shortDate } from '../lib/time'
import { useTitle } from '../lib/useTitle'
import type { Generation } from '../lib/types'
import { Terminal } from '../station/Terminal'
import './Lists.css'

// -------- My skills: a numbered list on the board; a number or a click opens the file --------
export function Skills() {
  useTitle('My skills')
  const navigate = useNavigate()
  const [rows, setRows] = useState<Generation[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api.generations().then(setRows, (e: ApiError) => setError(e.message))
  }, [])

  const status = error || (!rows ? 'Loading your skills' : rows.length ? undefined : 'No skills yet. Your skills and workflows are kept here.')
  return (
    <Terminal
      view={{
        kind: 'list',
        title: 'My skills',
        status,
        items: (rows ?? []).map((g) => ({ name: g.name, note: g.kind === 'single' ? 'skill' : 'workflow' })),
        open: (i) => navigate(`/skills/${encodeURIComponent(rows![i].id)}`),
      }}
    />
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

// -------- One saved skill, on the board: its own letter case, Copy and Download below --------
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
        // A workflow is a .zip: it can't be read on the board, only downloaded.
        setText(f.filename.endsWith('.zip') ? '' : await f.blob.text())
      },
      (e: ApiError) => setError(e.status === 404 ? "This skill isn't in your list." : e.message),
    )
  }, [id])

  const zip = file?.filename.endsWith('.zip')
  return (
    <Terminal
      view={{
        kind: 'file',
        title: file?.filename ?? 'My skills',
        text,
        status: error || (!file ? 'Opening the skill' : zip ? `${file.filename} is a workflow package. Download it below.` : undefined),
        download: file ? () => save(file) : undefined,
        back: { to: '/skills', label: 'Back to my skills' },
      }}
    />
  )
}
