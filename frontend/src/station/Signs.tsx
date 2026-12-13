import { useEffect, useRef, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { useConversation } from '../lib/conversation'
import { useSession } from '../lib/session'

// -------- Hanging station signs, top right: the main pages, the rest under "More" --------
// On a phone every sign folds into one "Menu" sign, so they don't take the screen's height.
export function Signs() {
  const { email, me, signOut } = useSession()
  const { job } = useConversation()
  const [menu, setMenu] = useState(false) // phone: the one Menu sign
  const [more, setMore] = useState(false) // desktop: the More sign's drop-down
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') ?? 'dark')
  const nav = useRef<HTMLElement>(null)
  const menuButton = useRef<HTMLButtonElement>(null)
  const moreButton = useRef<HTMLButtonElement>(null)
  const hasTicket = job.drafts !== '' || job.phase === 'running' // the Ticket sign appears once one prints

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('theme', theme)
  }, [theme])

  // A click anywhere else closes an open list.
  useEffect(() => {
    if (!menu && !more) return
    const away = (e: PointerEvent) => {
      if (!nav.current?.contains(e.target as Node)) {
        setMenu(false)
        setMore(false)
      }
    }
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [menu, more])

  const close = () => {
    setMenu(false)
    setMore(false)
  }
  const sign = ({ isActive }: { isActive: boolean }) => `sign ${isActive ? 'sign-here' : ''}`
  return (
    <nav
      ref={nav}
      className="signs"
      aria-label="Station signs"
      onKeyDown={(e) => {
        // Escape closes the open list and returns focus to the sign that opened it.
        if (e.key !== 'Escape' || (!menu && !more)) return
        if (more && !menu) moreButton.current?.focus()
        else menuButton.current?.focus()
        close()
      }}
    >
      <button ref={menuButton} type="button" className="sign sign-menu" aria-expanded={menu} aria-controls="sign-list" onClick={() => setMenu(!menu)}>
        Menu
      </button>
      <ul id="sign-list" className={menu ? 'sign-list sign-list-open' : 'sign-list'}>
        <li><NavLink to="/" end className={sign} onClick={close}>Chat</NavLink></li>
        {email ? (
          <li><NavLink to="/skills" className={sign} onClick={close}>My skills</NavLink></li>
        ) : (
          <li><NavLink to="/sign-in" className={sign} onClick={close}>Sign in</NavLink></li>
        )}
        <li><NavLink to="/gallery" className={sign} onClick={close}>Gallery</NavLink></li>
        <li><NavLink to="/earlier" className={sign} onClick={close}>Earlier messages</NavLink></li>
        {hasTicket && <li><NavLink to="/ticket" className={sign} onClick={close}>Ticket</NavLink></li>}
        <li className="sign-more-item">
          <button ref={moreButton} type="button" className="sign sign-more-toggle" aria-expanded={more} aria-controls="sign-more" onClick={() => setMore(!more)}>
            More
          </button>
          <ul id="sign-more" className={more ? 'sign-more sign-more-open' : 'sign-more'}>
            <li><NavLink to="/standards" className={sign} onClick={close}>Standards</NavLink></li>
            <li><NavLink to="/paper" className={sign} onClick={close}>Paper</NavLink></li>
            {me?.role === 'admin' && <li><NavLink to="/admin" className={sign} onClick={close}>Review</NavLink></li>}
            {!hasTicket && <li><NavLink to="/ticket" className={sign} onClick={close}>Ticket</NavLink></li>}
            <li>
              <button type="button" className="sign" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={`Switch to the ${theme === 'dark' ? 'daytime' : 'dusk'} station`}>
                {theme === 'dark' ? 'Daytime' : 'Dusk'}
              </button>
            </li>
            {email && (
              <li>
                <button
                  type="button"
                  className="sign"
                  onClick={() => {
                    close()
                    signOut()
                  }}
                >
                  Sign out
                </button>
              </li>
            )}
          </ul>
        </li>
      </ul>
    </nav>
  )
}
