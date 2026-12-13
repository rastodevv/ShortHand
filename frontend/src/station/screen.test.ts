import { describe, expect, it } from 'vitest'
import { centred, chatRows, exchange, fileRows, inView, wrap, type Said } from './screen'

describe('the departures board', () => {
  it('wraps conversation into capital lines, word by word', () => {
    expect(wrap('Plan ready: three stops', 12)).toEqual(['PLAN READY:', 'THREE STOPS'])
    expect(wrap('abcdefghij', 4)).toEqual(['ABCD', 'EFGH', 'IJ'])
  })

  it('puts time and sender before each message on a wide board, the sender alone on a phone', () => {
    const said: Said[] = [{ from: 'you', text: 'hi', at: '14:05' }]
    expect(chatRows(said, 60)[0].text).toBe('14:05 YOU       HI')
    expect(chatRows(said, 30)[0]).toEqual({ text: 'YOU HI', yours: true })
  })

  it('keeps only your latest message and its reply while chatting', () => {
    const a: Said = { from: 'you', text: 'a' }
    const b: Said = { from: 'shorthand', text: 'b' }
    const c: Said = { from: 'you', text: 'c' }
    expect(exchange([a, b, c])).toEqual([c])
    expect(exchange([a, b, c, b])).toEqual([c, b])
    expect(exchange([b])).toEqual([b])
  })

  it('centres a checklist on the board', () => {
    const rows = centred([{ text: '[X] SAFETY CHECK' }, { text: '[ ] PLAN' }], 30, 6)
    expect(rows.map((r) => r.text)).toEqual(['', '', '       [X] SAFETY CHECK', '       [ ] PLAN'])
  })

  it('shows a file with its case and indentation, splitting only long lines', () => {
    expect(fileRows('---\nname: Weekly-Report\n  - keep me', 40).map((r) => r.text)).toEqual(['---', 'name: Weekly-Report', '  - keep me'])
    expect(fileRows('one two three four', 9).map((r) => r.text)).toEqual(['one two ', 'three ', 'four'])
  })

  it('scrolls within the rows that exist', () => {
    const all = Array.from({ length: 20 }, (_, i) => ({ text: String(i) }))
    expect(inView(all, 100, 8)).toEqual({ rows: all.slice(12), top: 12 })
    expect(inView(all, -5, 8).top).toBe(0)
  })
})
