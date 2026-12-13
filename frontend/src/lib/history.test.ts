import { describe, expect, it } from 'vitest'
import { chatHistory, nameOf, type Message } from './history'

const m = (from: Message['from'], text: string, tone?: 'error'): Message => ({ id: 0, from, text, tone })

describe('the chat history sent to the model', () => {
  it('maps you and Shorthand to user and assistant, and leaves out errors', () => {
    expect(chatHistory([m('shorthand', 'Hi.'), m('you', 'hello'), m('shorthand', 'Limit reached.', 'error'), m('you', 'again')])).toEqual([
      { role: 'user', content: 'hello' },
      { role: 'user', content: 'again' },
    ])
  })

  it('keeps the newest 12 lines, starting with one of yours', () => {
    const many = Array.from({ length: 30 }, (_, i) => m(i % 2 ? 'shorthand' : 'you', `line ${i}`))
    const sent = chatHistory(many)
    expect(sent.length).toBeLessThanOrEqual(12)
    expect(sent[0].role).toBe('user')
    expect(sent.at(-1)!.content).toBe('line 29')
  })

  it('stays under the endpoint limit of 8,000 characters', () => {
    const long = Array.from({ length: 6 }, (_, i) => m(i % 2 ? 'shorthand' : 'you', 'x'.repeat(1_990)))
    expect(chatHistory(long).reduce((n, l) => n + l.content.length, 0)).toBeLessThanOrEqual(8_000)
  })
})

describe('a pasted SKILL.md', () => {
  it('is filed under the name in its header', () => {
    expect(nameOf('---\nname: weekly-report\ndescription: x\n---')).toBe('weekly-report')
    expect(nameOf('no header here')).toBe('')
  })
})
