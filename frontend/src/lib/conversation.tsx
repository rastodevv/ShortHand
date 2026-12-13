import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { trainArrives } from '../station/train'
import { api, ApiError } from './api'
import { initialJob, onEvent, type JobState } from './job'
import { useSession } from './session'
import type { ApiEvent } from './sse'
import { chatHistory, nameOf, type Message } from './history'
import type { Kind, Plan } from './types'

// -------- The conversation: chat until the task is clear, then the job flow, in one place --------
// It sits above the routes, so it survives moving between the station's signs.
export type { Message }

const PENDING = 'shorthand.pending' // a message typed while signed out, kept until sign-in
const now = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

/** What the chat board shows: one exchange, the checklist and plan, or the skill being written. */
export type Stage = 'talk' | 'checks' | 'write'

type Conversation = {
  messages: Message[]
  stage: Stage
  setStage: (stage: Stage) => void
  talking: boolean
  job: JobState
  request: string
  kind: Kind
  have: Set<string>
  pasted: Record<string, string>
  formError: string
  started: number
  shown: string | null
  busy: boolean // a plan or a run is streaming: new messages wait
  draft: string // the message box's text
  setDraft: (text: string) => void
  reword: () => void // start again with the request back in the message box
  send: (text: string) => void
  attach: (file: File) => void
  unattach: (name: string) => void
  setKind: (kind: Kind) => void
  toggleHave: (skill: string, owned: boolean) => void
  run: () => void
  resume: () => void
  reset: () => void
  setShown: (path: string | null) => void
}

const Context = createContext<Conversation | null>(null)
let nextId = 1

export function ConversationProvider({ children }: { children: ReactNode }) {
  const { email, refreshMe } = useSession()
  const navigate = useNavigate()
  const location = useLocation()
  const [messages, setMessages] = useState<Message[]>([
    { id: nextId++, from: 'shorthand', text: 'Hi. What are we making? Describe a task you repeat.', at: now() },
  ])
  const [stage, setStage] = useState<Stage>('talk')
  const [talking, setTalking] = useState(false)
  const [job, setJob] = useState<JobState>(initialJob)
  const [request, setRequest] = useState('')
  const [kind, setKind] = useState<Kind>('single')
  const [have, setHave] = useState<Set<string>>(new Set())
  const [pasted, setPasted] = useState<Record<string, string>>({})
  const sentWithPlan = useRef<string[]>([]) // skills attached before planning went with the request
  const [formError, setFormError] = useState('')
  const [started, setStarted] = useState(0)
  const [shown, setShown] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  // The latest values, for callbacks that run after a render (streams, the chat call).
  const latest = useRef(messages)
  const pastedRef = useRef(pasted)
  useEffect(() => {
    latest.current = messages
    pastedRef.current = pasted
  })

  const say = useCallback((text: string, extra: Partial<Message> = {}) => {
    setMessages((list) => [...list, { id: nextId++, from: 'shorthand', text, at: now(), ...extra }])
  }, [])

  // -------- The job stream: fold each event in; turn failures into a stopped job --------
  const listen = useCallback(
    (e: ApiEvent) => {
      setJob((s) => onEvent(s, e))
      if (e.type === 'result' || e.type === 'blocked') refreshMe() // the quota changed
      if (e.type === 'plan') {
        const plan = e.plan as Plan
        setKind(e.recommended as Kind)
        setHave(new Set(plan.steps.filter((s) => s.existing || s.skill in pastedRef.current).map((s) => s.skill)))
      }
    },
    [refreshMe],
  )

  const streamInto = useCallback(
    async (phase: JobState['phase'], call: () => Promise<void>) => {
      setJob((s) => ({ ...s, phase }))
      try {
        await call()
        // A stream that ends while still in this phase ended without a result: the connection dropped.
        setJob((s) => (s.phase === phase ? { ...s, phase: 'stopped', message: 'Lost the connection. Your job is saved; resume it.' } : s))
      } catch (err) {
        const e = err instanceof ApiError ? err : new ApiError(0, 'Lost the connection. Your job is saved; resume it.')
        if (e.status === 429) setJob((s) => ({ ...s, phase: 'stopped', message: 'quota', nextAt: e.nextAt ?? null }))
        else if (e.status === 403) setJob((s) => ({ ...s, phase: 'blocked', reasons: ["One of the skills you pasted didn't pass the safety check."] }))
        else setJob((s) => ({ ...s, phase: 'stopped', message: e.message }))
      } finally {
        refreshMe()
      }
    },
    [refreshMe],
  )

  const plan = useCallback(
    (task: string) => {
      setRequest(task)
      setJob(initialJob)
      setShown(null)
      setFormError('')
      setStage('checks') // the board clears to the safety check and the plan
      sentWithPlan.current = Object.keys(pastedRef.current)
      streamInto('planning', () => api.newJob(task, pastedRef.current, listen))
    },
    [listen, streamInto],
  )

  // -------- Chat: one message, one reply; a clear task goes straight to planning --------
  const talk = useCallback(async () => {
    setTalking(true)
    try {
      const answer = await api.chat(chatHistory(latest.current))
      if (answer.type === 'blocked') {
        say(`Stopped by the safety check: ${answer.reasons.join(' ')} Blocked messages count toward today's limit.`, { tone: 'error' })
        return
      }
      say(answer.reply)
      if (answer.ready && answer.task) plan(answer.task)
    } catch (err) {
      const e = err instanceof ApiError ? err : new ApiError(0, "Can't reach Shorthand. Check your connection and try again.")
      say(e.message, { tone: 'error', nextAt: e.status === 429 ? e.nextAt : undefined })
    } finally {
      setTalking(false)
      refreshMe()
    }
  }, [plan, refreshMe, say])

  const busy = job.phase === 'planning' || job.phase === 'running'

  const send = useCallback(
    (text: string) => {
      const words = text.trim()
      if (!words || talking || busy) return
      const mine = { id: nextId++, from: 'you' as const, text: words, at: now() }
      latest.current = [...latest.current, mine]
      setMessages((list) => [...list, mine])
      setStage('talk')
      trainArrives()
      if (!email) {
        // Signed out: keep the message, ask them to sign in, and send it once they're in.
        sessionStorage.setItem(PENDING, words)
        say('Sign in to send this. Your message is kept, and it goes out as soon as you’re in.', { tone: 'error' })
        navigate('/sign-in', { state: { from: '/' } })
        return
      }
      if (location.pathname !== '/') navigate('/')
      talk()
    },
    [busy, email, location.pathname, navigate, say, talk, talking],
  )

  // After sign-in, send the message that was waiting.
  useEffect(() => {
    const waiting = sessionStorage.getItem(PENDING)
    if (!email || !waiting) return
    sessionStorage.removeItem(PENDING) // removed at once, so it's sent only once
    if (!latest.current.some((m) => m.from === 'you' && m.text === waiting)) {
      const mine = { id: nextId++, from: 'you' as const, text: waiting, at: now() }
      latest.current = [...latest.current, mine]
      setMessages((list) => [...list, mine])
    }
    navigate('/')
    talk()
  }, [email, navigate, talk])

  // -------- Job outcomes become Shorthand's lines on the board, in the chat --------
  const phaseBefore = useRef(job.phase)
  useEffect(() => {
    if (phaseBefore.current === job.phase) return
    phaseBefore.current = job.phase
    if (job.phase === 'blocked') {
      say(`Stopped by the safety check: ${job.reasons.join(' ')} Blocked requests count toward today's limit.`, { tone: 'error' })
      setStage('talk')
    } else if (job.phase === 'stopped') {
      if (job.message === 'quota')
        say("You've used your requests for now. The limits are one skill a day and one workflow every three days; requests that fail don't count.", {
          tone: 'error',
          nextAt: job.nextAt ?? undefined,
        })
      else say(job.jobId ? `${job.message} Type resume, or use Resume below.` : job.message, { tone: 'error' })
      setStage('talk')
    } else if (job.phase === 'done' && job.result) {
      const failed = job.result.issues?.filter((i) => i.severity === 'error').length ?? 0
      if (job.result.ok) say(`Your ticket is printed: ${job.result.filename}. Copy or download it below.`)
      else say(`It still broke ${failed} ${failed === 1 ? 'rule' : 'rules'} after 2 rounds of fixes. They're listed under the file.`, { tone: 'error' })
    }
  }, [job.phase, job.reasons, job.message, job.nextAt, job.jobId, job.result, say])

  // -------- The job's own actions: choose, run, resume, start again --------
  const run = useCallback(() => {
    const steps = job.plan?.steps ?? []
    // Stops you have need their SKILL.md, unless it went with the request already.
    const owned = kind === 'workflow' ? steps.filter((s) => have.has(s.skill) && !sentWithPlan.current.includes(s.skill)) : []
    const missing = owned.find((s) => !pasted[s.skill]?.trim())
    if (missing) return setFormError(`Attach the SKILL.md for ${missing.skill}, or switch that stop to "write it".`)
    setFormError('')
    setStarted(Date.now())
    setStage('write') // the skill streams onto the same board
    const forRun = Object.fromEntries(owned.map((s) => [s.skill, pasted[s.skill]]))
    streamInto('running', () => api.run(job.jobId!, kind, forRun, listen))
  }, [have, job.jobId, job.plan, kind, listen, pasted, streamInto])

  const resume = useCallback(() => {
    setJob((s) => ({ ...s, drafts: '', runTasks: [] }))
    setStarted(Date.now())
    setStage('write')
    streamInto('running', () => api.resume(job.jobId!, listen))
  }, [job.jobId, listen, streamInto])

  const reset = useCallback(() => {
    setJob(initialJob)
    setPasted({})
    setShown(null)
    setFormError('')
    setStage('talk')
  }, [])

  const attach = useCallback(async (file: File) => {
    // Checked before reading: a skill file is at most 100 KB (rule SK11).
    if (file.size > 100_000) return setFormError('That file is over 100 KB. A SKILL.md has to be smaller (rule SK11).')
    const text = await file.text() // read as text only: never run, never rendered as HTML
    const name = nameOf(text)
    if (!name) return setFormError("That file has no name in its header (a line like 'name: my-skill').")
    setFormError('')
    setPasted((p) => ({ ...p, [name]: text }))
  }, [])

  const value: Conversation = {
    messages,
    stage,
    setStage,
    talking,
    job,
    request,
    kind,
    have,
    pasted,
    formError,
    started,
    shown,
    busy,
    draft,
    setDraft,
    reword: () => {
      reset()
      setDraft(request)
      document.getElementById('message-box')?.focus()
    },
    send,
    attach,
    unattach: (name) => setPasted(({ [name]: _gone, ...rest }) => rest),
    setKind,
    toggleHave: (skill, owned) =>
      setHave((h) => {
        const next = new Set(h)
        if (owned) next.add(skill)
        else next.delete(skill)
        return next
      }),
    run,
    resume,
    reset,
    setShown,
  }
  return <Context value={value}>{children}</Context>
}

export function useConversation(): Conversation {
  const state = useContext(Context)
  if (!state) throw new Error('useConversation must be inside ConversationProvider')
  return state
}
