import { memo, useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { marksFor } from '../components/marks'
import { api, save } from '../lib/api'
import { useConversation, type Message } from '../lib/conversation'
import { filesOf } from '../lib/job'
import { useSession } from '../lib/session'
import { countdown } from '../lib/time'
import type { Kind } from '../lib/types'
import { useNow } from '../lib/useNow'
import { centred, chatRows, exchange, fileRows, wrap, type Row } from './screen'

// -------- The departures board: one medium board you read and type on --------
// Its tiles are decoration (hidden from screen readers); a hidden mirror below carries the
// same words as real text, and the footer holds real buttons for every action.
export type View =
  | { kind: 'chat' } // the conversation, the checklist and plan, then the skill being written
  | { kind: 'ticket' } // the finished skill
  | { kind: 'list'; title: string; items: { name: string; note?: string }[]; open: (index: number) => void; status?: string }
  | { kind: 'file'; title: string; text: string; download?: () => void; back: { to: string; label: string }; status?: string }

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
      const width = el.clientWidth - (narrow ? 16 : 28) // inside the case's padding
      const cols = Math.min(96, Math.floor(width / (narrow ? 11 : 17)))
      const w = (width - (cols - 1) * 2) / cols
      const h = Math.round(Math.max(w * 1.55, narrow ? 20 : 24))
      const rows = Math.max(8, Math.min(12, Math.floor((innerHeight * (narrow ? 0.46 : 0.4)) / (h + 2))))
      setSize({ cols, rows, h, font: Math.min(w * 2, h * 0.98), narrow })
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

// -------- Flips: a changed tile runs through 3 letters, 45 ms each, rippling left to right --------
// One shared timer drives every flipping tile. It edits the tile's own text node, the one React
// rendered, and ends on the letter React put there.
const ABC = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,?!'-:/()[]>#"
const flipping = new Map<Text, string[]>()
let flipTimer = 0
function flipTick() {
  for (const [letter, queue] of flipping) {
    const next = queue.shift()
    if (next === undefined) flipping.delete(letter)
    else if (next !== letter.data) {
      letter.data = next
      letter.parentElement?.animate([{ transform: 'scaleY(.2)' }, { transform: 'none' }], 45)
    }
  }
  if (!flipping.size) {
    clearInterval(flipTimer)
    flipTimer = 0
  }
}

// -------- One row of tiles; memo, so a streamed word redraws only the rows it changed --------
const TileRow = memo(function TileRow({ row, n, cols, flip }: { row: Row; n: number; cols: number; flip: boolean }) {
  const el = useRef<HTMLDivElement>(null)
  const was = useRef(flip ? '' : row.text) // a flipping board starts blank, so its first words flip in
  useLayoutEffect(() => {
    const before = was.current
    was.current = row.text
    if (!flip || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    el.current!.querySelectorAll('.t').forEach((tile, i) => {
      const letter = tile.firstChild as Text | null
      const from = before[i] ?? ' '
      const to = row.text[i] ?? ' '
      if (!letter || from === to || !ABC.includes(to)) return
      const at = ABC.indexOf(to)
      letter.data = from
      flipping.set(letter, [...Array<string>(i >> 3).fill(from), ...[2, 1, 0].map((k) => ABC[(at - k + ABC.length) % ABC.length])])
    })
    if (flipping.size && !flipTimer) flipTimer = window.setInterval(flipTick, 45)
  }, [row.text, flip])
  return (
    <div ref={el} className={`t-row${row.yours ? ' t-yours' : ''}${row.pick ? ' t-pick' : ''}`} data-row={n}>
      {Array.from({ length: cols }, (_, i) => (
        <span key={i} className="t">{row.text[i] ?? ' '}</span>
      ))}
    </div>
  )
},
// Rows are rebuilt on every render, so compare what they show, not the objects themselves.
(a, b) => a.n === b.n && a.cols === b.cols && a.flip === b.flip && a.row.text === b.row.text && a.row.yours === b.row.yours && a.row.pick === b.row.pick)

export function Terminal({ view }: { view: View }) {
  const c = useConversation()
  const { me } = useSession()
  const now = useNow()
  const box = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const screen = useRef<HTMLDivElement>(null)
  const stuck = useRef(true) // the board is at its newest line, so new lines keep it there
  const { cols, rows, h, font } = useSize(box)
  const [note, setNote] = useState('')
  const [caret, setCaret] = useState(0)
  const [focused, setFocused] = useState(false)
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
  let all: Row[] = []
  let opensAt = 0 // the row a screen opens at
  let follow = false // while writing, the board follows the newest line
  let hint = 'Enter sends.'

  if (view.kind === 'chat' && stage === 'talk') {
    // Only your latest message and its reply; each new exchange replaces the last.
    const last = exchange(c.messages)
    all = sayRows(c.talking ? [...last.slice(-1), { id: -1, from: 'shorthand', text: 'One moment', at: '' }] : last).slice(0, rows)
  } else if (view.kind === 'chat' && stage === 'checks') {
    title = 'Preparing'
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
    const ticketName = `${(job.result?.filename ?? 'skill').replace(/\.(md|zip)$/, '')} / ${current ? fileLabel(current) : 'SKILL.md'}`
    title = job.phase === 'running' ? 'Writing your skill' : view.kind === 'chat' ? 'Ready. Scroll up for messages' : paths.length ? ticketName : 'Ticket'
    if (view.kind === 'ticket' && !paths.length)
      all = centred([{ text: 'NO TICKET YET.' }, { text: 'SEND A MESSAGE, AND YOUR SKILL PRINTS HERE.' }], cols, rows)
    else {
      const head = view.kind === 'chat' ? [...sayRows(c.messages), { text: '' }] : []
      all = [...head, ...ruleRows(), ...fileRows(skillText.replace(/\n$/, ''), cols)]
      follow = view.kind === 'chat' && job.phase === 'running'
      opensAt = follow ? all.length - rows : head.length // the printed ticket opens at its top
    }
    hint = job.phase === 'running' ? 'Writing. Scroll up for earlier messages.' : 'Scroll with the wheel, arrows or Page Up and Down.'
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
    title = view.title.endsWith('.md') ? `${view.title.slice(0, -3)} / SKILL.md` : view.title
    all = view.status ? centred([{ text: view.status.toUpperCase() }], cols, rows) : fileRows(view.text.replace(/\n$/, ''), cols)
    hint = 'Scroll with the wheel, arrows or Page Up and Down.'
  }

  // Blank rows below, so the screen can open with its first line at the top.
  while (all.length < Math.max(rows, opensAt + rows)) all.push({ text: '' })
  const rowH = h + 2
  const screenKey = `${view.kind}:${stage}:${title}:${job.phase}:${current}:${c.messages.length}`
  const showsChatRows = view.kind === 'chat' && stage === 'talk'
  // Chat and lists flip; streamed text and opened files land at once (a flip would garble them).
  const flips = view.kind === 'list' || (view.kind === 'chat' && stage !== 'write')

  // A new screen opens where it should; after that the board scrolls like any page. (Not on
  // every streamed token: while writing, opensAt moves with each one, and you may have scrolled up.)
  const opens = useRef(0)
  useLayoutEffect(() => {
    opens.current = opensAt
  })
  useLayoutEffect(() => {
    screen.current?.scrollTo({ top: opens.current * rowH, behavior: 'instant' })
    stuck.current = true
  }, [screenKey, rowH])
  // While the skill is written, the newest line stays in view unless you scrolled up.
  useLayoutEffect(() => {
    const el = screen.current
    if (el && follow && stuck.current) el.scrollTo({ top: el.scrollHeight, behavior: 'instant' })
  }, [all.length, follow])

  // `by` rows up (Page Up, arrow up) or down, smoothly unless you asked for less motion.
  const move = (by: number) =>
    screen.current?.scrollBy({ top: -by * rowH, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })

  // -------- The two rows you type on --------
  const typed = c.draft.toUpperCase()
  const width = cols * INPUT_ROWS - 2
  const start = Math.max(0, caret - width + 1)
  const entryText = '> ' + (typed || (focused ? '' : 'CLICK AND TYPE ANYTHING')).slice(start, start + width)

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
          <button type="button" className="foot-btn foot-go" onClick={downloadJob}>Save {job.result.filename}</button>
        ) : (
          <button type="button" className="foot-btn foot-go" onClick={c.reword}>Reword and try again</button>
        )}
      </>
    )
  else if (view.kind === 'file')
    actions = (
      <>
        {!view.status && <button type="button" className="foot-btn" onClick={() => copy(view.text, view.title)}>Copy</button>}
        {view.download && <button type="button" className="foot-btn foot-go" onClick={view.download}>Save {view.title}</button>}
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
        <i className="lamp" aria-hidden="true" />
        <i className="lamp" aria-hidden="true" />
        <div className="terminal-bar">
          <span>{title}</span>
          <time dateTime={now.toISOString()}>{now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</time>
        </div>
        <div className="terminal-heads" aria-hidden="true" data-off={showsChatRows ? undefined : ''}>
          {cols > 44 ? (
            <>
              <span style={{ gridColumn: '1 / 6' }}>Time</span>
              <span style={{ gridColumn: '7 / 16' }}>From</span>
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
          ref={screen}
          className="terminal-screen"
          aria-hidden="true"
          style={{ height: rows * rowH - 2 }}
          onScroll={(e) => {
            const el = e.currentTarget
            stuck.current = el.scrollTop + el.clientHeight >= el.scrollHeight - rowH
          }}
          onClick={(e) => {
            const row = (e.target as HTMLElement).closest<HTMLElement>('[data-row]')
            if (row) pick(all[Number(row.dataset.row)])
            input.current?.focus()
          }}
        >
          {all.map((row, n) => (
            <TileRow key={n} row={row} n={n} cols={cols} flip={flips} />
          ))}
        </div>
        <form className="terminal-entry" onSubmit={submit}>
          <div className="terminal-typed" aria-hidden="true">
            {Array.from({ length: cols * INPUT_ROWS }, (_, n) => (
              <span key={n} className={`t t-yours${focused && n === caret - start + 2 ? ' t-cursor' : ''}`}>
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
            autoFocus // as in the reference; a new page still moves focus to itself for screen readers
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
                // The plate shows the two largest units, as in the reference: "Workflow in 2d 04h".
                if (ready) return <span key={k}>{NAMES[k]} ready</span>
                const wait = countdown(new Date(q.next_at!).getTime() - now.getTime()).split(' ').slice(0, 2).join(' ')
                return <span key={k}>{`${NAMES[k]} in ${wait}`}</span>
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
