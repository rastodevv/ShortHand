import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, type ReactNode } from 'react'
import type { Mark } from './marks'
import './Sheet.css'

// -------- The paper sheet: the file Shorthand writes, marked by the rule check --------
type Props = {
  text: string
  writing?: boolean
  marks?: Mark[]
  label?: ReactNode
  footer?: ReactNode
  tabs?: ReactNode // file tabs, on the paper
  fill?: boolean // the paper fills its column, edge to edge (Home and Create)
  headline?: string // a big line on the paper, for states like the quota countdown
}

const STROKES: Record<Mark['state'], string> = {
  pass: 'M1.5 6.5 L4.5 9.5 L10.5 2.5', // a tick
  fail: 'M2 2 L10 10 M10 2 L2 10', // a cross
  warn: 'M6 1.5 L6 7.5 M6 10 L6 10.5', // a note
}

function PencilMark({ mark, index }: { mark: Mark; index: number }) {
  const reduce = useReducedMotion()
  const delay = reduce ? 0 : index * 0.07
  return (
    <li className={`mark mark-${mark.state}`}>
      <motion.span initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay }}>
        {mark.rule}
      </motion.span>
      <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
        <motion.path
          d={STROKES[mark.state]}
          initial={reduce ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ delay: delay + 0.05, duration: 0.25, ease: 'easeOut' }}
        />
      </svg>
      <span className="sr-only">{mark.state === 'pass' ? 'passed' : mark.state === 'fail' ? 'failed' : 'warning'}</span>
    </li>
  )
}

export function Sheet({ text, writing = false, marks = [], label, footer, tabs, fill = false, headline }: Props) {
  const reduce = useReducedMotion()
  const paper = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // Follow the pen while it writes.
    if (writing && paper.current) paper.current.scrollTop = paper.current.scrollHeight
  }, [text, writing])

  return (
    <div className={`sheet-wrap ${fill ? 'sheet-fill' : ''}`}>
      {label && <div className="sheet-label small">{label}</div>}
      {tabs}
      <div className="sheet-row">
        <motion.div
          ref={paper}
          className="sheet"
          // The text feeds up, as from a typewriter: the one entrance on this screen.
          initial={reduce ? false : { clipPath: 'inset(100% 0 0 0)', y: 16 }}
          animate={{ clipPath: 'inset(0% 0 0 0)', y: 0 }}
          transition={{ duration: 0.6, ease: [0.2, 0.7, 0.2, 1] }}
        >
          {headline && <p className="sheet-headline">{headline}</p>}
          {/* Text from the model: rendered as text, never as HTML. */}
          <pre>
            {text}
            {writing && <span className="caret" aria-hidden="true" />}
          </pre>
        </motion.div>
        <ul className="marks" aria-label="Rule check">
          {marks.map((mark, i) => (
            <PencilMark key={mark.rule} mark={mark} index={i} />
          ))}
        </ul>
      </div>
      {footer && <div className="sheet-footer">{footer}</div>}
    </div>
  )
}
