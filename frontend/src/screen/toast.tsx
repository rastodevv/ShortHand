import { useEffect, useState } from 'react'

// -------- Toasts: a short note in the corner, gone after a moment --------
import { notes } from './notify'

export function Toasts() {
  const [list, setList] = useState<{ id: number; text: string }[]>([])
  useEffect(() => {
    let id = 0
    const add = (e: Event) => {
      const item = { id: ++id, text: (e as CustomEvent<string>).detail }
      setList((l) => [...l, item])
      setTimeout(() => setList((l) => l.filter((x) => x !== item)), 2600)
    }
    notes.addEventListener('toast', add)
    return () => notes.removeEventListener('toast', add)
  }, [])
  return (
    <div id="toasts" role="status">
      {list.map((t) => (
        <div key={t.id}>{t.text}</div>
      ))}
    </div>
  )
}
