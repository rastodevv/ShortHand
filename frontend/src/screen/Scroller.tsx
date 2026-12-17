import { useCallback, useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'

// -------- A box that scrolls itself: our own rail, follow the newest (docs/reference/ide.html) --------
// The browser does the scrolling, so wheel, keys, touch and screen readers work as normal; the
// moves the page makes itself (Jump to latest, the rail) are smooth unless motion is reduced.
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

type Props = {
  children: ReactNode
  follow?: boolean // keep the newest line in view until you scroll up
  resetKey?: string // new content: start from the top again
  contentClass?: string
  id?: string
  role?: string
  label?: string
}

export function Scroller({ children, follow = false, resetKey, contentClass, id, role, label }: Props) {
  const root = useRef<HTMLDivElement>(null)
  const view = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const thumb = useRef<HTMLDivElement>(null)
  const stick = useRef(true) // at the newest line, so new lines keep it there
  const last = useRef(0) // where it was
  // When you last scrolled yourself. Only your scrolling stops the follow: the browser also moves
  // the view when something above it changes size, and that must not count.
  const intent = useRef(0)
  const yours = () => performance.now() - intent.current < 800
  const following = useRef(follow)
  const drag = useRef<{ y: number; top: number } | null>(null)
  const [away, setAway] = useState(false) // scrolled up while there is something newer

  useEffect(() => {
    following.current = follow
  }, [follow])

  const scrollTo = useCallback((top: number, immediate = false) => {
    view.current?.scrollTo({ top, behavior: immediate || calm() ? 'instant' : 'smooth' })
  }, [])

  useEffect(() => {
    // Held here: React clears the refs before this effect is cleaned up.
    const v = view.current!
    const c = content.current!
    const box = root.current!
    const bar = thumb.current!
    last.current = v.scrollTop
    let idle = 0
    const end = () => v.scrollHeight - v.clientHeight
    const draw = () => {
      const max = end()
      box.classList.toggle('scrollable', max > 4)
      box.classList.toggle('can-up', v.scrollTop > 4)
      box.classList.toggle('can-down', v.scrollTop < max - 4)
      const track = v.clientHeight - 4
      const size = Math.max(32, (track * v.clientHeight) / v.scrollHeight)
      bar.style.height = `${size}px`
      bar.style.transform = `translateY(${max > 0 ? (v.scrollTop / max) * (track - size) : 0}px)`
      setAway(!stick.current && v.scrollTop < max - 4)
    }
    const scrolled = () => {
      if (v.scrollTop < last.current - 1 && yours()) stick.current = false
      if (v.scrollTop >= end() - 8 && v.scrollTop >= last.current) stick.current = true // back down at the newest
      last.current = v.scrollTop
      box.classList.add('moving')
      clearTimeout(idle)
      idle = window.setTimeout(() => box.classList.remove('moving'), 900)
      draw()
    }
    const grown = new ResizeObserver(() => {
      if (v.scrollTop < last.current - 1 && v.scrollTop < end() - 8 && yours()) stick.current = false // moved up, not yet heard
      // Following jumps at once (a smooth scroll still running would drag you back after you
      // scrolled up); the new line itself eases in.
      if (following.current && stick.current && end() > 0) {
        scrollTo(end(), true)
        last.current = v.scrollTop
      }
      draw()
    })
    grown.observe(c)
    grown.observe(v)
    v.addEventListener('scroll', scrolled, { passive: true })
    // Scrolling up by wheel or key stops the follow at once, before the view has even moved:
    // a follow landing in between would otherwise pull it straight back down.
    // Only scrolling counts as yours: a click on a button in the box is not, even when what it
    // does makes the content shorter and the view shift.
    const UP = ['PageUp', 'ArrowUp', 'Home']
    const KEYS = [...UP, 'PageDown', 'ArrowDown', 'End', ' ']
    const mark = (e: Event) => {
      if (e instanceof KeyboardEvent && !KEYS.includes(e.key)) return
      intent.current = performance.now()
      if ((e instanceof WheelEvent && e.deltaY < 0) || (e instanceof KeyboardEvent && UP.includes(e.key))) stick.current = false
    }
    const kinds = ['wheel', 'touchmove', 'keydown'] as const
    for (const k of kinds) box.addEventListener(k, mark, { passive: true })
    return () => {
      for (const k of kinds) box.removeEventListener(k, mark)
      grown.disconnect()
      v.removeEventListener('scroll', scrolled)
      clearTimeout(idle)
    }
  }, [scrollTo])

  useEffect(() => {
    stick.current = true
    last.current = 0 // new content being shorter is not you scrolling up
    scrollTo(0, true)
  }, [resetKey, scrollTo])

  // Drag the thumb, or press the rail to jump there.
  const ratio = () => (view.current!.scrollHeight - view.current!.clientHeight) / Math.max(1, view.current!.clientHeight - thumb.current!.offsetHeight)
  const down = (e: PointerEvent<HTMLDivElement>) => {
    stick.current = false // you took the rail: the view is yours until you come back down
    if (e.target !== thumb.current) {
      const at = e.clientY - e.currentTarget.getBoundingClientRect().top - thumb.current!.offsetHeight / 2
      return scrollTo(at * ratio(), true) // a press on the track jumps there, like the browser's own bar
    }
    drag.current = { y: e.clientY, top: view.current!.scrollTop }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const move = (e: PointerEvent) => {
    if (drag.current) scrollTo(drag.current.top + (e.clientY - drag.current.y) * ratio(), true)
  }

  return (
    <div className="scroller" ref={root}>
      {/* Focusable, so the keyboard can scroll it. */}
      <div className="scroll-view" ref={view} tabIndex={0} id={id} role={role} aria-label={label} aria-live={role === 'log' ? 'polite' : undefined}>
        <div className={contentClass} ref={content}>
          {children}
        </div>
      </div>
      {/* For the pointer only: the box itself scrolls by keyboard, wheel and touch. */}
      <div className="rail" aria-hidden="true" onPointerDown={down} onPointerMove={move} onPointerUp={() => (drag.current = null)}>
        <div className="thumb" ref={thumb} />
      </div>
      {follow && away && (
        <button
          type="button"
          className="latest"
          onClick={() => {
            stick.current = true
            scrollTo(view.current!.scrollHeight - view.current!.clientHeight)
          }}
        >
          Jump to latest
        </button>
      )}
    </div>
  )
}
