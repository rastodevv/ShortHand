import { StrictMode, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { ConversationProvider } from './lib/conversation'
import { SessionProvider, useSession } from './lib/session'
import { Admin } from './pages/Admin'
import { CheckEmail, NewPassword, ResetPassword, SignIn, SignUp } from './pages/Auth'
import { Chat } from './pages/Chat'
import { Earlier } from './pages/Earlier'
import { Gallery } from './pages/Gallery'
import { Paper } from './pages/Paper'
import { SkillView, Skills } from './pages/Skills'
import { Standards } from './pages/Standards'
import { Ticket } from './pages/Ticket'
import { Scene } from './station/Scene'
import { Signs } from './station/Signs'
import { TicketInput } from './station/TicketInput'
import './styles.css'
import './station/station.css'

// -------- Layout: one screen. The station behind, signs above, the ticket to type on below --------
function Layout() {
  const { pathname } = useLocation()
  const main = useRef<HTMLElement>(null)
  const previous = useRef(pathname)
  // A new sign's page takes focus, so keyboard and screen-reader users land on it.
  useEffect(() => {
    if (previous.current === pathname) return // first load (run twice in development)
    previous.current = pathname
    // Not while you're typing: sending from another page comes back here with focus in the box.
    const typing = document.activeElement?.id === 'message-box'
    if (pathname !== '/ticket' && !typing) main.current?.focus()
  }, [pathname])
  return (
    <>
      <Scene />
      <a className="skip" href="#message-box">Skip to the message box</a>
      <header className="station-top">
        <a className="station-name" href="/">Shorthand</a>
        <Signs />
      </header>
      <main id="main" className="station-main" ref={main} tabIndex={-1}>
        <Outlet />
      </main>
      <TicketInput />
    </>
  )
}

/** Pages that need an account send signed-out visitors to sign in, then back. */
function SignedIn() {
  const { ready, email } = useSession()
  const location = useLocation()
  if (!ready) return null
  if (!email) return <Navigate to="/sign-in" replace state={{ from: location.pathname }} />
  return <Outlet />
}

function NotFound() {
  return (
    <section className="page">
      <h1 className="title">There's no platform here</h1>
      <p>
        Check the address, or <a href="/">go back to the chat</a>.
      </p>
    </section>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SessionProvider>
      <BrowserRouter>
        <ConversationProvider>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Chat />} />
              {/* The ticket prints over the chat, so the conversation stays in place behind it. */}
              <Route path="ticket" element={<><Chat /><Ticket /></>} />
              <Route path="earlier" element={<Earlier />} />
              <Route path="standards" element={<Standards />} />
              <Route path="paper" element={<Paper />} />
              <Route path="gallery" element={<Gallery />} />
              <Route path="sign-in" element={<SignIn />} />
              <Route path="sign-up" element={<SignUp />} />
              <Route path="check-email" element={<CheckEmail />} />
              <Route path="reset-password" element={<ResetPassword />} />
              <Route path="new-password" element={<NewPassword />} />
              <Route path="create" element={<Navigate to="/" replace />} />
              <Route element={<SignedIn />}>
                <Route path="skills" element={<Skills />} />
                <Route path="skills/:id" element={<SkillView />} />
                <Route path="admin" element={<Admin />} />
              </Route>
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </ConversationProvider>
      </BrowserRouter>
    </SessionProvider>
  </StrictMode>,
)
