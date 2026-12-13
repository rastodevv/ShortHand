import { useConversation } from '../lib/conversation'
import { useTitle } from '../lib/useTitle'

// -------- Earlier messages: the whole conversation, in full --------
export function Earlier() {
  useTitle('Earlier messages')
  const { messages } = useConversation()
  return (
    <section className="page">
      <h1 className="title">Earlier messages</h1>
      <ol className="said-list said-full">
        {messages.map((m) => (
          <li key={m.id} className={`said said-${m.from} ${m.tone ? 'said-error' : ''}`}>
            <span className="said-who">{m.from === 'you' ? 'You' : 'Shorthand'}</span>
            <p>{m.text}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}
