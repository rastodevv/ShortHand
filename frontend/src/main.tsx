import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { Cursor } from './components/Cursor'
import { ScrollRail, SmoothScroll } from './components/Scroll'
import { Starfield } from './components/Starfield'
import { Strip } from './components/Strip'
import { SessionProvider, useSession } from './lib/session'
import { Admin } from './pages/Admin'
import { CheckEmail, NewPassword, ResetPassword, SignIn, SignUp } from './pages/Auth'
import { Create } from './pages/Create'
import { Home } from './pages/Home'
import { SkillView, Skills } from './pages/Skills'
import { Gallery } from './pages/Gallery'
import { Paper } from './pages/Paper'
import { Standards } from './pages/Standards'
import './styles.css'

// -------- Layout: the strip on every page --------
function Layout() {
  return (
    <>
      <Starfield />
      <SmoothScroll />
      <Cursor />
      <ScrollRail />
      <Strip />
      <main id="main">
        <Outlet />
      </main>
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
      <h1 className="title">There's no page here</h1>
      <p className="muted">
        Check the address, or <a href="/">go to the home page</a>.
      </p>
    </section>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SessionProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="standards" element={<Standards />} />
            <Route path="paper" element={<Paper />} />
            <Route path="gallery" element={<Gallery />} />
            <Route path="sign-in" element={<SignIn />} />
            <Route path="sign-up" element={<SignUp />} />
            <Route path="check-email" element={<CheckEmail />} />
            <Route path="reset-password" element={<ResetPassword />} />
            <Route path="new-password" element={<NewPassword />} />
            <Route element={<SignedIn />}>
              <Route path="create" element={<Create />} />
              <Route path="skills" element={<Skills />} />
              <Route path="skills/:id" element={<SkillView />} />
              <Route path="admin" element={<Admin />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </SessionProvider>
  </StrictMode>,
)
