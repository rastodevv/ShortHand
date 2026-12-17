import { useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { useConversation, type Message } from '../lib/conversation'
import { countdown } from '../lib/time'
import { useNow } from '../lib/useNow'
import { Attach } from './Attach'
import { pulse } from './progress'
import { Scroller } from './Scroller'

// -------- The chat column: the top bar, the conversation and the composer --------
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const STARTS = ['Sort my client emails', 'Turn meeting notes into actions', 'Review my pull requests']

/** A message's words, with a limit's countdown filled in. */
const wordsOf = (m: Message, now: Date) =>
  m.nextAt ? `${m.text} The next one is free in ${countdown(new Date(m.nextAt).getTime() - now.getTime())}.` : m.text

/** One message. Yours lifts out of the composer; a reply fades in word by word. */
function Line({ m, now, fromRef }: { m: Message; now: Date; fromRef: React.RefObject<DOMRect | null> }) {
  const bubble = useRef<HTMLDivElement>(null)
  const mine = m.from === 'you'
  useLayoutEffect(() => {
    const from = fromRef.current
    if (!mine || !from || calm()) return
    fromRef.current = null
    const to = bubble.current!.getBoundingClientRect()
    bubble.current!.animate(
      [
        { transform: `translate(${from.left + 14 - to.left}px,${from.top + 10 - to.top}px)`, background: 'transparent', borderColor: 'transparent' },
        { transform: 'translate(0,-6px) scale(1.03)', offset: 0.75 },
        { transform: 'none' },
      ],
      { duration: 520, easing: 'cubic-bezier(.25,.9,.25,1)' },
    )
  }, [mine, fromRef])
  const text = wordsOf(m, now)
  if (mine)
    return (
      <div className="mine">
        <div className="me" ref={bubble}>
          <span className="sr-only">You: </span>
          {text}
        </div>
      </div>
    )
  return (
    <div className={`bot${m.tone ? ' said-error' : ''}`}>
      <span className="sr-only">Shorthand: </span>
      {text.split(' ').map((word, i) => (
        <span key={i} className="w" style={{ animationDelay: `${i * 40}ms` }}>
          {word}{' '}
        </span>
      ))}
    </div>
  )
}

export function Thinking({ label = 'Thinking' }: { label?: string }) {
  return (
    <div className="think" role="status">
      <div className="cube" aria-hidden="true">
        {Array.from({ length: 6 }, (_, i) => (
          <i key={i} />
        ))}
      </div>
      <span className="shine">{label}</span>
    </div>
  )
}

export function Chat({ onMenu, onShowPanel }: { onMenu: () => void; onShowPanel: (() => void) | null }) {
  const c = useConversation()
  const now = useNow()
  const form = useRef<HTMLFormElement>(null)
  const from = useRef<DOMRect | null>(null)
  const [sent, setSent] = useState(false) // the arrow flies off
  const working = c.talking || c.busy

  const send = (text: string) => {
    if (!text.trim() || working) return
    from.current = form.current!.getBoundingClientRect()
    setSent(true)
    setTimeout(() => setSent(false), 500)
    pulse()
    c.send(text)
    c.setDraft('')
  }
  const submit = (event: FormEvent) => {
    event.preventDefault()
    send(c.draft)
  }

  return (
    <main id="main" className={working ? 'working' : undefined}>
      <div className="top">
        <button type="button" id="menu" className="btn" aria-label="Menu" aria-controls="side" onClick={onMenu}>
          ☰
        </button>
        <span className="title">{c.request ? c.request.slice(0, 60) : 'New skill'}</span>
        <span className="status">{working ? 'Working' : 'Ready'}</span>
        {onShowPanel && (
          <button type="button" className="btn" onClick={onShowPanel}>
            Show skill
          </button>
        )}
      </div>
      <Scroller follow contentClass="thread" id="thread" role="log" label="Conversation">
        {c.messages.length === 0 && (
          <div className="empty">
            <h1>What should your skill do?</h1>
            <p>Describe a task you repeat.</p>
            <div className="starts">
              {STARTS.map((s) => (
                <button key={s} type="button" onClick={() => send(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {c.messages.map((m) => (
          <Line key={m.id} m={m} now={now} fromRef={from} />
        ))}
        {(c.talking || c.job.phase === 'planning') && <Thinking />}
      </Scroller>
      <form id="ask" ref={form} onSubmit={submit}>
        <textarea
          id="in"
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
        <div className="under">
          <Attach label="Attach SKILL.md" />
          <kbd>Enter to send</kbd>
          <button className={`send${sent ? ' go' : ''}`} aria-label="Send">
            <span aria-hidden="true">↑</span>
          </button>
        </div>
      </form>
    </main>
  )
}
