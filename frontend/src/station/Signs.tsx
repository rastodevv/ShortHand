import { createElement, useEffect, useRef, useState, type ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { useConversation } from '../lib/conversation'
import { useSession } from '../lib/session'

// -------- Hanging station signs, top right: four columns, some with signs hanging below --------
// Chat | My skills | Sign out, Daytime below | Gallery, Standards and Paper below. The Ticket
// sign hangs under Chat once a ticket has printed; Review under My skills for admins.
// Earlier messages is a link on the chat's notice. On a phone every sign is in one "Menu".
export function Signs() {
  const { email, me, signOut } = useSession()
  const { job } = useConversation()
  const hasTicket = job.drafts !== '' || job.phase === 'running'
  const [menu, setMenu] = useState(false) // phone: the one Menu sign
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') ?? 'dark')
  const nav = useRef<HTMLElement>(null)
  const menuButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('theme', theme)
  }, [theme])

  // On a phone, a click anywhere else closes the menu.
  useEffect(() => {
    if (!menu) return
    const away = (e: PointerEvent) => {
      if (!nav.current?.contains(e.target as Node)) setMenu(false)
    }
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [menu])

  const close = () => setMenu(false)
  const sign = ({ isActive }: { isActive: boolean }) => `sign ${isActive ? 'sign-here' : ''}`
  const link = (to: string, label: string) => (
    <NavLink to={to} end={to === '/'} className={sign} onClick={close}>
      {label}
    </NavLink>
  )
  // Signs as separate children (not an array), so they need no keys; false ones are skipped.
  const stack = (...signs: ReactNode[]) => createElement('li', { className: 'sign-stack' }, ...signs)

  return (
    <nav
      ref={nav}
      className="signs"
      aria-label="Station signs"
      onKeyDown={(e) => {
        // Escape closes the phone menu and returns focus to the Menu sign.
        if (e.key === 'Escape' && menu) {
          setMenu(false)
          menuButton.current?.focus()
        }
      }}
    >
      <button ref={menuButton} type="button" className="sign sign-menu" aria-expanded={menu} aria-controls="sign-list" onClick={() => setMenu(!menu)}>
        Menu
      </button>
      <ul id="sign-list" className={menu ? 'sign-list sign-list-open' : 'sign-list'}>
        {stack(link('/', 'Chat'), hasTicket && link('/ticket', 'Ticket'))}
        {email && stack(link('/skills', 'My skills'), me?.role === 'admin' && link('/admin', 'Review'))}
        {stack(
          email ? (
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
          ) : (
            link('/sign-in', 'Sign in')
          ),
          <button type="button" className="sign" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={`Switch to the ${theme === 'dark' ? 'daytime' : 'dusk'} station`}>
            {theme === 'dark' ? 'Daytime' : 'Dusk'}
          </button>,
        )}
        {stack(link('/gallery', 'Gallery'), link('/standards', 'Standards'), link('/paper', 'Paper'))}
      </ul>
    </nav>
  )
}
