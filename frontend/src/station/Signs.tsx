import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { useConversation } from '../lib/conversation'
import { useSession } from '../lib/session'

// -------- Hanging station signs, top right, in one row (docs/reference/terminal.html) --------
// Chat, My skills, Gallery, Standards, Paper, Ticket (once a skill exists), Review (admins),
// Daytime or Night, Sign in or Sign out. When the row doesn't fit, Daytime and Sign out move
// into one Menu sign. On a phone every sign is in one Menu sign.
export function Signs() {
  const { email, me, signOut } = useSession()
  const { job } = useConversation()
  const hasTicket = job.drafts !== '' || job.phase === 'running'
  const [menu, setMenu] = useState(false)
  const [fold, setFold] = useState(false) // the row is full: Daytime and Sign out are in the Menu sign
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') ?? 'dark')
  const nav = useRef<HTMLElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const menuButton = useRef<HTMLButtonElement>(null)
  const need = useRef(0) // the row's width with every sign in it, measured while unfolded

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('theme', theme)
  }, [theme])

  // Fold when the whole row doesn't fit beside the name; unfold when it does again.
  useLayoutEffect(() => {
    const header = nav.current?.parentElement
    if (!header || !list.current) return
    const check = () => {
      if (innerWidth < 600) return setFold(false) // a phone has its own Menu sign
      if (!fold) need.current = list.current!.scrollWidth
      const name = header.firstElementChild as HTMLElement
      const room = header.clientWidth - parseFloat(getComputedStyle(header).paddingLeft) * 2 - name.offsetWidth - 12
      setFold(need.current > room)
    }
    check()
    const watch = new ResizeObserver(check)
    watch.observe(header)
    return () => watch.disconnect()
  }, [fold, email, hasTicket, me?.role, theme])

  // A click anywhere else closes the menu.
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
    <li key={to}>
      <NavLink to={to} end={to === '/'} className={sign} onClick={close}>
        {label}
      </NavLink>
    </li>
  )
  const row: ReactNode[] = [
    link('/', 'Chat'),
    email && link('/skills', 'My skills'),
    link('/gallery', 'Gallery'),
    link('/standards', 'Standards'),
    link('/paper', 'Paper'),
    hasTicket && link('/ticket', 'Ticket'),
    me?.role === 'admin' && link('/admin', 'Review'),
  ]
  const extra: ReactNode[] = [
    <li key="theme">
      <button type="button" className="sign" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={`Switch to the ${theme === 'dark' ? 'daytime' : 'night'} station`}>
        {theme === 'dark' ? 'Daytime' : 'Night'}
      </button>
    </li>,
    <li key="account">
      {email ? (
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
        <NavLink to="/sign-in" className={sign} onClick={close}>
          Sign in
        </NavLink>
      )}
    </li>,
  ]

  return (
    <nav
      ref={nav}
      className="signs"
      aria-label="Station signs"
      onKeyDown={(e) => {
        // Escape closes the menu and returns focus to the Menu sign.
        if (e.key === 'Escape' && menu) {
          setMenu(false)
          menuButton.current?.focus()
        }
      }}
    >
      <button ref={fold ? undefined : menuButton} type="button" className="sign sign-menu" aria-expanded={menu} aria-controls="sign-list" onClick={() => setMenu(!menu)}>
        Menu
      </button>
      <ul ref={list} id="sign-list" className={menu && !fold ? 'sign-list sign-list-open' : 'sign-list'}>
        {row}
        {fold ? (
          <li className="sign-more">
            <button ref={menuButton} type="button" className="sign" aria-expanded={menu} aria-controls="sign-more" onClick={() => setMenu(!menu)}>
              Menu
            </button>
            {menu && (
              <ul id="sign-more" className="sign-drop">
                {extra}
              </ul>
            )}
          </li>
        ) : (
          extra
        )}
      </ul>
    </nav>
  )
}
