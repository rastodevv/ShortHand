// -------- The flap board's text: short uppercase lines only (pure, so it can be tested) --------
// The board is for short lines. Anything longer is shown in full on the notice below it, so
// the board says so instead of cutting the text.

/** Letters a flap can show; anything else is shown as a space. */
export const FLAPS = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,?!'-:/"

export type BoardLine = { text: string; yours: boolean }

/** Wrap words into lines of at most `cols` flaps. Returns null if it needs more than `rows`. */
export function fit(text: string, cols: number, rows: number): string[] | null {
  const straight = text.replace(/[‘’]/g, "'").replace(/[“”]/g, "'").replace(/[–—]/g, '-')
  const clean = [...straight.toUpperCase()].map((c) => (FLAPS.includes(c) ? c : ' ')).join('')
  const lines: string[] = []
  for (const word of clean.split(/\s+/).filter(Boolean)) {
    if (word.length > cols) return null // a word too long for one line: leave it to the notice
    const last = lines.length - 1
    if (last >= 0 && lines[last].length + 1 + word.length <= cols) lines[last] += ' ' + word
    else lines.push(word)
  }
  return lines.length <= rows ? lines : null
}

/**
 * What the board shows: your message on top (amber) if it's short, then Shorthand's line.
 * A reply that doesn't fit becomes a pointer to the notice, so no text is lost.
 */
export function boardLines(yours: string, theirs: string, cols: number, rows: number): BoardLine[] {
  const own = yours ? (fit(yours, cols, 2) ?? []) : [] // too long: the reply gets the board
  const room = rows - (own.length ? own.length + 1 : 0)
  const reply = fit(theirs, cols, room) ?? fit('Reply on the notice below', cols, room) ?? []
  return [
    ...own.map((text) => ({ text, yours: true })),
    ...(own.length && reply.length ? [{ text: '', yours: false }] : []),
    ...reply.map((text) => ({ text, yours: false })),
  ]
}
