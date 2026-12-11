import { useEffect, useState } from 'react'
import { Sheet } from '../components/Sheet'
import { useTitle } from '../lib/useTitle'
import './Lists.css'

// -------- Gallery: ready-made skills Shorthand wrote, each passing every rule (api/gallery.py) --------
type Entry = { name: string; description: string; kind: string; file: string; files: string[]; request: string }

export function Gallery() {
  useTitle('Gallery')
  const [entries, setEntries] = useState<Entry[] | null>(null)
  const [error, setError] = useState('')
  const [open, setOpen] = useState<{ entry: Entry; text: string } | null>(null)

  useEffect(() => {
    fetch('/gallery/manifest.json')
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setEntries, () => setError("Couldn't load the gallery. Try again."))
  }, [])

  const view = (entry: Entry) =>
    fetch(`/gallery/${encodeURIComponent(entry.file)}`)
      .then((r) => r.text())
      .then((text) => setOpen({ entry, text }), () => setError(`Couldn't open ${entry.name}.`))

  return (
    <section className="page">
      <h1 className="title">
        Gallery {entries && entries.length > 0 && <span className="count">{entries.length}</span>}
      </h1>
      <p className="muted" style={{ maxWidth: '64ch' }}>
        Skills Shorthand wrote for the requests in our comparison study. Each passes every rule. Download one, unzip
        it if needed, and put its folder where your agent loads skills.
      </p>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {!entries && !error && <p className="muted">Loading the gallery…</p>}
      {entries && (
        <table className="index">
          <thead>
            <tr>
              <th scope="col">Skill</th>
              <th scope="col">What it does</th>
              <th scope="col">Files</th>
              <th scope="col">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {entries.map((e) => (
              <tr key={e.file}>
                <td>
                  {e.file.endsWith('.md') ? (
                    <button type="button" className="btn-text gallery-name" onClick={() => view(e)}>
                      {e.name}
                    </button>
                  ) : (
                    e.name
                  )}
                </td>
                <td className="muted gallery-desc">{e.description}</td>
                <td className="muted">{e.files.length}</td>
                <td className="index-action">
                  <a href={`/gallery/${encodeURIComponent(e.file)}`} download className="btn-text">
                    Download<span className="sr-only"> {e.name}</span>
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {open && <Sheet text={open.text} label={<span>{open.entry.file}</span>} />}
    </section>
  )
}
