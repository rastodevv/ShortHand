import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Planet } from '../components/Planet'
import { useSession } from '../lib/session'
import { useAction } from '../lib/useAction'
import { supabase } from '../lib/supabase'
import { useTitle } from '../lib/useTitle'
import './Home.css'

// -------- Home: a dithered planet with skills in orbit, and a conversation to start one --------
// Signing in is a message that's already written: check the email and password, then send.
const IN_ORBIT = [
  'weekly-sales-report', 'github-issue-triage', 'release-notes-writer', 'scale-recipe-to-metric',
  'review-pr-security', 'weekly-meeting-report', 'support-email-drafter',
]

function Send({ label }: { label: string }) {
  return (
    <button className="pill-send" aria-label={label}>
      <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true">
        <path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" />
      </svg>
    </button>
  )
}

export function Home() {
  useTitle('')
  const { email: signedIn } = useSession()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [request, setRequest] = useState('')
  const { busy, error, run } = useAction()

  const signIn = (event: FormEvent) => {
    event.preventDefault()
    run(() => supabase().auth.signInWithPassword({ email, password }), () => {})
  }
  const ask = (event: FormEvent) => {
    event.preventDefault()
    if (request.trim()) navigate('/create', { state: { request: request.trim() } })
  }

  return (
    <div className="home">
      <Planet className="home-planet" names={IN_ORBIT} />
      <section className="home-copy">
        <h1 className="display">Teach your agent something new.</h1>
        <p className="home-lede">
          Say what it should do, in your own words. Shorthand plans the skill, writes it, checks it
          against 26 rules and hands you the file.
        </p>

        <section className="home-talk" aria-label="Conversation with Shorthand">
          <ol className="talk" aria-live="polite">
            <li>
              <span className="talk-who">Shorthand</span>
              <span>
                {signedIn
                  ? "You're in. What should your agent learn to do?"
                  : 'Your sign-in is already written below. Fill it in, then send.'}
              </span>
            </li>
            {!signedIn && error && (
              <li role="alert">
                <span className="talk-who">Shorthand</span>
                <span className="error">{error}</span>
              </li>
            )}
          </ol>

          {!signedIn ? (
            <>
              <form className="pill" onSubmit={signIn}>
                <div className="pill-words">
                  <span>Sign me in as</span>
                  <label>
                    <span className="sr-only">Email</span>
                    <input className="chip" type="email" required autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
                  </label>
                  <label>
                    <span className="sr-only">Password</span>
                    <input className="chip chip-short" type="password" required autoComplete="current-password" placeholder="password" value={password} onChange={(e) => setPassword(e.target.value)} />
                  </label>
                </div>
                <Send label={busy ? 'Signing in' : 'Send: sign in'} />
              </form>
              <p className="talk-links small muted">
                New here? <Link to="/sign-up">Create an account</Link> · <Link to="/reset-password">Forgot your password?</Link>
              </p>
            </>
          ) : (
            <form className="pill pill-ask" onSubmit={ask}>
              <label className="pill-words">
                <span className="sr-only">What should your agent learn to do?</span>
                <input value={request} onChange={(e) => setRequest(e.target.value)} placeholder="Every morning, label new GitHub issues as bug, feature or question" />
              </label>
              <Send label="Send: plan it" />
            </form>
          )}
        </section>
      </section>
      <p className="home-caption meta">{IN_ORBIT.length} skills in orbit · yours joins them next</p>
    </div>
  )
}
