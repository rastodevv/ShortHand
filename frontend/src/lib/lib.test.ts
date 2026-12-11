import { describe, expect, test } from 'vitest'
import { parseDrafts } from './drafts'
import { sseParser, type ApiEvent } from './sse'
import { countdown } from './time'

describe('sseParser', () => {
  test('joins events split across chunks and ignores the event: line', () => {
    const seen: ApiEvent[] = []
    const feed = sseParser((e) => seen.push(e))
    feed('event: task\ndata: {"type":"task","id":"sa')
    feed('fety"}\n\nevent: plan\r\ndata: {"type":"plan"}\r\n\r\n')
    expect(seen).toEqual([{ type: 'task', id: 'safety' }, { type: 'plan' }])
  })
})

describe('parseDrafts', () => {
  test('streams the content as it arrives, even mid-escape', () => {
    expect(parseDrafts('{"path": "SKILL.md", "content": "---\\nna')).toEqual({ 'SKILL.md': '---\nna' })
    expect(parseDrafts('{"path":"SKILL.md","content":"a\\')).toEqual({ 'SKILL.md': 'a' })
    expect(parseDrafts('{"path":"SKILL.md","content":"caf\\u00e')).toEqual({ 'SKILL.md': 'caf' })
  })

  test('keeps each file, and a rewrite replaces the first version', () => {
    const glued =
      '{"path":"skills/a/SKILL.md","content":"one"}{}' +
      '{"path":"SKILL.md","content":"say \\"hi\\""}{"path":"skills/a/SKILL.md","content":"two"}'
    expect(parseDrafts(glued)).toEqual({ 'skills/a/SKILL.md': 'two', 'SKILL.md': 'say "hi"' })
  })

  test('ignores tool calls that are not file writes', () => {
    expect(parseDrafts('{}{"summary":"done"}')).toEqual({})
  })
})

describe('countdown', () => {
  test('hours under a day, days over', () => {
    expect(countdown((14 * 3600 + 2 * 60 + 11) * 1000)).toBe(`14h 02' 11"`)
    expect(countdown((2 * 86400 + 4 * 3600 + 11 * 60) * 1000)).toBe(`2d 04h 11'`)
    expect(countdown(-5000)).toBe(`00h 00' 00"`)
  })
})
