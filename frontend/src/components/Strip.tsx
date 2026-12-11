import { useEffect, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useSession } from '../lib/session'
import { clock, countdown } from '../lib/time'
import type { Kind } from '../lib/types'
import { useNow } from '../lib/useNow'
import './Strip.css'

const NAMES: Record<Kind, string> = { single: 'Skill', workflow: 'Workflow' }

// -------- The top strip: where you are, what's left of your quota, and the time --------
export function Strip() {
  const { email, me, signOut } = useSession()
  const now = useNow()
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') ?? 'dark')

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('theme', theme)
  }, [theme])

  return (
    <header className="strip">
      <Link to="/" className="strip-name">
        Shorthand
      </Link>
      <nav className="strip-nav" aria-label="Main">
        {email && <NavLink to="/create">New</NavLink>}
        {email && <NavLink to="/skills">Your skills</NavLink>}
        <NavLink to="/standards">Standards</NavLink>
        <NavLink to="/paper">Paper</NavLink>
        <NavLink to="/gallery">Gallery</NavLink>
        {me?.role === 'admin' && <NavLink to="/admin">Review</NavLink>}
      </nav>
      <div className="strip-right meta">
        {me &&
          me.role !== 'admin' &&
          (Object.keys(NAMES) as Kind[]).map((kind) => {
            const q = me.quota[kind]
            const ready = q.left !== 0 || !q.next_at
            return (
              <span key={kind} className={ready ? '' : 'muted'}>
                {ready
                  ? `${NAMES[kind]} ready`
                  : `${NAMES[kind]} in ${countdown(new Date(q.next_at!).getTime() - now.getTime())}`}
              </span>
            )
          })}
        {me?.role === 'admin' && <span className="muted">No limit</span>}
        <button
          type="button"
          className="strip-toggle"
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
        >
          {theme === 'dark' ? 'Light' : 'Dark'}
        </button>
        <time dateTime={now.toISOString()} aria-label="Current time">
          {clock(now)}
        </time>
        {email ? (
          <button type="button" className="strip-toggle strip-signout" onClick={signOut}>
            Sign out
          </button>
        ) : (
          <Link to="/sign-in" className="strip-signout">
            Sign in
          </Link>
        )}
      </div>
    </header>
  )
}
