import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useSession } from '../lib/session'
import { useAction } from '../lib/useAction'
import { useTitle } from '../lib/useTitle'
import { DEMO, supabase } from '../lib/supabase'
import { Popup } from '../screen/Popup'

// -------- Sign up, sign in and password reset: Supabase Auth, from the browser --------
// Supabase's own messages are shown as text; they never contain HTML from us.
// Demo mode has no accounts: any email and password sign in, and no email is sent.
const PENDING = 'shorthand.pending' // lib/conversation: a message waiting for sign-in

function Tabs() {
  const { state } = useLocation()
  return (
    <nav className="tabs" aria-label="Account">
      <NavLink to="/sign-in" replace state={state}>
        Sign in
      </NavLink>
      <NavLink to="/sign-up" replace state={state}>
        Create account
      </NavLink>
      <NavLink to="/reset-password" replace state={state}>
        Reset password
      </NavLink>
    </nav>
  )
}

type FormProps = {
  title: string
  children: ReactNode
  submit: string
  onSubmit: () => Promise<void>
  error: string
  busy: boolean
  tabs?: boolean
}

function Form({ title, children, submit, onSubmit, error, busy, tabs = true }: FormProps) {
  const handle = (event: FormEvent) => {
    event.preventDefault()
    onSubmit()
  }
  return (
    <Popup title={title}>
      {tabs && <Tabs />}
      <form onSubmit={handle} className="auth">
        {children}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button className="big" disabled={busy}>
          {busy ? `${submit}…` : submit}
        </button>
      </form>
    </Popup>
  )
}

function Field(props: { label: string; type: string; value: string; set: (v: string) => void; autoComplete: string; minLength?: number }) {
  return (
    <input
      aria-label={props.label}
      placeholder={props.minLength ? `${props.label} (${props.minLength} or more)` : props.label}
      type={props.type}
      value={props.value}
      onChange={(e) => props.set(e.target.value)}
      autoComplete={props.autoComplete}
      minLength={props.minLength}
      required
    />
  )
}

export function SignIn() {
  useTitle('Sign in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [waiting] = useState(() => !!sessionStorage.getItem(PENDING))
  const { busy, error, run } = useAction()
  const navigate = useNavigate()
  const wanted = (useLocation().state as { from?: string } | null)?.from ?? ''
  // Only return to a page of this site ("/skills"), never to another address ("//x.com").
  const from = /^\/(?![/\\])/.test(wanted) ? wanted : '/' // not "//x" or "/\x": both leave the site
  const { email: signedIn, demoSignIn } = useSession()

  useEffect(() => {
    if (signedIn) navigate(from, { replace: true })
  }, [signedIn, from, navigate])

  return (
    <Form
      title={waiting ? 'Sign in to send' : 'Sign in'}
      submit="Sign in"
      busy={busy}
      error={error}
      onSubmit={() =>
        run(
          DEMO ? async () => (demoSignIn(), { error: null }) : () => supabase().auth.signInWithPassword({ email, password }),
          () => navigate(from, { replace: true }),
        )
      }
    >
      <Field label="Email" type="email" value={email} set={setEmail} autoComplete="email" />
      <Field label="Password" type="password" value={password} set={setPassword} autoComplete="current-password" />
    </Form>
  )
}

export function SignUp() {
  useTitle('Sign up')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { busy, error, run } = useAction()
  const navigate = useNavigate()

  return (
    <Form
      title="Create account"
      submit="Create account"
      busy={busy}
      error={error}
      onSubmit={() =>
        run(
          DEMO
            ? async () => ({ error: null })
            : () => supabase().auth.signUp({ email, password, options: { emailRedirectTo: `${location.origin}/` } }),
          () => navigate('/check-email', { state: { email } }),
        )
      }
    >
      <p>One skill a day and one workflow every three days, free. Requests that fail don't count.</p>
      <Field label="Email" type="email" value={email} set={setEmail} autoComplete="email" />
      <Field label="Password" type="password" value={password} set={setPassword} autoComplete="new-password" minLength={8} />
    </Form>
  )
}

export function CheckEmail() {
  useTitle('Check your email')
  const email = (useLocation().state as { email?: string } | null)?.email
  return (
    <Popup title="Check your email">
      <p>We sent a link to {email ?? 'your address'}. Open it to finish signing up.</p>
      <p className="muted">No email after a few minutes? Check your spam folder, or sign up again.</p>
    </Popup>
  )
}

export function ResetPassword() {
  useTitle('Reset your password')
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const { busy, error, run } = useAction()

  if (sent)
    return (
      <Popup title="Check your email">
        <p>If {email} has an account, a link to choose a new password is on its way.</p>
      </Popup>
    )
  return (
    <Form
      title="Reset password"
      submit="Send reset link"
      busy={busy}
      error={error}
      onSubmit={() =>
        run(
          DEMO ? async () => ({ error: null }) : () => supabase().auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/new-password` }),
          () => setSent(true),
        )
      }
    >
      <Field label="Email" type="email" value={email} set={setEmail} autoComplete="email" />
    </Form>
  )
}

export function NewPassword() {
  useTitle('New password')
  const [password, setPassword] = useState('')
  const { busy, error, setError, run } = useAction()
  const { email, ready } = useSession()
  const navigate = useNavigate()

  // The emailed link signs the visitor in for this one step.
  if (!ready) return null
  if (!email && !DEMO)
    return (
      <Popup title="This link has expired">
        <p>
          Reset links work once and for one hour. <Link to="/reset-password">Send a new one</Link>.
        </p>
      </Popup>
    )
  return (
    <Form
      tabs={false}
      title="Choose a new password"
      submit="Save password"
      busy={busy}
      error={error}
      onSubmit={() => {
        if (password.length < 8) {
          setError('Use at least 8 characters.')
          return Promise.resolve()
        }
        return run(
          () => supabase().auth.updateUser({ password }),
          () => navigate('/', { replace: true }),
        )
      }}
    >
      <Field label="New password" type="password" value={password} set={setPassword} autoComplete="new-password" minLength={8} />
    </Form>
  )
}
