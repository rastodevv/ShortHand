import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useConversation, type Message } from '../lib/conversation'
import { useSession } from '../lib/session'
import { countdown } from '../lib/time'
import { useNow } from '../lib/useNow'
import { Attach } from './Attach'
import { Landscape } from './Landscape'
import { Scroller } from './Scroller'

// -------- The left half: the landscape, the chat, the message line and the page links --------
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** A message's words, with a limit's countdown filled in. */
const wordsOf = (m: Message, now: Date) =>
  m.nextAt ? `${m.text} The next one is free in ${countdown(new Date(m.nextAt).getTime() - now.getTime())}.` : m.text

/** One line of the chat. Yours lifts off the input; a reply rises word by word. */
function Line({ m, now, fromRef }: { m: Message; now: Date; fromRef: React.RefObject<DOMRect | null> }) {
  const line = useRef<HTMLParagraphElement>(null)
  const mine = m.from === 'you'
  useLayoutEffect(() => {
    const start = fromRef.current
    if (!mine || !start || calm()) return
    fromRef.current = null
    const to = line.current!.getBoundingClientRect()
    line.current!.animate(
      [{ transform: `translate(${start.left - to.left}px, ${start.top - to.top}px) scale(.85)`, opacity: 0.4 }, { transform: 'none', opacity: 1 }],
      { duration: 520, easing: 'cubic-bezier(.2,.9,.2,1)' },
    )
  }, [mine, fromRef])
  const text = wordsOf(m, now)
  return (
    <p ref={line} className={`msg${mine ? ' me' : ''}${m.tone ? ' said-error' : ''}`}>
      <span className="sr-only">{mine ? 'You: ' : 'Shorthand: '}</span>
      {mine
        ? text
        : text.split(' ').map((word, i) => (
            <span key={i}>
              <span className="w" style={{ animationDelay: `${i * 55}ms` }}>
                {word}
              </span>{' '}
            </span>
          ))}
    </p>
  )
}

/** A page link whose label rolls over. */
function Roll({ label }: { label: string }) {
  return (
    <span>
      <span data-t={label}>{label}</span>
    </span>
  )
}

function Quota() {
  const { me } = useSession()
  const now = useNow()
  if (!me || me.role === 'admin') return null
  const waiting = (['single', 'workflow'] as const).filter((k) => me.quota[k].left === 0 && me.quota[k].next_at)
  return (
    <p className="quota">
      {waiting.length ? (
        waiting.map((k) => (
          <span key={k}>
            Next {k === 'single' ? 'skill' : 'workflow'} {countdown(new Date(me.quota[k].next_at!).getTime() - now.getTime())}
          </span>
        ))
      ) : (
        <span>Skill and workflow ready</span>
      )}
      {me.quota.chat && <span>{me.quota.chat.left ?? me.quota.chat.limit} messages left today</span>}
    </p>
  )
}

export function Chat({ onShowPanel }: { onShowPanel: (() => void) | null }) {
  const c = useConversation()
  const { email, me, signOut } = useSession()
  const now = useNow()
  const navigate = useNavigate()
  const input = useRef<HTMLTextAreaElement>(null)
  const from = useRef<DOMRect | null>(null)
  const [sent, setSent] = useState(false) // the arrow flies off

  useEffect(() => {
    if (!sent) return
    const id = setTimeout(() => setSent(false), 500)
    return () => clearTimeout(id)
  }, [sent])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!c.draft.trim() || c.talking || c.busy) return
    from.current = input.current!.getBoundingClientRect()
    setSent(true)
    c.send(c.draft)
    c.setDraft('')
  }

  return (
    <main id="left">
      <Landscape />
      <h1>Shorthand</h1>
      <Scroller follow contentClass="thread-list" id="thread" role="log" label="Conversation">
        {c.messages.length === 0 && <p className="hello">What should your skill do?</p>}
        {c.messages.map((m) => (
          <Line key={m.id} m={m} now={now} fromRef={from} />
        ))}
        {(c.talking || c.job.phase === 'planning') && (
          <div className="wait" role="img" aria-label="Shorthand is working">
            <i />
            <i />
            <i />
            <i />
          </div>
        )}
      </Scroller>
      <form id="ask" onSubmit={submit}>
        <textarea
          id="in"
          ref={input}
          rows={1}
          maxLength={2000}
          enterKeyHint="send"
          aria-label="Message"
          placeholder="Describe a task you repeat"
          value={c.draft}
          onChange={(e) => c.setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault()
              e.currentTarget.form!.requestSubmit()
            }
          }}
        />
        <Attach label="Attach SKILL.md" />
        <button className={`send${sent ? ' go' : ''}`}>
          Send <i aria-hidden="true">→</i>
        </button>
      </form>
      {Object.keys(c.pasted).length > 0 && (
        <ul className="attached" aria-label="Skills you attached">
          {Object.keys(c.pasted).map((name) => (
            <li key={name}>
              <code>{name}</code>
              <button type="button" onClick={() => c.unattach(name)} aria-label={`Remove ${name}`}>
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      {c.formError && c.job.phase !== 'plan' && (
        <p className="ask-error" role="alert">
          {c.formError}
        </p>
      )}
      <div className="foot">
        <nav aria-label="Pages">
          <button
            type="button"
            className="roll"
            disabled={c.busy || c.talking}
            onClick={() => {
              c.reset()
              navigate('/')
              input.current?.focus()
            }}
          >
            <Roll label="New skill" />
          </button>
          <NavLink to="/skills" className="roll">
            <Roll label="My skills" />
          </NavLink>
          <NavLink to="/gallery" className="roll">
            <Roll label="Gallery" />
          </NavLink>
          <NavLink to="/standards" className="roll">
            <Roll label="Standards" />
          </NavLink>
          <NavLink to="/paper" className="roll">
            <Roll label="Paper" />
          </NavLink>
          {me?.role === 'admin' && (
            <NavLink to="/admin" className="roll">
              <Roll label="Review" />
            </NavLink>
          )}
          {email ? (
            <button type="button" className="roll" onClick={() => signOut()}>
              <Roll label="Sign out" />
            </button>
          ) : (
            <NavLink to="/sign-in" className="roll">
              <Roll label="Sign in" />
            </NavLink>
          )}
          {onShowPanel && (
            <button type="button" className="roll only-phone" onClick={onShowPanel}>
              <Roll label="Show skill" />
            </button>
          )}
        </nav>
        <Quota />
      </div>
    </main>
  )
}
