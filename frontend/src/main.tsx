import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation, useMatch, useNavigate } from 'react-router-dom'
import { ConversationProvider, useConversation } from './lib/conversation'
import { progressOf } from './lib/job'
import { SessionProvider, useSession } from './lib/session'
import { Admin } from './pages/Admin'
import { CheckEmail, NewPassword, ResetPassword, SignIn, SignUp } from './pages/Auth'
import { Gallery } from './pages/Gallery'
import { Paper } from './pages/Paper'
import { Skills } from './pages/Skills'
import { Standards } from './pages/Standards'
import { Chat } from './screen/Chat'
import { Cursor } from './screen/Cursor'
import { Background } from './screen/Background'
import { setProgress } from './screen/progress'
import { Sidebar } from './screen/Sidebar'
import { Panel } from './screen/Panel'
import { Popup } from './screen/Popup'
import './screen/screen.css'
import './styles.css'

// -------- Layout: the app window over the 3D background; the file panel opens beside the chat --------
function Layout() {
  const { job, busy, talking } = useConversation()
  const { email } = useSession()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const skill = useMatch('/skills/:id')
  const gallery = useMatch('/gallery/:name')
  const opened = (email && skill) || gallery
  const [drawer, setDrawer] = useState(false)

  useEffect(() => setProgress(progressOf(job), busy || talking), [job, busy, talking])
  useEffect(() => {
    if (pathname === '/') document.title = 'Shorthand'
  }, [pathname])

  // The panel opens when it has something new (the job moved on, a skill was opened), until you close it.
  const stage = { compose: null, planning: 'plan', plan: 'plan', running: 'running', done: 'done', blocked: 'stopped', stopped: 'stopped' }[job.phase]
  const file = opened ? pathname : null
  const [closed, setClosed] = useState(false)
  const [seen, setSeen] = useState({ stage, file })
  if (seen.stage !== stage || seen.file !== file) {
    setSeen({ stage, file })
    if (seen.stage !== stage || file) setClosed(false)
  }
  const something = file !== null || stage !== null
  const open = something && !closed

  return (
    <>
      <a className="skip" href="#in">
        Skip to the message box
      </a>
      <Background />
      <div id="app" className={open ? 'split' : undefined}>
        <Sidebar open={drawer} onClose={() => setDrawer(false)} />
        <Chat onMenu={() => setDrawer(!drawer)} onShowPanel={something && !open ? () => setClosed(false) : null} />
        <Panel
          open={open}
          onClose={() => {
            setClosed(true)
            if (opened) navigate('/')
          }}
        />
      </div>
      <Outlet />
      <Cursor />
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
    <Popup title="Page not found">
      <p>There's nothing at this address.</p>
    </Popup>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SessionProvider>
      <BrowserRouter>
        <ConversationProvider>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={null} />
              <Route path="standards" element={<Standards />} />
              <Route path="paper" element={<Paper />} />
              <Route path="gallery" element={<Gallery />} />
              <Route path="gallery/:name" element={null} />
              <Route path="sign-in" element={<SignIn />} />
              <Route path="sign-up" element={<SignUp />} />
              <Route path="check-email" element={<CheckEmail />} />
              <Route path="reset-password" element={<ResetPassword />} />
              <Route path="new-password" element={<NewPassword />} />
              {/* Addresses the earlier designs had: everything is on the one screen now. */}
              <Route path="create" element={<Navigate to="/" replace />} />
              <Route path="ticket" element={<Navigate to="/" replace />} />
              <Route path="earlier" element={<Navigate to="/" replace />} />
              <Route element={<SignedIn />}>
                <Route path="skills" element={<Skills />} />
                <Route path="skills/:id" element={null} />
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
