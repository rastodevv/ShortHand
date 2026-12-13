// -------- What the departures board shows: rows of text (pure, so it can be tested) --------
// Conversation and labels are shown in capitals, like a real board. File text keeps its
// letter case and indentation, because case matters in names, code and skill files.

/** One row of the board. `yours` lights it amber; `pick` is what a click on it chooses. */
export type Row = { text: string; yours?: boolean; pick?: string }

export type Said = { from: 'you' | 'shorthand'; text: string; at?: string }

/** Split text into lines of at most `width` characters, word by word (long words are cut). */
export function wrap(text: string, width: number, upper = true): string[] {
  const lines = ['']
  for (let word of (upper ? text.toUpperCase() : text).split(/\s+/).filter(Boolean)) {
    while (word.length > width) {
      lines.push(word.slice(0, width))
      word = word.slice(width)
    }
    const last = lines.length - 1
    const joined = lines[last] ? `${lines[last]} ${word}` : word
    if (joined.length <= width) lines[last] = joined
    else lines.push(word)
  }
  return lines.filter(Boolean)
}

/** Columns before the message: time and sender on a wide board, the sender alone on a phone. */
export const prefixWidth = (cols: number) => (cols > 44 ? 16 : 4)

/** Messages as board rows, under the Time / From / Message headings. */
export function chatRows(said: Said[], cols: number): Row[] {
  const p = prefixWidth(cols)
  return said.flatMap((m) =>
    wrap(m.text, cols - p).map((line, i) => {
      const mine = m.from === 'you'
      const who = p === 16 ? `${(m.at ?? '').padEnd(6)}${mine ? 'YOU' : 'SHORTHAND'}` : mine ? 'YOU' : 'SH'
      return { text: (i ? '' : who).padEnd(p) + line, yours: mine }
    }),
  )
}

/** While chatting, only your latest message and its reply stay on the board. */
export function exchange<T extends Said>(said: T[]): T[] {
  const last = said.at(-1)
  if (!last) return []
  if (last.from === 'you' || said.length < 2 || said.at(-2)!.from !== 'you') return [last]
  return said.slice(-2)
}

/** A block of rows in the middle of the board; taller than the board, it starts at the top. */
export function centred(list: Row[], cols: number, rows: number): Row[] {
  const width = Math.max(0, ...list.map((r) => r.text.length))
  const left = ' '.repeat(Math.max(0, Math.floor((cols - width) / 2)))
  const top = Math.max(0, Math.floor((rows - list.length) / 2))
  return [...Array.from({ length: top }, () => ({ text: '' })), ...list.map((r) => ({ ...r, text: left + r.text }))]
}

/** File text as rows: case and indentation kept; only lines too long for the board are split. */
export function fileRows(text: string, cols: number): Row[] {
  return text.split('\n').flatMap((line) => {
    if (line.length <= cols) return [{ text: line }]
    const parts: Row[] = []
    for (let rest = line; rest; ) {
      // Break at the last space that fits, so words stay whole where they can.
      const cut = rest.length <= cols ? rest.length : rest.lastIndexOf(' ', cols) > 0 ? rest.lastIndexOf(' ', cols) + 1 : cols
      parts.push({ text: rest.slice(0, cut) })
      rest = rest.slice(cut)
    }
    return parts
  })
}

/** The rows in view, `top` rows down, clamped so the board is never half empty. */
export function inView(all: Row[], top: number, rows: number): { rows: Row[]; top: number } {
  const most = Math.max(0, all.length - rows)
  const at = Math.min(Math.max(top, 0), most)
  return { rows: all.slice(at, at + rows), top: at }
}
