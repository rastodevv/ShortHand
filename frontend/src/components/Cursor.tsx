import { motion, useMotionValue, useSpring } from 'motion/react'
import { useEffect, useState } from 'react'
import './Cursor.css'

// -------- The cursor: a pixel crosshair, and corner brackets that lock onto what you can press --------
// Mouse and trackpad only; touch screens have no cursor. Text boxes keep the normal text cursor.
type Mode = 'free' | 'lock' | 'text' | 'away'

const PRESSABLE = 'a, button, [role="tab"], summary, label[for], .rail'
const TYPING = 'input, textarea, [contenteditable="true"]'
const FREE_SIZE = 20

export function Cursor() {
  const [on] = useState(() => matchMedia('(pointer: fine)').matches)
  const [mode, setMode] = useState<Mode>('away')
  const [down, setDown] = useState(false)
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

  const x = useMotionValue(-100)
  const y = useMotionValue(-100)
  const box = { x: useMotionValue(-100), y: useMotionValue(-100), w: useMotionValue(FREE_SIZE), h: useMotionValue(FREE_SIZE) }
  const spring = calm ? { stiffness: 2000, damping: 100 } : { stiffness: 420, damping: 34, mass: 0.6 }
  const fx = useSpring(box.x, spring)
  const fy = useSpring(box.y, spring)
  const fw = useSpring(box.w, spring)
  const fh = useSpring(box.h, spring)

  useEffect(() => {
    if (!on) return
    document.documentElement.classList.add('own-cursor')
    let target: Element | null = null

    const place = () => {
      if (target) {
        // Locked: the brackets frame the button or link.
        const r = target.getBoundingClientRect()
        box.x.set(r.left + r.width / 2)
        box.y.set(r.top + r.height / 2)
        box.w.set(r.width + 10)
        box.h.set(r.height + 10)
      } else {
        box.x.set(x.get())
        box.y.set(y.get())
        box.w.set(FREE_SIZE)
        box.h.set(FREE_SIZE)
      }
    }
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      x.set(e.clientX)
      y.set(e.clientY)
      const el = e.target as Element
      target = el.closest?.(PRESSABLE) ?? null
      setMode(el.closest?.(TYPING) ? 'text' : target ? 'lock' : 'free')
      place()
    }
    const leave = () => setMode('away')
    const press = () => setDown(true)
    const release = () => setDown(false)

    addEventListener('pointermove', move)
    addEventListener('scroll', place, { passive: true })
    document.addEventListener('pointerleave', leave)
    addEventListener('pointerdown', press)
    addEventListener('pointerup', release)
    return () => {
      document.documentElement.classList.remove('own-cursor')
      removeEventListener('pointermove', move)
      removeEventListener('scroll', place)
      document.removeEventListener('pointerleave', leave)
      removeEventListener('pointerdown', press)
      removeEventListener('pointerup', release)
    }
  }, [on]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!on) return null
  return (
    <div className={`cursor cursor-${mode} ${down ? 'cursor-down' : ''}`} aria-hidden="true">
      <motion.div className="cursor-frame" style={{ x: fx, y: fy, width: fw, height: fh }}>
        <i />
        <i />
        <i />
        <i />
      </motion.div>
      <motion.svg className="cursor-dot" style={{ x, y }} viewBox="0 0 11 11" width="11" height="11">
        {/* A pixel crosshair with an open centre, so the exact point stays visible. */}
        <rect x="0" y="5" width="4" height="1" />
        <rect x="7" y="5" width="4" height="1" />
        <rect x="5" y="0" width="1" height="4" />
        <rect x="5" y="7" width="1" height="4" />
      </motion.svg>
    </div>
  )
}
