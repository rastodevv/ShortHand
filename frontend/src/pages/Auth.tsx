import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useSession } from '../lib/session'
import { useAction } from '../lib/useAction'
import { useTitle } from '../lib/useTitle'
import { DEMO, supabase } from '../lib/supabase'
import { Board } from '../station/Board'

// -------- Sign up, sign in and password reset: Supabase Auth, from the browser --------
// Supabase's own messages are shown as text; they never contain HTML from us.

function Form({
  title,
  children,
  submit,
  onSubmit,
  error,
  busy,
  after,
  below,
}: {
  title: string
  children: ReactNode
  submit: string
  onSubmit: () => Promise<void>
  error: string
  busy: boolean
  after?: ReactNode
  below?: ReactNode
}) {
  const handle = (event: FormEvent) => {
    event.preventDefault()
    onSubmit()
  }
  return (
    <Board title={title} narrow>
      <section className="page">
        <h1 className="title">{title}</h1>
        <form onSubmit={handle} className="page-form" style={{ display: 'grid', gap: 16 }}>
          {children}
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <div style={{ display: 'flex', gap: 20, alignItems: 'center', flexWrap: 'wrap' }}>
            <button className="btn" disabled={busy}>
              {busy ? `${submit}…` : submit}
            </button>
            {after}
          </div>
        </form>
        {below}
      </section>
    </Board>
  )
}

function Field(props: {
  label: string
  type: string
  value: string
  set: (v: string) => void
  autoComplete: string
  minLength?: number
}) {
  const id = `f-${props.label.toLowerCase().replace(/\W+/g, '-')}`
  return (
    <div className="field">
      <label htmlFor={id}>{props.label}</label>
      <input
        id={id}
        type={props.type}
        value={props.value}
        onChange={(e) => props.set(e.target.value)}
        autoComplete={props.autoComplete}
        minLength={props.minLength}
        required
      />
    </div>
  )
}

export function SignIn() {
  useTitle('Sign in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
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
      title="Sign in"
      submit="Sign in"
      busy={busy}
      error={error}
      onSubmit={() =>
        run(
          // Demo mode has no accounts: any email and password sign in.
          DEMO ? async () => (demoSignIn(), { error: null }) : () => supabase().auth.signInWithPassword({ email, password }),
          () => navigate(from, { replace: true }),
        )
      }
      after={
        <Link to="/reset-password" className="btn-text">
          Forgot your password?
        </Link>
      }
      below={
        <p className="muted">
          No account? <Link to="/sign-up">Sign up</Link>
        </p>
      }
    >
      <Field label="Email" type="email" value={email} set={setEmail} autoComplete="email" />
      <Field
        label="Password"
        type="password"
        value={password}
        set={setPassword}
        autoComplete="current-password"
      />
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
      title="Sign up"
      submit="Create account"
      busy={busy}
      error={error}
      onSubmit={() =>
        run(
          () =>
            supabase().auth.signUp({
              email,
              password,
              options: { emailRedirectTo: `${location.origin}/` },
            }),
          () => navigate('/check-email', { state: { email } }),
        )
      }
      below={
        <p className="muted">
          Have an account? <Link to="/sign-in">Sign in</Link>
        </p>
      }
    >
      <p className="muted">
        One skill a day and one workflow every three days, free. Requests that fail don't count.
      </p>
      <Field label="Email" type="email" value={email} set={setEmail} autoComplete="email" />
      <Field
        label="Password"
        type="password"
        value={password}
        set={setPassword}
        autoComplete="new-password"
        minLength={8}
      />
      <p className="muted">At least 8 characters</p>
    </Form>
  )
}

export function CheckEmail() {
  useTitle('Check your email')
  const email = (useLocation().state as { email?: string } | null)?.email
  return (
    <Board title="Check your email" narrow>
      <section className="page">
        <h1 className="title">Check your email</h1>
        <p>
          We sent a link to {email ? <strong style={{ fontWeight: 400 }}>{email}</strong> : 'your address'}.
          Open it to finish signing up.
        </p>
        <p className="muted">No email after a few minutes? Check your spam folder, or sign up again.</p>
      </section>
    </Board>
  )
}

export function ResetPassword() {
  useTitle('Reset your password')
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const { busy, error, run } = useAction()

  if (sent)
    return (
      <Board title="Check your email" narrow>
        <section className="page">
          <h1 className="title">Check your email</h1>
          <p>If {email} has an account, a link to choose a new password is on its way.</p>
        </section>
      </Board>
    )
  return (
    <Form
      title="Reset your password"
      submit="Send reset link"
      busy={busy}
      error={error}
      onSubmit={() =>
        run(
          () =>
            supabase().auth.resetPasswordForEmail(email, {
              redirectTo: `${location.origin}/new-password`,
            }),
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
      <Board title="This link has expired" narrow>
        <section className="page">
          <h1 className="title">This link has expired</h1>
          <p>
            Reset links work once and for one hour. <Link to="/reset-password">Send a new one</Link>.
          </p>
        </section>
      </Board>
    )
  return (
    <Form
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
      <Field
        label="New password"
        type="password"
        value={password}
        set={setPassword}
        autoComplete="new-password"
        minLength={8}
      />
    </Form>
  )
}
