import { useEffect, useRef, useState } from 'react'
import type { PlannedStep } from '../lib/types'
import { labelSlot, orbitHeight, orbitPoint, ORBIT_W } from './orbit'
import './WorkflowMap.css'

// -------- A workflow as a pixel-art orbit: the workflow at the centre, its steps circling it --------
// Drawn on a small canvas and scaled up without smoothing, so every pixel stays square.
// Each step trails a pixel arrow to its name, like callouts on a technical drawing.
// Decorative: the step list below carries the same information and the choices.
const W = ORBIT_W
const FPS = 12 // stepped, like a sprite, not smooth

// 3 x 5 pixel digits, used for numbers on the steps when there's no room for names (phones).
const DIGITS: Record<string, string[]> = {
  '0': ['111', '101', '101', '101', '111'],
  '1': ['010', '110', '010', '010', '111'],
  '2': ['111', '001', '111', '100', '111'],
  '3': ['111', '001', '111', '001', '111'],
  '4': ['101', '101', '111', '001', '001'],
  '5': ['111', '100', '111', '001', '111'],
  '6': ['111', '100', '111', '101', '111'],
  '7': ['111', '001', '001', '001', '001'],
  '8': ['111', '101', '111', '101', '111'],
  '9': ['111', '101', '111', '001', '111'],
}

type Colors = { fg: string; muted: string; signal: string }
/** What the run is doing now: the skill being written, and the ones already written. */
type Live = { writing: string | null; written: Set<string> }

function colors(el: HTMLElement): Colors {
  const css = getComputedStyle(el)
  return {
    fg: css.getPropertyValue('--fg').trim(),
    muted: css.getPropertyValue('--muted').trim(),
    signal: css.getPropertyValue('--signal').trim(),
  }
}

function draw(ctx: CanvasRenderingContext2D, steps: PlannedStep[], have: Set<string>, live: Live, t: number, c: Colors, named: boolean) {
  const n = steps.length
  const H = orbitHeight(n)
  const cx = W / 2
  const cy = H / 2
  const px = (x: number, y: number, color: string, alpha = 1) => {
    ctx.globalAlpha = alpha
    ctx.fillStyle = color
    ctx.fillRect(Math.round(x), Math.round(y), 1, 1)
  }
  const block = (x: number, y: number, size: number, color: string) => {
    ctx.globalAlpha = 1
    ctx.fillStyle = color
    ctx.fillRect(Math.round(x - size / 2), Math.round(y - size / 2), size, size)
  }
  // A one-pixel line, pixel by pixel (Bresenham), so leaders stay crisp.
  const line = (x0: number, y0: number, x1: number, y1: number, color: string, alpha: number) => {
    let [x, y] = [Math.round(x0), Math.round(y0)]
    const [tx, ty] = [Math.round(x1), Math.round(y1)]
    const dx = Math.abs(tx - x)
    const dy = -Math.abs(ty - y)
    const sx = x < tx ? 1 : -1
    const sy = y < ty ? 1 : -1
    let err = dx + dy
    for (;;) {
      px(x, y, color, alpha)
      if (x === tx && y === ty) return
      const e2 = 2 * err
      if (e2 >= dy) {
        err += dy
        x += sx
      }
      if (e2 <= dx) {
        err += dx
        y += sy
      }
    }
  }
  ctx.clearRect(0, 0, W, H)
  const tick = Math.floor(t * FPS)

  // Rings: dotted, one pixel every few degrees.
  const rings = new Map<number, { rx: number; ry: number }>()
  steps.forEach((_, i) => {
    const p = orbitPoint(i, n, 0)
    rings.set(p.ring, p)
  })
  for (const { rx, ry } of rings.values()) {
    const dots = Math.round(rx * 1.4)
    for (let d = 0; d < dots; d++) {
      const a = (d / dots) * Math.PI * 2
      px(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, c.muted, 0.55)
    }
  }

  // Leaders: from each name, a pixel line ending in an arrowhead at its step.
  if (named)
    steps.forEach((step, i) => {
      const p = orbitPoint(i, n, t)
      const slot = labelSlot(i, n)
      const len = Math.hypot(p.x - slot.x, p.y - slot.y) || 1
      const [ux, uy] = [(p.x - slot.x) / len, (p.y - slot.y) / len]
      const tip = { x: p.x - ux * 5, y: p.y - uy * 5 } // stop short of the step
      const hot = live.writing === step.skill
      const alpha = have.has(step.skill) ? 0.35 : 0.6
      line(slot.x, slot.y, tip.x, tip.y, hot ? c.signal : c.muted, hot ? 0.9 : alpha)
      const back = { x: tip.x - ux * 2, y: tip.y - uy * 2 }
      px(back.x - uy * 1.5, back.y + ux * 1.5, c.fg, 0.8)
      px(back.x + uy * 1.5, back.y - ux * 1.5, c.fg, 0.8)
      px(tip.x, tip.y, c.fg, 0.9)
    })

  const planet = (i: number) => {
    const step = steps[i]
    const p = orbitPoint(i, n, t)
    // A short trail of fading pixels behind each step.
    for (let k = 1; k <= 3; k++) {
      const q = orbitPoint(i, n, t - k * 0.35)
      px(q.x, q.y, c.fg, 0.5 - k * 0.13)
    }
    if (live.writing === step.skill) {
      // Being written: solid signal colour with a flickering halo.
      block(p.x, p.y, 5, c.signal)
      if (tick % 4 < 2) for (const [ox, oy] of [[-4, 0], [4, 0], [0, -4], [0, 4]]) px(p.x + ox, p.y + oy, c.signal, 0.8)
      return
    }
    block(p.x, p.y, 5, c.fg)
    if (!have.has(step.skill) && !live.written.has(step.skill)) {
      // To write: hollow, with a blinking red core. Yours: solid.
      ctx.clearRect(Math.round(p.x - 1.5), Math.round(p.y - 1.5), 3, 3)
      if (tick % 12 < 8) px(p.x, p.y, c.signal)
    }
    if (!named)
      [...String(i + 1)].forEach((digit, d) =>
        DIGITS[digit].forEach((row, gy) =>
          [...row].forEach((bit, gx) => bit === '1' && px(p.x + 5 + d * 4 + gx, p.y - 7 + gy, c.fg, 0.9)),
        ),
      )
  }

  // Steps behind the centre first, then the centre, then the ones in front.
  steps.forEach((_, i) => orbitPoint(i, n, t).behind && planet(i))

  // The workflow: a square with cut corners, and four rays that turn in steps.
  block(cx, cy, 8, c.fg)
  for (const [dx, dy] of [[-4, -4], [3, -4], [-4, 3], [3, 3]]) ctx.clearRect(cx + dx, cy + dy, 1, 1)
  const turn = (tick % 8) * (Math.PI / 4)
  for (let r = 0; r < 4; r++) {
    const a = turn + (r * Math.PI) / 2
    px(cx + Math.cos(a) * 7, cy + Math.sin(a) * 7, c.signal)
  }

  steps.forEach((_, i) => !orbitPoint(i, n, t).behind && planet(i))
  ctx.globalAlpha = 1
}

export function WorkflowMap({
  name,
  steps,
  have,
  writing = null,
  written = new Set(),
}: {
  name: string
  steps: PlannedStep[]
  have: Set<string>
  writing?: string | null
  written?: Set<string>
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  // Read by the drawing loop each frame, so a run's progress doesn't restart the animation.
  const live = useRef<Live>({ writing, written })
  useEffect(() => {
    live.current = { writing, written }
  })
  const wrap = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0)
  const [room, setRoom] = useState(0) // the column's width: names may use the margin beside the canvas
  const H = orbitHeight(steps.length)
  const named = scale >= 2 // names need about 120 px a side; phones get numbers instead

  useEffect(() => {
    // Whole-number scaling keeps every pixel the same size. Resizing in the next frame:
    // changing the canvas inside the callback would make the observer report again.
    const fit = new ResizeObserver(([entry]) =>
      requestAnimationFrame(() => {
        setScale(Math.max(1, Math.floor(entry.contentRect.width / W)))
        setRoom(entry.contentRect.width)
      }),
    )
    fit.observe(wrap.current!)
    return () => fit.disconnect()
  }, [])

  useEffect(() => {
    const el = canvas.current!
    const ctx = el.getContext('2d')!
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    let visible = true
    const start = performance.now()
    const frame = () => draw(ctx, steps, have, live.current, calm ? 0 : (performance.now() - start) / 1000, colors(el), named)
    const seen = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting))
    seen.observe(el)
    frame()
    const id = calm ? 0 : window.setInterval(() => visible && !document.hidden && frame(), 1000 / FPS)
    return () => {
      clearInterval(id)
      seen.disconnect()
    }
  }, [steps, have, named, H])

  return (
    <div className="wf-orbit" ref={wrap} aria-hidden="true">
      <div className="wf-stage" style={{ width: W * scale, height: H * scale }}>
        <canvas ref={canvas} width={W} height={H} style={{ width: W * scale, height: H * scale }} />
        {named &&
          steps.map((step, i) => {
            const slot = labelSlot(i, steps.length)
            const left = slot.side === 'left'
            return (
              <span
                key={step.skill}
                className={`wf-label ${have.has(step.skill) ? 'wf-yours' : ''} ${writing === step.skill ? 'wf-writing' : ''}`}
                style={{
                  top: slot.y * scale,
                  // The name ends (left side) or starts (right side) where its leader ends.
                  ...(left ? { right: (W - slot.x) * scale + 4 } : { left: slot.x * scale + 4 }),
                  maxWidth: (left ? slot.x : W - slot.x) * scale - 8 + (room - W * scale) / 2,
                  textAlign: left ? 'right' : 'left',
                }}
                title={step.skill}
              >
                {i + 1} {step.skill}
                {written.has(step.skill) && writing !== step.skill && ' ✓'}
              </span>
            )
          })}
      </div>
      <p className="wf-name small muted">{name}</p>
    </div>
  )
}
