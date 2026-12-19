import { Analytics } from '@vercel/analytics/react'
import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation, useMatch, useNavigate } from 'react-router-dom'
import { ConversationProvider, useConversation } from './lib/conversation'
import { DEMO } from './lib/supabase'
import { filesOf, progressOf } from './lib/job'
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
import { Palette } from './screen/Palette'
import { Popup } from './screen/Popup'
import { toast } from './screen/notify'
import { Toasts } from './screen/toast'
import './screen/screen.css'
import './styles.css'

// -------- Layout: the app window over the 3D background; the file panel opens beside the chat --------
function Layout() {
  const c = useConversation()
  const { job, busy, talking } = c
  const { email } = useSession()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const skill = useMatch('/skills/:id')
  const gallery = useMatch('/gallery/:name')
  const opened = (email && skill) || gallery
  const [drawer, setDrawer] = useState(false)
  const [jobPath, setJobPath] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)

  useEffect(() => setProgress(progressOf(job), busy || talking), [job, busy, talking])
  useEffect(() => {
    if (pathname === '/') document.title = 'Shorthand'
  }, [pathname])
  // A new skill closes the files of the last one; a finished workflow opens its files.
  const [phase, setPhase] = useState(job.phase)
  if (phase !== job.phase) {
    setPhase(job.phase)
    if (job.phase === 'compose' || job.phase === 'planning') setJobPath(null)
    if (job.phase === 'done' && Object.keys(filesOf(job)).length > 1) setJobPath('SKILL.md')
  }
  const split = !!opened || jobPath !== null

  return (
    <>
      <a className="skip" href="#in">
        Skip to the message box
      </a>
      <Background />
      <div
        id="app"
        className={split ? 'split' : undefined}
        // A SKILL.md dropped anywhere goes through the same checks as Attach.
        onDragOver={(e) => {
          if (!e.dataTransfer.types.includes('Files')) return
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragging(false)
        }}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          const file = e.dataTransfer.files[0]
          if (file) c.attach(file).then((ok) => ok && toast(`${file.name} attached`))
        }}
      >
        <Sidebar open={drawer} onClose={() => setDrawer(false)} />
        <Chat onMenu={() => setDrawer(!drawer)} onOpen={setJobPath} />
        <Panel
          jobPath={opened ? null : jobPath}
          onTab={setJobPath}
          onClose={() => {
            setJobPath(null)
            if (opened) navigate('/')
          }}
        />
        {dragging && (
          <div id="drop" aria-hidden="true">
            Drop your SKILL.md here
          </div>
        )}
      </div>
      <Outlet />
      <Palette />
      <Toasts />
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
      {/* Page views for the live site only: never in development, the demo or the tests. */}
      {import.meta.env.PROD && !DEMO && <Analytics />}
    </SessionProvider>
  </StrictMode>,
)
