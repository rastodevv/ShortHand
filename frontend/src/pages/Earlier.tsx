import { useConversation } from '../lib/conversation'
import { useTitle } from '../lib/useTitle'
import { Board } from '../station/Board'

// -------- Earlier messages: the whole conversation, in full --------
export function Earlier() {
  useTitle('Earlier messages')
  const { messages } = useConversation()
  return (
    <Board title="Earlier messages">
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
    </Board>
  )
}
