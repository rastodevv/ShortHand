import { useEffect, useRef } from 'react'
import { BAYER, loop, pack } from './pixels'
import './Starfield.css'

// -------- Deep space behind every page: stars at many depths, and a few far-off worlds --------
// Near stars are bigger and brighter and drift towards you; moving the pointer shifts near
// things more than far ones, so the field has depth. Drawn at half resolution for square pixels.
type Star = { x: number; y: number; z: number; p: number; tint: number[] }
type World = { x: number; y: number; z: number; r: number; lit: number[]; dark: number[]; bands?: boolean; ring?: boolean }

const TINTS = [
  [239, 230, 210],
  [200, 214, 255],
  [255, 196, 160],
  [255, 255, 255],
]

function star(z: number): Omit<Star, 'tint'> {
  return { x: (Math.random() * 2 - 1) * 1.6, y: (Math.random() * 2 - 1) * 1.1, z: 0.04 + z * 0.96, p: Math.random() * 6.28 }
}

export function Starfield() {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const c = canvas.current!
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    const stars: Star[] = Array.from({ length: 650 }, () => ({ ...star(Math.random()), tint: TINTS[Math.floor(Math.random() * TINTS.length)] }))
    const worlds: World[] = [
      // Kept clear of the top-left, where pages put their headings.
      { x: 0.18, y: -0.78, z: 0.35, r: 18, lit: [255, 122, 69], dark: [70, 30, 18], bands: true },
      { x: 0.86, y: 0.62, z: 0.6, r: 14, lit: [190, 205, 235], dark: [30, 38, 60], ring: true },
      { x: -0.7, y: 0.8, z: 0.85, r: 8, lit: [239, 230, 210], dark: [40, 36, 30] },
      { x: -0.3, y: -0.9, z: 0.95, r: 5, lit: [160, 200, 190], dark: [20, 40, 40] },
    ]
    const mouse = { x: 0, y: 0 }
    const look = { x: 0, y: 0 }
    const onMove = (e: PointerEvent) => {
      mouse.x = e.clientX / innerWidth - 0.5
      mouse.y = e.clientY / innerHeight - 0.5
    }
    addEventListener('pointermove', onMove)
    let img: ImageData | null = null
    let buf = new Uint32Array(0)

    const draw = (dt: number, t: number) => {
      const w = Math.ceil(c.clientWidth / 2)
      const h = Math.ceil(c.clientHeight / 2)
      if (!w || !h) return
      const g = c.getContext('2d')!
      if (c.width !== w || c.height !== h || !img) {
        c.width = w
        c.height = h
        img = g.createImageData(w, h)
        buf = new Uint32Array(img.data.buffer)
      }
      const f = Math.min(w, h) * 0.5
      const cx = w / 2
      const cy = h / 2
      buf.fill(0xff000000)
      look.x += (mouse.x - look.x) * 0.04
      look.y += (mouse.y - look.y) * 0.04
      // Brightest wins, so overlapping stars and worlds never darken each other.
      const put = (x: number, y: number, [r, gr, b]: number[], a: number) => {
        if (x < 0 || y < 0 || x >= w || y >= h) return
        const i = y * w + x
        const o = buf[i]
        const k = Math.min(1, a)
        buf[i] = pack(Math.max(o & 255, r * k), Math.max((o >> 8) & 255, gr * k), Math.max((o >> 16) & 255, b * k))
      }
      for (const s of stars) {
        s.z -= dt * 0.012
        if (s.z < 0.04) Object.assign(s, star(1))
        const par = 8 / s.z
        const x = Math.round(cx + (s.x / s.z) * f * 0.35 - look.x * par)
        const y = Math.round(cy + (s.y / s.z) * f * 0.35 - look.y * par)
        const a = (0.14 + (1 - s.z) * 0.66) * (s.z > 0.5 ? 0.75 + 0.25 * Math.sin(t * 1.3 + s.p) : 1)
        put(x, y, s.tint, a)
        if (s.z < 0.16) {
          put(x + 1, y, s.tint, a * 0.8)
          put(x, y + 1, s.tint, a * 0.8)
          put(x + 1, y + 1, s.tint, a * 0.6)
        }
      }
      for (const o of worlds) {
        o.x += dt * 0.004 * (1 - o.z * 0.6)
        if (o.x > 1.9) o.x = -1.9
        const par = 8 / o.z
        const R = (o.r * Math.min(w, h)) / 450
        const ox = cx + o.x * w * 0.5 - look.x * par
        const oy = cy + o.y * h * 0.5 - look.y * par
        const fade = 1.15 - o.z
        for (let y = Math.floor(oy - R * 2.2); y <= oy + R * 2.2; y++)
          for (let x = Math.floor(ox - R * 2.2); x <= ox + R * 2.2; x++) {
            const dx = (x - ox) / R
            const dy = (y - oy) / R
            const d2 = dx * dx + dy * dy
            const thr = (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16
            // A flat tilted ring: its front half covers the world, its back half hides behind it.
            const v = dy * 3.4 + dx * 0.6
            const rr = Math.sqrt(dx * dx + v * v)
            if (o.ring && rr > 1.4 && rr < 2 && (d2 > 1 || v > 0)) {
              if (thr < 0.5) put(x, y, o.lit, 0.6 * fade)
              continue
            }
            if (d2 > 1) continue
            const lam = Math.max(0, -0.6 * dx - 0.45 * dy + 0.66 * Math.sqrt(1 - d2))
            const band = o.bands ? 0.82 + 0.18 * Math.sin(dy * 9 + Math.sin(dx * 3) * 0.8) : 1
            const col = lam * band > thr ? o.lit : lam > 0.02 && thr < 0.3 ? o.dark : null
            if (col) put(x, y, col, fade)
          }
      }
      g.putImageData(img, 0, 0)
    }

    const stop = loop(draw, calm)
    return () => {
      stop()
      removeEventListener('pointermove', onMove)
    }
  }, [])

  return <canvas ref={canvas} className="starfield" aria-hidden="true" />
}
