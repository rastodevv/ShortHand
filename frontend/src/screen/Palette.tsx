import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { useConversation } from '../lib/conversation'
import { useSession } from '../lib/session'

// -------- Ctrl+K: search pages, your skills and the gallery, and run actions --------
type Hit = { name: string; kind: string; go: () => void }

export function Palette() {
  const dialog = useRef<HTMLDialogElement>(null)
  const navigate = useNavigate()
  const c = useConversation()
  const { email, me } = useSession()
  const [query, setQuery] = useState('')
  const [at, setAt] = useState(0)
  const [skills, setSkills] = useState<Hit[]>([])

  const open = () => {
    setQuery('')
    setAt(0)
    if (!dialog.current!.open) dialog.current!.showModal()
    dispatchEvent(new Event('popup'))
    // What can be found: your skills and the gallery, fetched fresh each time.
    setSkills([])
    const add = (more: Hit[]) => setSkills((list) => [...list, ...more])
    if (email) api.generations().then((rows) => add(rows.map((g) => ({ name: g.name, kind: 'My skill', go: () => navigate(`/skills/${encodeURIComponent(g.id)}`) }))), () => {})
    fetch('/gallery/manifest.json')
      .then((r) => (r.ok ? r.json() : []))
      .then((rows: { name: string }[]) => add(rows.map((e) => ({ name: e.name, kind: 'Gallery', go: () => navigate(`/gallery/${encodeURIComponent(e.name)}`) }))), () => {})
  }

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (dialog.current?.open) dialog.current.close()
        else open()
      }
    }
    addEventListener('keydown', key)
    addEventListener('palette', open)
    return () => {
      removeEventListener('keydown', key)
      removeEventListener('palette', open)
    }
  })

  const pages: Hit[] = [
    { name: 'New skill', kind: 'Action', go: () => (c.reset(), navigate('/')) },
    ...(email ? [{ name: 'My skills', kind: 'Page', go: () => navigate('/skills') }] : []),
    { name: 'Gallery', kind: 'Page', go: () => navigate('/gallery') },
    { name: 'Standards', kind: 'Page', go: () => navigate('/standards') },
    { name: 'Paper', kind: 'Page', go: () => navigate('/paper') },
    ...(me?.role === 'admin' ? [{ name: 'Review', kind: 'Page', go: () => navigate('/admin') }] : []),
    ...(email ? [] : [{ name: 'Sign in', kind: 'Page', go: () => navigate('/sign-in') }]),
  ]
  const hits = [...pages, ...skills].filter((h) => h.name.toLowerCase().includes(query.toLowerCase()))
  const pick = Math.min(at, Math.max(0, hits.length - 1))
  const use = (h: Hit | undefined) => {
    dialog.current!.close()
    h?.go()
  }

  return (
    <dialog ref={dialog} id="palette" aria-label="Search" onClick={(e) => e.target === dialog.current && dialog.current!.close()}>
      <input
        aria-label="Search"
        placeholder="Search skills, pages and actions"
        autoComplete="off"
        role="combobox"
        aria-expanded="true"
        aria-controls="plist"
        aria-activedescendant={hits.length ? `hit-${pick}` : undefined}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value)
          setAt(0)
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            setAt((pick + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % (hits.length || 1))
          }
          if (e.key === 'Enter') {
            e.preventDefault()
            use(hits[pick])
          }
        }}
      />
      <div id="plist" role="listbox" aria-label="Results">
        {hits.length ? (
          hits.map((h, i) => (
            <div key={h.kind + h.name} id={`hit-${i}`} role="option" aria-selected={i === pick} className="item" onClick={() => use(h)}>
              {h.name}
              <small>{h.kind}</small>
            </div>
          ))
        ) : (
          <p className="note">Nothing found.</p>
        )}
      </div>
    </dialog>
  )
}
