import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { save } from '../lib/api'
import { useTitle } from '../lib/useTitle'
import { Terminal } from '../station/Terminal'

// -------- Gallery: ready-made skills Shorthand wrote (api/gallery.py), listed on the board --------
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
  const navigate = useNavigate()
  const { entries, error } = useEntries()
  return (
    <Terminal
      view={{
        kind: 'list',
        title: 'Gallery',
        status: error || (!entries ? 'Loading the gallery' : undefined),
        items: (entries ?? []).map((e) => ({ name: e.name, note: e.file.endsWith('.zip') ? `${e.files.length} files` : undefined })),
        // By name: /gallery/<file> is the file itself, served as it is.
        open: (i) => navigate(`/gallery/${encodeURIComponent(entries![i].name)}`),
      }}
    />
  )
}

// -------- One gallery skill on the board; a .zip has several files, so it's downloaded --------
export function GalleryFile() {
  const { name = '' } = useParams()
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
  const status =
    error || failed || (!entries ? 'Opening the skill' : !entry ? "That skill isn't in the gallery." : zip ? `${entry.file} holds ${entry.files.length} files: ${entry.files.join(', ')}. Download it below.` : !text ? 'Opening the skill' : undefined)
  return (
    <Terminal
      view={{
        kind: 'file',
        title: entry?.file ?? 'Gallery',
        text,
        status,
        download: entry ? () => fetchBlob(entry.file).then((blob) => save({ blob, filename: entry.file }), () => setFailed(`Couldn't download ${entry.file}.`)) : undefined,
        back: { to: '/gallery', label: 'Back to the gallery' },
      }}
    />
  )
}
