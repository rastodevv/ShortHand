import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { save } from '../lib/api'
import { useTitle } from '../lib/useTitle'
import { Popup } from '../screen/Popup'
import { Actions, Lines } from '../screen/Skill'

// -------- Gallery: ready-made skills Shorthand wrote (api/gallery.py) --------
type Entry = { name: string; description: string; kind: string; file: string; files: string[]; request: string }

function useEntries() {
  const [entries, setEntries] = useState<Entry[] | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    fetch('/gallery/manifest.json')
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setEntries, () => setError("Couldn't load the gallery. Try again."))
  }, [])
  return { entries, error }
}

const fetchBlob = (file: string) =>
  fetch(`/gallery/${encodeURIComponent(file)}`).then((r) => (r.ok ? r.blob() : Promise.reject()))

export function Gallery() {
  useTitle('Gallery')
  const { entries, error } = useEntries()
  return (
    <Popup title="Gallery">
      {error ? (
        <p className="error">{error}</p>
      ) : !entries ? (
        <p className="muted">Loading the gallery…</p>
      ) : (
        <ul className="list" aria-label="Gallery">
          {entries.map((e) => (
            <li key={e.name}>
              {/* By name: /gallery/<file> is the file itself, served as it is. */}
              <Link className="row go-on" to={`/gallery/${encodeURIComponent(e.name)}`}>
                {e.name}
                <small>
                  {e.file.endsWith('.zip') ? `${e.files.length} files. ` : ''}
                  {e.description}
                </small>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Popup>
  )
}

// -------- One gallery skill on the paper; a .zip has several files, so it's downloaded --------
export function GalleryFile({ name }: { name: string }) {
  useTitle('Gallery')
  const { entries, error } = useEntries()
  const entry = entries?.find((e) => e.name === name)
  const [text, setText] = useState('')
  const [failed, setFailed] = useState('')

  useEffect(() => {
    if (!entry || entry.file.endsWith('.zip')) return
    fetchBlob(entry.file).then((b) => b.text()).then(setText, () => setFailed(`Couldn't open ${entry.name}.`))
  }, [entry])

  const zip = entry?.file.endsWith('.zip')
  const problem = error || failed || (entries && !entry ? "That skill isn't in the gallery." : '')
  return (
    <>
      <h2 id="rt" tabIndex={-1}>
        {entry?.file ?? 'Gallery'}
      </h2>
      {problem && <p role="alert">{problem}</p>}
      {!problem && (!entries || (!zip && !text)) && <p className="demo">Opening the skill…</p>}
      {zip && (
        <p>
          {entry!.file} holds {entry!.files.length} files: {entry!.files.join(', ')}. Download it below.
        </p>
      )}
      {text && <Lines text={text} />}
      <Actions
        text={text || undefined}
        filename={entry?.file}
        download={entry ? () => fetchBlob(entry.file).then((blob) => save({ blob, filename: entry.file }), () => setFailed(`Couldn't download ${entry.file}.`)) : undefined}
      >
        <Link to="/gallery">Back to the gallery</Link>
      </Actions>
    </>
  )
}
