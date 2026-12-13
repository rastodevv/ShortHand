import type { ReactNode } from 'react'
import { useNow } from '../lib/useNow'

// -------- A page on the board: the departures board's frame, lamps and title bar, with the
// page's own content (links, tables, forms) scrolling on its screen --------
export function Board({ title, narrow, children }: { title: string; narrow?: boolean; children: ReactNode }) {
  const now = useNow()
  return (
    <section className={`terminal${narrow ? ' terminal-narrow' : ''}`} aria-label={title}>
      <div className="terminal-case">
        <i className="lamp" aria-hidden="true" />
        <i className="lamp" aria-hidden="true" />
        <div className="terminal-bar" aria-hidden="true">
          <span>{title}</span>
          <time dateTime={now.toISOString()}>{now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</time>
        </div>
        {/* Focusable, so the keyboard can scroll it too. */}
        <div className="board-text" tabIndex={0}>
          {children}
        </div>
      </div>
    </section>
  )
}
