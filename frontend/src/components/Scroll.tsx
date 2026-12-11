import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import './Scroll.css'

// -------- Scrolling: eased wheel scrolling and our own rail in place of the browser's bar --------
// Only for a mouse or trackpad: touch screens keep their native scrolling, and reduced motion
// keeps the browser's own (instant) wheel scrolling, with the rail still drawn.
let lenis: Lenis | null = null

const fine = () => matchMedia('(pointer: fine)').matches
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

function scrollToY(y: number, immediate = false) {
  if (lenis) lenis.scrollTo(y, { immediate })
  else window.scrollTo({ top: y, behavior: immediate || calm() ? 'instant' : 'smooth' })
}

export function SmoothScroll() {
  const { pathname } = useLocation()

  useEffect(() => {
    if (!fine() || calm()) return
    lenis = new Lenis({
      lerp: 0.11,
      autoRaf: true,
      // The paper and text boxes scroll on their own.
      prevent: (node) => Boolean(node.closest('.sheet, textarea, [data-own-scroll]')),
    })
    return () => {
      lenis?.destroy()
      lenis = null
    }
  }, [])

  useEffect(() => scrollToY(0, true), [pathname]) // a new page starts at the top
  return null
}

export function ScrollRail() {
  const [state, setState] = useState({ top: 0, size: 1, shown: false, moving: false, track: 0 })
  const [dragging, setDragging] = useState(false)
  const drag = useRef<{ startY: number; startScroll: number } | null>(null)

  useEffect(() => {
    if (!fine()) return
    document.documentElement.classList.add('own-scrollbar')
    let idle = 0
    const measure = (moving: boolean) => {
      const doc = document.documentElement
      const max = doc.scrollHeight - innerHeight
      const size = Math.min(1, innerHeight / doc.scrollHeight)
      const track = innerHeight - parseFloat(getComputedStyle(doc).getPropertyValue('--strip-h'))
      setState({ top: max > 0 ? scrollY / max : 0, size, shown: max > 4, moving, track })
    }
    const onScroll = () => {
      measure(true)
      clearTimeout(idle)
      idle = window.setTimeout(() => measure(false), 900)
    }
    const resize = new ResizeObserver(() => measure(false))
    resize.observe(document.body)
    addEventListener('scroll', onScroll, { passive: true })
    measure(false)
    return () => {
      document.documentElement.classList.remove('own-scrollbar')
      removeEventListener('scroll', onScroll)
      resize.disconnect()
      clearTimeout(idle)
    }
  }, [])

  if (!state.shown) return null
  const track = state.track
  const thumb = Math.max(32, state.size * track)
  const y = state.top * (track - thumb)
  const max = () => document.documentElement.scrollHeight - innerHeight

  // Drag the thumb, or press the track to jump there.
  const down = (event: React.PointerEvent) => {
    const onThumb = (event.target as HTMLElement).classList.contains('rail-thumb')
    if (!onThumb) {
      const ratio = (event.nativeEvent.offsetY - thumb / 2) / (track - thumb)
      scrollToY(Math.max(0, Math.min(1, ratio)) * max())
      return
    }
    drag.current = { startY: event.clientY, startScroll: scrollY }
    setDragging(true)
    ;(event.target as HTMLElement).setPointerCapture(event.pointerId)
  }
  const move = (event: React.PointerEvent) => {
    if (!drag.current) return
    const delta = ((event.clientY - drag.current.startY) / (track - thumb)) * max()
    scrollToY(drag.current.startScroll + delta, true)
  }

  return (
    <div
      className={`rail ${state.moving || dragging ? 'rail-active' : ''}`}
      aria-hidden="true" // the page itself still scrolls by keyboard, wheel and touch
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={() => {
        drag.current = null
        setDragging(false)
      }}
    >
      <div className="rail-thumb" style={{ height: thumb, transform: `translateY(${y}px)` }}>
        <span className="rail-read meta">{String(Math.round(state.top * 100)).padStart(3, '0')}%</span>
      </div>
    </div>
  )
}
