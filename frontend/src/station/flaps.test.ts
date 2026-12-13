import { describe, expect, it } from 'vitest'
import { boardLines, fit } from './flaps'

describe('the flap board', () => {
  it('wraps words into uppercase lines', () => {
    expect(fit('Plan ready: three stops', 12, 3)).toEqual(['PLAN READY:', 'THREE STOPS'])
  })

  it('refuses text that would be cut, instead of cutting it', () => {
    expect(fit('one two three four five six', 8, 2)).toBeNull()
    expect(fit('supercalifragilistic', 10, 3)).toBeNull()
  })

  it('turns curly quotes and dashes into the flaps’ own', () => {
    expect(fit('I’ll plan it – now', 20, 1)).toEqual(["I'LL PLAN IT - NOW"])
  })

  it('shows letters the flaps lack as spaces', () => {
    expect(fit('café → ok', 20, 1)).toEqual(['CAF OK'])
  })

  it('puts your message first, then the reply, with a gap', () => {
    expect(boardLines('hi', 'What task?', 20, 4)).toEqual([
      { text: 'HI', yours: true },
      { text: '', yours: false },
      { text: 'WHAT TASK?', yours: false },
    ])
  })

  it('leaves a long message of yours to the notice, so the reply keeps the board', () => {
    expect(boardLines('a'.repeat(5) + ' word'.repeat(20), 'Plan ready', 14, 4).map((l) => l.text)).toEqual(['PLAN READY'])
  })

  it('points to the notice when a reply is too long, so no text is lost', () => {
    const long = 'This reply has far too many words to ever fit on such a small board'
    expect(boardLines('', long, 14, 2).map((l) => l.text)).toEqual(['REPLY ON THE', 'NOTICE BELOW'])
  })
})
