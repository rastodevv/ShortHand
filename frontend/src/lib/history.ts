import type { ChatLine } from './types'

// -------- Chat history: what the chat model is sent (pure, so it can be tested) --------
export type Message = {
  id: number
  from: 'you' | 'shorthand'
  text: string
  tone?: 'error' // a stop, a block or a limit: shown, but not sent back to the chat model
  nextAt?: string // a limit's end, for a live countdown
  at?: string // the time it was said, as the board shows it ("14:05")
}

const MAX_LINES = 12 // what the chat endpoint accepts (api/agent/chat.py)
const MAX_TOTAL = 8_000

/** The name in a pasted SKILL.md's header, so it can be filed under that skill. */
export const nameOf = (text: string) => /^name:\s*([a-z0-9-]+)\s*$/m.exec(text)?.[1] ?? ''

/** The recent conversation the chat model sees: newest lines, within the endpoint's limits. */
export function chatHistory(messages: Message[]): ChatLine[] {
  const lines: ChatLine[] = messages
    .filter((m) => !m.tone)
    .map((m): ChatLine => ({ role: m.from === 'you' ? 'user' : 'assistant', content: m.text.slice(0, 2_000) }))
    .slice(-MAX_LINES)
  while (lines.length > 1 && (lines[0].role !== 'user' || lines.reduce((n, l) => n + l.content.length, 0) > MAX_TOTAL))
    lines.shift()
  return lines
}
