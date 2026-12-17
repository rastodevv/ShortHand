import { useEffect, useRef, useState } from 'react'
import './Cursor.css'

// -------- The cursor (docs/reference/ide.html): a sharp pointer, and a frame that snaps around
// whatever you can press. Mouse and trackpad only, and off with reduced motion or forced colours.
// The system cursor is hidden only once this runs, so if the script fails it still shows.
const PRESSABLE = 'a, button, label, summary, [role="tab"], [role="option"], .rail'
const TEXT = 'input, textarea, .code, .md, .bot, .me'

export function Cursor() {
  const [on] = useState(() => matchMedia('(pointer: fine) and (not (prefers-reduced-motion: reduce)) and (not (forced-colors: active))').matches)
  const layer = useRef<HTMLDivElement>(null)
  const ptr = useRef<SVGSVGElement>(null)
  const snap = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const top = layer.current
    const arrow = ptr.current
    const frame = snap.current
    if (!on || !top?.showPopover || !arrow || !frame) return
    // A popover sits in the top layer; showing it again after a pop-up opens puts it above.
    const raise = () => {
      if (top.matches(':popover-open')) top.hidePopover()
      top.showPopover()
    }
    raise()
    addEventListener('popup', raise)
    document.documentElement.classList.add('own-cursor')
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const el = e.target as Element
      const text = el.closest?.(TEXT)
      const hit = el.closest?.(PRESSABLE)
      arrow.style.opacity = text && !hit ? '0' : '1'
      arrow.style.translate = `${e.clientX - 2}px ${e.clientY - 2}px`
      const r = hit?.getBoundingClientRect()
      frame.style.width = `${r ? r.width + 8 : 30}px`
      frame.style.height = `${r ? r.height + 8 : 30}px`
      frame.style.borderRadius = r ? '11px' : '99px'
      frame.style.translate = r ? `${r.left - 4}px ${r.top - 4}px` : `${e.clientX - 15}px ${e.clientY - 15}px`
      frame.style.opacity = text && !hit ? '0' : r ? '1' : '.45'
      top.classList.toggle('typing', !!text && !hit)
      top.classList.toggle('wrapping', !!hit)
    }
    const press = () => arrow.animate([{ transform: 'scale(.7)' }, { transform: 'none' }], 200)
    addEventListener('pointermove', move)
    addEventListener('pointerdown', press)
    return () => {
      document.documentElement.classList.remove('own-cursor')
      removeEventListener('popup', raise)
      removeEventListener('pointermove', move)
      removeEventListener('pointerdown', press)
    }
  }, [on])

  if (!on) return null
  return (
    <div ref={layer} popover="manual" className="cursor" aria-hidden="true">
      <div ref={snap} className="snap" />
      <svg ref={ptr} className="ptr" viewBox="0 0 20 20">
        <path d="M2 2L18 8.5L11 11L8.5 18Z" fill="#fff" stroke="#111" strokeLinejoin="round" />
      </svg>
    </div>
  )
}
