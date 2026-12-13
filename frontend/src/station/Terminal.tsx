import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { marksFor } from '../components/marks'
import { api, save } from '../lib/api'
import { useConversation, type Message } from '../lib/conversation'
import { filesOf } from '../lib/job'
import { useSession } from '../lib/session'
import { countdown } from '../lib/time'
import type { Kind } from '../lib/types'
import { useNow } from '../lib/useNow'
import { centred, chatRows, exchange, fileRows, inView, wrap, type Row } from './screen'

// -------- The departures board: one medium board you read and type on --------
// Its tiles are decoration (hidden from screen readers); a hidden mirror below carries the
// same words as real text, and the footer holds real buttons for every action.
export type View =
  | { kind: 'chat' } // the conversation, the checklist and plan, then the skill being written
  | { kind: 'ticket' } // the finished skill
  | { kind: 'list'; title: string; items: { name: string; note?: string }[]; open: (index: number) => void; status?: string }
  | { kind: 'file'; title: string; text: string; download?: () => void; back: { to: string; label: string }; status?: string }

const FLAPS = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,?!'-:/()[]>#"
const INPUT_ROWS = 2
const NAMES: Record<Kind, string> = { single: 'Skill', workflow: 'Workflow' }
const MARK = { pending: ' ', running: '>', done: 'X', failed: '!', skipped: '-' } as const

// SKILL.md; a sub-skill by its name; a bundled file by its own name ("summarize.py").
const fileLabel = (path: string) =>
  path === 'SKILL.md' ? 'SKILL.md' : path.endsWith('/SKILL.md') ? path.split('/').at(-2)! : path.split('/').at(-1)!

/** Rows longer than the board wrap onto the next row, so no words are cut off. */
const fit = (list: Row[], cols: number) => list.flatMap((r) => fileRows(r.text, cols).map((f) => ({ ...r, text: f.text })))

/** A message's words, with a limit's countdown filled in. */
const wordsOf = (m: Message, now: Date) =>
  m.nextAt ? `${m.text} The next one is free in ${countdown(new Date(m.nextAt).getTime() - now.getTime())}.` : m.text

// -------- Size: columns from the width, rows from the height; the station stays in view --------
function useSize(box: React.RefObject<HTMLDivElement | null>) {
  const [size, setSize] = useState({ cols: 48, rows: 10, h: 28, font: 20, narrow: false })
  useEffect(() => {
    const fit = () => {
      const el = box.current
      if (!el) return
      const narrow = innerWidth < 600
      const width = el.clientWidth
      const cols = Math.min(96, Math.floor(width / (narrow ? 11 : 17)))
      const w = (width - (cols - 1) * 2) / cols
      const h = Math.round(Math.max(w * 1.55, narrow ? 20 : 24))
      const rows = Math.max(8, Math.min(12, Math.floor((innerHeight * (narrow ? 0.42 : 0.36)) / (h + 2))))
      setSize({ cols, rows, h, font: Math.min(w * 1.45, h * 0.74), narrow })
    }
    fit()
    const watch = new ResizeObserver(fit)
    watch.observe(box.current!)
    addEventListener('resize', fit)
    return () => {
      watch.disconnect()
      removeEventListener('resize', fit)
    }
  }, [box])
  return size
}

// -------- Tiles: letters ripple left to right as they land; streamed text lands at once --------
function useTiles(target: string[], animate: boolean, cols: number) {
  const key = target.join('\u0000')
  const still = !animate || matchMedia('(prefers-reduced-motion: reduce)').matches
  const [flip, setFlip] = useState<{ key: string; tiles: string[] } | null>(null)
  const last = useRef(target) // what the board showed last: the next flip starts from it
  useEffect(() => {
    const next = key.split('\u0000')
    // Still text (streaming, files) is drawn straight from render: no state, so tokens can't pile up updates.
    if (still) {
      last.current = next
      return
    }
    const before = last.current.length === next.length ? last.current : next.map(() => ' ')
    const queues = next.map((to, n) => {
      const from = before[n]
      if (from === to || !FLAPS.includes(to)) return [to]
      const at = FLAPS.indexOf(to)
      const wait = Array<string>((n % cols) >> 3).fill(from)
      return [from, ...wait, ...[2, 1, 0].map((k) => FLAPS[(at - k + FLAPS.length) % FLAPS.length])]
    })
    const longest = Math.max(1, ...queues.map((q) => q.length))
    let tick = 0
    const id = setInterval(() => {
      tick++
      const now = queues.map((q) => q[Math.min(tick, q.length - 1)])
      last.current = now
      setFlip({ key, tiles: now })
      if (tick >= longest - 1) clearInterval(id)
    }, 45)
    return () => clearInterval(id)
  }, [key, still, cols])
  if (still) return target
  return flip?.key === key ? flip.tiles : last.current
}

export function Terminal({ view }: { view: View }) {
  const c = useConversation()
  const { me } = useSession()
  const now = useNow()
  const box = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const { cols, rows, h, font, narrow } = useSize(box)
  // Where you scrolled to, kept until the screen changes.
  const [scrolled, setScrolled] = useState({ screen: '', top: 0 })
  const [note, setNote] = useState('')
  const [focused, setFocused] = useState(false)
  const [caret, setCaret] = useState(0)
  const { job, stage, kind } = c
  const steps = job.plan?.steps ?? []

  // -------- The finished (or growing) skill: its files, the one in view, its rule check --------
  const files = filesOf(job)
  const paths = Object.keys(files)
  const current = c.shown ?? job.writing ?? (paths.includes('SKILL.md') ? 'SKILL.md' : paths.at(-1)) ?? null
  const skillText = current ? files[current] ?? '' : ''
  const done = job.phase === 'done' && !!job.result
  const marks = done ? marksFor(kind, job.result!.issues ?? []) : []
  const failed = done ? job.result!.issues?.filter((i) => i.severity === 'error') ?? [] : []
  const rules = [`Rules: ${marks.filter((m) => m.state === 'pass').length} of ${marks.length} pass`, ...failed.map((i) => `${i.rule} fails: ${i.message}`)]
  const ruleRows = (): Row[] =>
    done ? [...rules.flatMap((line, n) => wrap(line, cols).map((text) => ({ text, yours: n === 0 && !failed.length }))), { text: '' }] : []

  // -------- What the board shows, by view and stage --------
  const sayRows = (list: Message[]) => chatRows(list.map((m) => ({ ...m, text: wordsOf(m, now) })), cols)
  let title = 'Departures'
  let animate = true
  let all: Row[] = []
  let opensAt = 0 // the row a screen opens at
  let follow = false // while writing, the board follows the newest line
  let hint = 'Type anything. Enter sends.'

  if (view.kind === 'chat' && stage === 'talk') {
    const last = exchange(c.messages)
    all = sayRows(c.talking ? [...last.slice(-1), { id: -1, from: 'shorthand', text: 'One moment', at: '' }] : last)
    opensAt = all.length - rows
  } else if (view.kind === 'chat' && stage === 'checks') {
    title = job.plan ? 'Your plan' : 'Preparing'
    // While planning: the checklist. Once the plan is ready, it takes the board.
    const list: Row[] = job.plan ? [] : job.planTasks.map((t) => ({ text: `[${MARK[t.status]}] ${t.label.toUpperCase()}` }))
    if (job.plan) {
      list.push(...wrap(job.plan.summary, Math.min(cols - 4, 56)).map((text) => ({ text })), { text: '' })
      for (const [n, k] of [['1', 'single'], ['2', 'workflow']] as const)
        list.push({
          text: `${kind === k ? '>' : ' '} ${n} ${k === 'single' ? 'ONE SKILL' : 'WORKFLOW'}${job.recommended === k ? ' (SUGGESTED)' : ''}`,
          yours: kind === k,
          pick: n,
        })
      if (kind === 'workflow') {
        // The stops on a rail line, then the terminus: the result it arrives at.
        list.push({ text: '' })
        steps.forEach((s, i) => {
          const mine = c.have.has(s.skill)
          const state = mine ? (s.skill in c.pasted ? 'YOURS, ATTACHED' : 'YOURS') : 'WRITE IT'
          list.push({ text: `${String(i + 3).padStart(2)} =O= ${s.skill}  ${state}`, yours: mine, pick: String(i + 3) })
        })
        list.push({ text: `   =#= ARRIVES AT ${job.plan.final_output.replaceAll('_', '-').toUpperCase()}` })
      } else list.push({ text: '' })
      list.push({ text: `TYPE GO TO WRITE THE ${kind === 'single' ? 'SKILL' : 'WORKFLOW'}`, yours: true })
      hint = kind === 'workflow' ? 'Type 1 or 2 to choose, a stop’s number to switch it, or go.' : 'Type 1 or 2 to choose, or go to write it.'
    }
    const fitted = fit(list, cols)
    all = fitted.length <= rows ? centred(fitted, cols, rows) : fitted
  } else if (view.kind === 'chat' || view.kind === 'ticket') {
    // Writing, or the printed ticket: the conversation above, then the rule check and the skill in its own case.
    title = job.phase === 'running' ? `Writing ${current ? fileLabel(current) : 'your skill'}` : job.result?.filename ?? 'Ticket'
    animate = false
    if (view.kind === 'ticket' && !paths.length)
      all = centred([{ text: 'NO TICKET YET.' }, { text: 'SEND A MESSAGE, AND YOUR SKILL PRINTS HERE.' }], cols, rows)
    else {
      const head = view.kind === 'chat' ? [...sayRows(c.messages), { text: '' }] : []
      all = [...head, ...ruleRows(), ...fileRows(skillText.replace(/\n$/, ''), cols)]
      follow = view.kind === 'chat' && job.phase === 'running'
      opensAt = follow ? all.length - rows : head.length // the printed ticket opens at its top
    }
    hint = job.phase === 'running' ? 'Writing. Scroll up for earlier messages once it’s done.' : 'Scroll with the wheel, arrows or Page Up and Down.'
  } else if (view.kind === 'list') {
    title = view.title
    all = view.status
      ? centred([{ text: view.status.toUpperCase() }], cols, rows)
      : [
          ...fit(view.items.map((it, i) => ({ text: `${String(i + 1).padStart(2)}. ${it.name}${it.note ? `  ${it.note}` : ''}`.toUpperCase(), pick: String(i + 1) })), cols),
          { text: '' },
          { text: 'CLICK A NAME OR TYPE ITS NUMBER', yours: true },
        ]
    hint = 'Type a number to open that skill.'
  } else {
    title = view.title
    animate = false
    all = view.status ? centred([{ text: view.status.toUpperCase() }], cols, rows) : fileRows(view.text.replace(/\n$/, ''), cols)
    hint = 'Scroll with the wheel, arrows or Page Up and Down.'
  }

  // A new screen (or a new line in it) opens where it should; scrolling moves from there.
  const screenKey = `${view.kind}:${stage}:${title}:${job.phase}:${current}:${c.messages.length}`
  const shown = inView(all, follow || scrolled.screen !== screenKey ? opensAt : scrolled.top, rows)
  const top = shown.top
  const canScroll = all.length > rows
  const showsChatRows = view.kind === 'chat' && stage === 'talk'

  // `by` rows up (PageUp, wheel up) or down; not while the skill is still being written.
  const move = (by: number) => {
    if (canScroll && !follow) setScrolled({ screen: screenKey, top: Math.max(0, Math.min(all.length - rows, top - by)) })
  }

  // -------- Tiles: the screen, then the two rows you type on --------
  const screenChars = Array.from({ length: cols * rows }, (_, n) => shown.rows[Math.floor(n / cols)]?.text[n % cols] ?? ' ')
  const tiles = useTiles(screenChars, animate, cols)
  const typed = c.draft.toUpperCase()
  const width = cols * INPUT_ROWS - 2
  const start = Math.max(0, caret - width + 1)
  const entryText = '> ' + (typed || (focused ? '' : narrow ? 'TAP AND TYPE' : 'CLICK AND TYPE ANYTHING')).slice(start, start + width)

  // -------- Typing: commands for the screen in view, otherwise a chat message --------
  const submit = (event: FormEvent) => {
    event.preventDefault()
    const words = c.draft.trim()
    const word = words.toLowerCase()
    if (view.kind === 'list' && view.items[Number(words) - 1]) {
      c.setDraft('')
      return view.open(Number(words) - 1)
    }
    if (view.kind === 'chat' && stage === 'checks' && job.phase === 'plan') {
      const stop = steps[Number(words) - 3]
      if (word === '1' || word === '2' || word === 'go' || stop) {
        c.setDraft('')
        if (word === '1') c.setKind('single')
        else if (word === '2') c.setKind('workflow')
        else if (word === 'go') c.run()
        else if (kind === 'workflow') c.toggleHave(stop.skill, !c.have.has(stop.skill))
        return
      }
    }
    if (word === 'resume' && job.phase === 'stopped' && job.jobId && job.message !== 'quota') {
      c.setDraft('')
      return c.resume()
    }
    if (!words || c.talking || c.busy) return
    c.send(words)
    c.setDraft('')
  }

  // A click on a numbered row does what typing its number would.
  const pick = (row: Row | undefined) => {
    if (!row?.pick) return
    if (view.kind === 'list') return view.open(Number(row.pick) - 1)
    if (row.pick === '1') c.setKind('single')
    else if (row.pick === '2') c.setKind('workflow')
    else {
      const stop = steps[Number(row.pick) - 3]
      if (stop) c.toggleHave(stop.skill, !c.have.has(stop.skill))
    }
  }

  // -------- Footer: real buttons, in normal case --------
  const copy = (text: string, what: string) =>
    navigator.clipboard.writeText(text).then(
      () => setNote(`Copied ${what}.`),
      () => setNote('Copying is blocked here. Select the text below the board, or download the file.'),
    )
  const downloadJob = () => {
    setNote('')
    api.jobFile(job.jobId!).then(save, () => setNote("Couldn't download the file. Try again."))
  }
  const finished = (view.kind === 'ticket' || (view.kind === 'chat' && stage === 'write')) && done
  let actions: ReactNode = null
  if (view.kind === 'chat' && stage === 'checks' && job.phase === 'plan')
    actions = (
      <>
        <div className="row" role="group" aria-label="What to write">
          {(['single', 'workflow'] as Kind[]).map((k) => (
            <button key={k} type="button" className="foot-btn" aria-pressed={kind === k} onClick={() => c.setKind(k)}>
              {k === 'single' ? 'One skill' : 'Workflow'}
              {job.recommended === k && ' (suggested)'}
            </button>
          ))}
        </div>
        <button type="button" className="foot-btn foot-go" onClick={c.run}>
          {kind === 'single' ? 'Write the skill' : 'Write the workflow'}
        </button>
        <button type="button" className="foot-btn" onClick={c.reset}>Start over</button>
      </>
    )
  else if (finished)
    actions = (
      <>
        {paths.length > 1 && (
          <div className="row" role="group" aria-label="Files">
            {paths.map((p) => (
              <button key={p} type="button" className="foot-btn" aria-pressed={p === current} onClick={() => c.setShown(p)}>
                {fileLabel(p)}
              </button>
            ))}
          </div>
        )}
        <button type="button" className="foot-btn" onClick={() => copy(skillText, current ? fileLabel(current) : 'the file')}>Copy</button>
        {job.result?.ok ? (
          <button type="button" className="foot-btn foot-go" onClick={downloadJob}>Download {job.result.filename}</button>
        ) : (
          <button type="button" className="foot-btn foot-go" onClick={c.reword}>Reword and try again</button>
        )}
      </>
    )
  else if (view.kind === 'file')
    actions = (
      <>
        {!view.status && <button type="button" className="foot-btn" onClick={() => copy(view.text, view.title)}>Copy</button>}
        {view.download && <button type="button" className="foot-btn foot-go" onClick={view.download}>Download {view.title}</button>}
        <Link to={view.back.to} className="foot-btn">{view.back.label}</Link>
      </>
    )
  else if (view.kind === 'chat')
    actions = (
      <>
        {job.phase === 'stopped' && job.jobId && job.message !== 'quota' && (
          <button type="button" className="foot-btn foot-go" onClick={c.resume}>Resume</button>
        )}
        {job.phase === 'plan' && stage === 'talk' && (
          <button type="button" className="foot-btn" onClick={() => c.setStage('checks')}>Back to the plan</button>
        )}
        {job.phase === 'done' && stage === 'talk' && <Link to="/ticket" className="foot-btn">Open the ticket</Link>}
      </>
    )

  const chatty = view.kind === 'chat'
  return (
    <section className="terminal" aria-label={title}>
      <div className="terminal-case" ref={box} style={{ '--cols': cols, '--h': `${h}px`, '--f': `${font}px` } as React.CSSProperties}>
        <div className="terminal-bar">
          <span>{title}</span>
          <time dateTime={now.toISOString()}>{now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</time>
        </div>
        <div className="terminal-heads" aria-hidden="true" data-off={showsChatRows ? undefined : ''}>
          {cols > 44 ? (
            <>
              <span style={{ gridColumn: '1 / 7' }}>Time</span>
              <span style={{ gridColumn: '7 / 17' }}>From</span>
              <span style={{ gridColumn: '17 / -1' }}>Message</span>
            </>
          ) : (
            <>
              <span style={{ gridColumn: '1 / 5' }}>From</span>
              <span style={{ gridColumn: '5 / -1' }}>Message</span>
            </>
          )}
        </div>
        <div
          className="terminal-screen"
          aria-hidden="true"
          onClick={(e) => {
            const grid = e.currentTarget.getBoundingClientRect()
            pick(shown.rows[Math.floor((e.clientY - grid.top) / (h + 2))])
            input.current?.focus()
          }}
          onWheel={(e) => move(e.deltaY < 0 ? 2 : -2)}
        >
          {tiles.map((ch, n) => (
            <span key={n} className={`t ${shown.rows[Math.floor(n / cols)]?.yours ? 't-yours' : ''} ${shown.rows[Math.floor(n / cols)]?.pick ? 't-pick' : ''}`}>
              {/* A new key restarts the flip each time the letter changes. */}
              {animate ? <b key={ch}>{ch}</b> : ch}
            </span>
          ))}
        </div>
        {canScroll && (
          <p className="terminal-more" aria-hidden="true">
            {top > 0 ? 'More above' : ''}
            {top + rows < all.length ? `${top > 0 ? ' · ' : ''}More below` : ''}
          </p>
        )}
        <form className="terminal-entry" onSubmit={submit}>
          <div className="terminal-typed" aria-hidden="true">
            {Array.from({ length: cols * INPUT_ROWS }, (_, n) => (
              <span key={n} className={`t t-yours ${focused && n === caret - start + 2 ? 't-cursor' : ''}`}>
                {entryText[n] ?? ' '}
              </span>
            ))}
          </div>
          {/* The real box sits over the tiles, so typing, paste and phone keyboards just work. */}
          <input
            ref={input}
            id="message-box"
            className="terminal-input"
            autoComplete="off"
            enterKeyHint="send"
            maxLength={2000}
            aria-label="Message. Press Enter to send."
            aria-describedby="board-hint"
            value={c.draft}
            onChange={(e) => {
              c.setDraft(e.target.value)
              setCaret(e.target.selectionStart ?? e.target.value.length)
            }}
            onSelect={(e) => setCaret(e.currentTarget.selectionStart ?? 0)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onKeyDown={(e) => {
              const by = { PageUp: rows - 1, PageDown: 1 - rows, ArrowUp: 1, ArrowDown: -1 }[e.key]
              if (by) {
                e.preventDefault()
                move(by)
              }
            }}
          />
        </form>
        <div className="terminal-foot">
          {me && me.role !== 'admin' && (
            <span className="foot-quota">
              {(Object.keys(NAMES) as Kind[]).map((k) => {
                const q = me.quota[k]
                const ready = q.left !== 0 || !q.next_at
                return <span key={k}>{ready ? `${NAMES[k]} ready` : `${NAMES[k]} in ${countdown(new Date(q.next_at!).getTime() - now.getTime())}`}</span>
              })}
              {me.quota.chat && <span>{me.quota.chat.left ?? me.quota.chat.limit} messages left today</span>}
            </span>
          )}
          {chatty && (
            <label className="foot-btn foot-attach">
              Attach SKILL.md
              <input type="file" accept=".md,text/markdown,text/plain" className="sr-only" onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) c.attach(file)
                e.target.value = ''
              }} />
            </label>
          )}
          {chatty && Object.keys(c.pasted).length > 0 && (
            <ul className="foot-attached" aria-label="Skills you attached">
              {Object.keys(c.pasted).map((name) => (
                <li key={name}>
                  <code>{name}</code>
                  <button type="button" className="foot-btn" onClick={() => c.unattach(name)} aria-label={`Remove ${name}`}>×</button>
                </li>
              ))}
            </ul>
          )}
          {actions}
          {chatty && <Link to="/earlier" className="foot-btn">Earlier messages</Link>}
          {c.formError && chatty && <p className="foot-error" role="alert">{c.formError}</p>}
          {note && <p role="status">{note}</p>}
          <p id="board-hint" className="foot-hint">{hint}</p>
        </div>
      </div>

      {/* -------- The same words as real text, for screen readers -------- */}
      <div className="sr-only">
        {view.kind === 'chat' && (
          <ol role="log" aria-live="polite" aria-label="Conversation">
            {c.messages.map((m) => (
              <li key={m.id} className={m.tone ? 'said-error' : ''}>{`${m.from === 'you' ? 'You' : 'Shorthand'}: ${wordsOf(m, now)}`}</li>
            ))}
          </ol>
        )}
        {view.kind === 'chat' && stage === 'checks' && (
          <div role="status" aria-label="Your request">
            {job.planTasks.map((t) => <p key={t.id}>{`${t.label}: ${t.status}`}</p>)}
            {job.plan && <p>{job.plan.summary} {kind === 'workflow' ? 'Workflow' : 'One skill'} chosen. {hint}</p>}
            {kind === 'workflow' && steps.map((s, i) => <p key={s.skill}>{`Stop ${i + 3}: ${s.skill}, ${c.have.has(s.skill) ? 'yours' : 'to write'}.`}</p>)}
            {kind === 'workflow' && job.plan && <p>{`It arrives at ${job.plan.final_output.replaceAll('_', '-')}.`}</p>}
          </div>
        )}
        {(view.kind === 'ticket' || (view.kind === 'chat' && stage === 'write')) && paths.length > 0 && (
          <section aria-label="Your skill">
            <p role="status">{job.phase === 'running' ? 'Writing your skill.' : done ? (job.result?.ok ? 'Your skill is ready.' : 'Some rules still fail.') : ''}</p>
            <pre>{skillText}</pre>
            {done && rules.map((line) => <p key={line}>{line}</p>)}
          </section>
        )}
        {view.kind === 'list' && (
          <ol aria-label={view.title}>
            {view.status ? <li>{view.status}</li> : view.items.map((it, i) => <li key={i}>{`${i + 1}. ${it.name}${it.note ? `, ${it.note}` : ''}`}</li>)}
          </ol>
        )}
        {view.kind === 'file' && (
          <section aria-label={`${view.title}, as text`}>
            <pre>{view.status ?? view.text}</pre>
          </section>
        )}
      </div>
    </section>
  )
}
