import { useEffect, useRef, useState } from 'react'
import { boardLines, FLAPS } from './flaps'

// -------- The split-flap board, in its green and brass case, with the clock --------
// Decorative: screen readers get the same words from the notice's live region instead.
const STEP_MS = 55

type Tile = { char: string; yours: boolean }

export function Board({ yours, reply, footer }: { yours: string; reply: string; footer?: React.ReactNode }) {
  const frame = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ cols: 24, rows: 4, maxWidth: 960 })
  // The tiles and the column count they were laid out for, so the grid never shows one
  // layout's tiles in another's columns while it resizes.
  const [laid, setLaid] = useState<{ cols: number; tiles: Tile[] }>({ cols: 24, tiles: [] })
  const shown = useRef<string[]>([]) // what each tile shows now, for the flip sequence
  const [now, setNow] = useState(() => new Date())

  // Columns follow the case's width; rows stay few: the board is for short lines only.
  // The flaps also shrink with the window's height (their rows take about a fifth of it),
  // so on a short screen the notice under the board keeps room for its words.
  useEffect(() => {
    const box = frame.current!.parentElement! // the case: measuring the board itself would loop
    const fit = () => {
      const width = box.clientWidth - 32
      const cols = width < 520 ? 16 : Math.min(30, Math.max(18, Math.floor(width / 30)))
      const rows = 4
      const tileW = Math.min(width / cols, Math.max(18, (innerHeight * 0.2) / rows) / 1.6)
      const maxWidth = Math.round(tileW * cols + 3 * (cols - 1))
      setSize((s) => (s.cols === cols && s.maxWidth === maxWidth ? s : { cols, rows, maxWidth }))
    }
    const watch = new ResizeObserver(fit)
    watch.observe(box)
    addEventListener('resize', fit) // a height change alone doesn't resize the case
    return () => {
      watch.disconnect()
      removeEventListener('resize', fit)
    }
  }, [])

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 5000)
    return () => clearInterval(id)
  }, [])

  // Each tile runs through a few letters before landing, rippling left to right.
  useEffect(() => {
    const { cols, rows } = size
    const lines = boardLines(yours, reply, cols, rows)
    const target: Tile[] = Array.from({ length: cols * rows }, (_, n) => {
      const line = lines[Math.floor(n / cols)]
      return { char: line?.text[n % cols] ?? ' ', yours: line?.yours ?? false }
    })
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    const before = shown.current.length === target.length ? shown.current : target.map(() => ' ')
    const queues = target.map((t, n) => {
      const from = before[n]
      if (calm || from === t.char || !FLAPS.includes(t.char)) return [t.char]
      const at = FLAPS.indexOf(t.char)
      const steps = Math.min(5, (at - FLAPS.indexOf(from) + FLAPS.length) % FLAPS.length || 1)
      const wait = Array<string>((n % cols) >> 2).fill(from)
      return [...wait, ...Array.from({ length: steps }, (_, k) => FLAPS[(at - steps + 1 + k + FLAPS.length) % FLAPS.length])]
    })
    let tick = 0
    const longest = Math.max(...queues.map((q) => q.length))
    const draw = () => {
      const chars = queues.map((q) => q[Math.min(tick, q.length - 1)])
      shown.current = chars
      setLaid({ cols, tiles: chars.map((char, n) => ({ char, yours: target[n].yours })) })
    }
    draw()
    if (longest <= 1) return
    const id = setInterval(() => {
      tick++
      draw()
      if (tick >= longest - 1) clearInterval(id)
    }, STEP_MS)
    return () => clearInterval(id)
  }, [yours, reply, size])

  return (
    <div className="board-case">
      <time className="board-clock" dateTime={now.toISOString()} aria-label="Current time">
        {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
      </time>
      <div
        ref={frame}
        className="board"
        aria-hidden="true"
        style={{ gridTemplateColumns: `repeat(${laid.cols}, minmax(0, 1fr))`, maxWidth: size.maxWidth }}
      >
        {laid.tiles.map((tile, n) => (
          <span key={n} className={`flap ${tile.yours ? 'flap-yours' : ''}`}>
            {/* A new key restarts the flip animation each time the letter changes. */}
            <b key={tile.char}>{tile.char}</b>
          </span>
        ))}
      </div>
      {footer && <div className="board-footer">{footer}</div>}
    </div>
  )
}
