import { useEffect, useRef, useState } from 'react'
import { useConversation } from '../lib/conversation'
import './Cursor.css'

// -------- The cursor: a dot on the pointer, and a ring that trails it --------
// Mouse and trackpad only; touch screens and forced colours keep the system cursor. The system
// cursor is hidden only once ours is running, so if this script fails it still shows.
const PRESSABLE = 'a, button, label, [role="tab"], .rail'
const TYPING = 'input, textarea, .file, .msg'
const RING = 34

export function Cursor() {
  const [on] = useState(() => matchMedia('(pointer: fine) and (not (forced-colors: active))').matches)
  const layer = useRef<HTMLDivElement>(null)
  const dot = useRef<HTMLDivElement>(null)
  const ring = useRef<HTMLDivElement>(null)
  const { busy } = useConversation()

  useEffect(() => {
    const top = layer.current
    const point = dot.current
    const circle = ring.current
    if (!on || !top?.showPopover || !point || !circle) return
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    // A popover sits in the top layer; showing it again after a pop-up opens puts it above.
    const raise = () => {
      if (top.matches(':popover-open')) top.hidePopover()
      top.showPopover()
    }
    raise()
    addEventListener('popup', raise)
    document.documentElement.classList.add('own-cursor')

    let x = -100
    let y = -100
    const at = { x, y, w: RING, h: RING }
    let frame = 0
    const move = (e: globalThis.PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      x = e.clientX
      y = e.clientY
      top.classList.remove('away')
    }
    const tick = () => {
      frame = requestAnimationFrame(tick)
      const under = document.elementFromPoint(x, y)
      const typing = under?.closest(TYPING)
      const target = !calm && !typing ? under?.closest(PRESSABLE) : null
      const box = target?.getBoundingClientRect()
      const to = box
        ? { x: box.left + box.width / 2, y: box.top + box.height / 2, w: box.width + 10, h: box.height + 6 }
        : { x, y, w: RING, h: RING }
      const ease = calm ? 1 : 0.22
      for (const k of ['x', 'y', 'w', 'h'] as const) at[k] += (to[k] - at[k]) * ease
      top.classList.toggle('typing', !!typing)
      top.classList.toggle('wrapping', !!target)
      point.style.transform = `translate(${x}px, ${y}px)`
      Object.assign(circle.style, { transform: `translate(${at.x - at.w / 2}px, ${at.y - at.h / 2}px)`, width: `${at.w}px`, height: `${at.h}px` })
    }
    tick()
    const leave = () => top.classList.add('away')
    const press = () => top.classList.add('pressed')
    const release = () => top.classList.remove('pressed')
    addEventListener('pointermove', move)
    document.documentElement.addEventListener('pointerleave', leave)
    addEventListener('pointerdown', press)
    addEventListener('pointerup', release)
    return () => {
      cancelAnimationFrame(frame)
      document.documentElement.classList.remove('own-cursor')
      removeEventListener('popup', raise)
      removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', leave)
      removeEventListener('pointerdown', press)
      removeEventListener('pointerup', release)
    }
  }, [on])

  if (!on) return null
  return (
    <div ref={layer} popover="manual" className={`cursor away${busy ? ' busy' : ''}`} aria-hidden="true">
      <div ref={ring} className="cursor-ring">
        <i />
      </div>
      <div ref={dot} className="cursor-dot">
        <i />
      </div>
    </div>
  )
}
