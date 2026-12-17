import { useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useConversation, type Message } from '../lib/conversation'
import { countdown } from '../lib/time'
import { useNow } from '../lib/useNow'
import { Attach } from './Attach'
import { CloseIcon, MenuIcon, StopIcon, UpIcon } from './icons'
import { JobView } from './JobView'
import { pulse } from './progress'
import { toast } from './notify'
import { Scroller } from './Scroller'

// -------- The chat column: the top bar, the conversation and the composer --------
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const STARTS = ['Sort my client emails', 'Turn meeting notes into actions', 'Review my pull requests']

/** A message's words, with a limit's countdown filled in. */
const wordsOf = (m: Message, now: Date) =>
  m.nextAt ? `${m.text} The next one is free in ${countdown(new Date(m.nextAt).getTime() - now.getTime())}.` : m.text

/** One message. Yours lifts out of the composer; a reply fades in word by word. */
function Line({ m, now, fromRef, edit, retry }: { m: Message; now: Date; fromRef: React.RefObject<DOMRect | null>; edit?: () => void; retry?: () => void }) {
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
        {edit && (
          <button type="button" className="tiny" onClick={edit}>
            Edit<span className="sr-only"> your last message</span>
          </button>
        )}
        <div className="me" ref={bubble}>
          <span className="sr-only">You: </span>
          {text}
        </div>
      </div>
    )
  return (
    <div className="turn">
      <div className={`bot${m.tone ? ' said-error' : ''}`}>
        <span className="sr-only">Shorthand: </span>
        {text.split(' ').map((word, i) => (
          <span key={i} className="w" style={{ animationDelay: `${i * 40}ms` }}>
            {word}{' '}
          </span>
        ))}
      </div>
      {retry && (
        <button type="button" className="tiny" onClick={retry}>
          Retry<span className="sr-only"> the last reply</span>
        </button>
      )}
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

// The slash menu's commands.
const COMMANDS: [string, string][] = [
  ['/new', 'Start a new skill'],
  ['/skills', 'Open My skills'],
  ['/gallery', 'Open the gallery'],
  ['/search', 'Search everything (Ctrl K)'],
  ['/attach', 'Attach a SKILL.md'],
]

export function Chat({ onMenu, onOpen }: { onMenu: () => void; onOpen: (path: string) => void }) {
  const c = useConversation()
  const now = useNow()
  const form = useRef<HTMLFormElement>(null)
  const from = useRef<DOMRect | null>(null)
  const [sent, setSent] = useState(false) // the arrow flies off
  const [at, setAt] = useState(0) // the slash menu's chosen line
  const navigate = useNavigate()
  const working = c.talking || c.busy
  const slash = c.draft.startsWith('/') && !c.draft.includes(' ') ? COMMANDS.filter(([k]) => k.startsWith(c.draft)) : []
  const pick = Math.min(at, Math.max(0, slash.length - 1))
  const command = (name: string) => {
    c.setDraft('')
    if (name === '/new') {
      c.reset()
      navigate('/')
    }
    else if (name === '/skills') navigate('/skills')
    else if (name === '/gallery') navigate('/gallery')
    else if (name === '/search') dispatchEvent(new Event('palette'))
    else if (name === '/attach') form.current?.querySelector<HTMLInputElement>('.attach input')?.click()
  }
  const lastMine = c.messages.findLastIndex((m) => m.from === 'you')
  const last = c.messages.at(-1)
  // The job sits where it started in the conversation; anything said after it comes below it.
  const [anchor, setAnchor] = useState<number | null>(null)
  const [phase, setPhase] = useState(c.job.phase)
  if (phase !== c.job.phase) {
    setPhase(c.job.phase)
    if (c.job.phase === 'compose') setAnchor(null)
    else if (phase === 'compose') setAnchor(c.messages.length)
  }
  const cut = anchor ?? c.messages.length
  const line = (m: (typeof c.messages)[number], i: number) => (
    <Line
      key={m.id}
      m={m}
      now={now}
      fromRef={from}
      edit={i === lastMine && !working ? c.editLast : undefined}
      retry={m === last && m.from === 'shorthand' && !m.tone && !working && c.job.phase === 'compose' ? c.retry : undefined}
    />
  )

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
    if (c.stoppable) return c.stop()
    if (c.draft.startsWith('/')) {
      const found = COMMANDS.find(([k]) => k === c.draft.trim()) ?? slash[pick]
      return found ? command(found[0]) : toast('No such command')
    }
    send(c.draft)
  }

  return (
    <main id="main" className={working ? 'working' : undefined}>
      <div className="top">
        <button type="button" id="menu" className="btn" aria-label="Menu" aria-controls="side" onClick={onMenu}>
          <MenuIcon />
        </button>
        <span className="title">{c.request ? c.request.slice(0, 60) : 'New skill'}</span>
        <span className="status">{working ? 'Working' : 'Ready'}</span>
      </div>
      <Scroller follow contentClass="thread" id="thread" role="log" label="Conversation">
        {c.messages.length === 0 && (
          <div className="empty">
            <h1>What should your skill do?</h1>
            <p>Describe a task you repeat</p>
            <div className="starts">
              {STARTS.map((s) => (
                <button key={s} type="button" onClick={() => send(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {c.messages.slice(0, cut).map((m, i) => line(m, i))}
        {c.job.phase === 'planning' && <Thinking />}
        <JobView onOpen={onOpen} />
        {c.messages.slice(cut).map((m, i) => line(m, cut + i))}
        {c.talking && <Thinking />}
      </Scroller>
      {slash.length > 0 && (
        <div id="slash" role="listbox" aria-label="Commands">
          {slash.map(([k, note], i) => (
            <div key={k} role="option" aria-selected={i === pick} className="item" onMouseDown={(e) => (e.preventDefault(), command(k))}>
              {k}
              <small>{note}</small>
            </div>
          ))}
        </div>
      )}
      <form id="ask" ref={form} onSubmit={submit}>
        <textarea
          id="in"
          rows={1}
          maxLength={2000}
          enterKeyHint="send"
          aria-label="Message"
          placeholder="Describe a task you repeat, or type / for commands"
          aria-autocomplete="list"
          aria-controls={slash.length ? 'slash' : undefined}
          value={c.draft}
          onChange={(e) => {
            c.setDraft(e.target.value)
            setAt(0)
          }}
          onKeyDown={(e) => {
            if (slash.length && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
              e.preventDefault()
              return setAt((pick + (e.key === 'ArrowDown' ? 1 : -1) + slash.length) % slash.length)
            }
            if (e.key === 'Escape' && c.stoppable) return c.stop()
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
                  <CloseIcon />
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
          <span className="hint">
            <kbd>Enter</kbd> to send
          </span>
          <button className={`send${sent ? ' go' : ''}${c.stoppable ? ' stop' : ''}`} aria-label={c.stoppable ? 'Stop' : 'Send'}>
            <span>{c.stoppable ? <StopIcon /> : <UpIcon />}</span>
          </button>
        </div>
      </form>
    </main>
  )
}
