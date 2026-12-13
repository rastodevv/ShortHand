import { useRef, type FormEvent } from 'react'
import { useConversation } from '../lib/conversation'

// -------- The message box: a punched cream ticket with a Send stub --------
// Here on every page: sending from any sign goes back to the chat.
export function TicketInput() {
  const { send, talking, busy, attach, draft: text, setDraft: setText } = useConversation()
  const file = useRef<HTMLInputElement>(null)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!text.trim() || talking || busy) return
    send(text)
    setText('')
  }
  const pick = (files: FileList | null) => {
    const chosen = files?.[0]
    if (chosen) attach(chosen)
    if (file.current) file.current.value = ''
  }

  return (
    <form className="ticket-input" onSubmit={submit} id="message">
      <label className="sr-only" htmlFor="message-box">Message</label>
      <input
        id="message-box"
        autoComplete="off"
        maxLength={2000}
        placeholder={busy ? 'Wait for this job to finish' : talking ? 'Shorthand is replying' : 'Type anything'}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <label className="ticket-attach">
        <span>
          Attach<span className="attach-what"> SKILL.md</span>
        </span>
        <input ref={file} type="file" accept=".md,text/markdown,text/plain" className="sr-only" onChange={(e) => pick(e.target.files)} />
      </label>
      <button className="ticket-send" disabled={talking || busy}>Send</button>
    </form>
  )
}
