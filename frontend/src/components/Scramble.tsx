import { useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-:#/'

// -------- The one load moment: letters scramble, then settle left to right --------
export function Scramble({ text, ms = 1100 }: { text: string; ms?: number }) {
  const reduce = useReducedMotion()
  const [shown, setShown] = useState(reduce ? text : '')

  useEffect(() => {
    if (reduce) return setShown(text)
    let frame = 0
    const start = performance.now()
    const tick = (time: number) => {
      const settled = Math.floor(((time - start) / ms) * text.length)
      setShown(
        [...text]
          .map((c, i) => (i < settled || c === ' ' ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0]))
          .join(''),
      )
      if (settled < text.length) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [text, ms, reduce])

  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">{shown}</span>
    </>
  )
}
