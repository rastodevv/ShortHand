import { useEffect, useRef } from 'react'
import { BAYER, loop, pack } from './pixels'

// -------- The home page's world: a dithered planet with skills orbiting it --------
// The planet and orbits are drawn at half resolution and scaled up without smoothing, so the
// dither stays chunky; the names are drawn on top at full resolution, so they stay sharp.
const NIGHT = pack(27, 39, 64)
const CREAM = pack(239, 230, 210)
const ORANGE = pack(255, 122, 69)

/** Smooth value noise on a longitude x latitude grid that wraps around: the planet's land. */
function landTexture(TW = 128, TH = 64) {
  const out = new Float32Array(TW * TH)
  const rnd = (x: number, y: number, f: number) => {
    const s = Math.sin((x % f) * 127.1 + y * 311.7 + f * 17.3) * 43758.5453
    return s - Math.floor(s)
  }
  const smooth = (u: number, v: number, f: number) => {
    const x = u * f
    const y = (v * f) / 2
    const [x0, y0] = [Math.floor(x), Math.floor(y)]
    const [fx, fy] = [x - x0, y - y0]
    const sx = fx * fx * (3 - 2 * fx)
    const sy = fy * fy * (3 - 2 * fy)
    const [a, b, c, d] = [rnd(x0, y0, f), rnd(x0 + 1, y0, f), rnd(x0, y0 + 1, f), rnd(x0 + 1, y0 + 1, f)]
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy
  }
  for (let j = 0; j < TH; j++)
    for (let i = 0; i < TW; i++) out[j * TW + i] = smooth(i / TW, j / TH, 6) * 0.55 + smooth(i / TW, j / TH, 12) * 0.3 + smooth(i / TW, j / TH, 24) * 0.15
  return { TW, TH, out }
}

export function Planet({ names, className }: { names: string[]; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const c = canvas.current!
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    const tex = landTexture()
    const sats = names.map((name, i) => ({ name, a: i * 0.9, ring: i % 3, v: 0.05 + (i % 3) * 0.012 }))
    const low = document.createElement('canvas')
    let img: ImageData | null = null
    let buf = new Uint32Array(0)
    let rot = 0

    const draw = (dt: number) => {
      const dpr = devicePixelRatio || 1
      const W = c.clientWidth
      const H = c.clientHeight
      if (!W || !H) return
      if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) {
        c.width = Math.round(W * dpr)
        c.height = Math.round(H * dpr)
      }
      const w = Math.ceil(W / 2)
      const h = Math.ceil(H / 2)
      const lg = low.getContext('2d')!
      if (low.width !== w || low.height !== h || !img) {
        low.width = w
        low.height = h
        img = lg.createImageData(w, h)
        buf = new Uint32Array(img.data.buffer)
      }
      buf.fill(0)
      const narrow = W < 760
      const cx = (narrow ? 0.5 : 0.7) * w
      const cy = (narrow ? 0.24 : 0.52) * h
      const R = narrow ? Math.min(w, h) * 0.2 : Math.min(w * 0.17, h * 0.28)
      rot += dt * 0.06
      const { TW, TH, out } = tex
      for (let y = Math.max(0, Math.floor(cy - R - 4)); y <= Math.min(h - 1, cy + R + 4); y++)
        for (let x = Math.max(0, Math.floor(cx - R - 4)); x <= Math.min(w - 1, cx + R + 4); x++) {
          const dx = (x - cx) / R
          const dy = (y - cy) / R
          const d2 = dx * dx + dy * dy
          const thr = (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16
          if (d2 > 1) {
            // A thin warm glow on the lit edge, dithered so it fades out.
            if (((1.075 - Math.sqrt(d2)) / 0.075) * Math.max(0, -(dx * 0.6 + dy * 0.5)) > thr) buf[y * w + x] = ORANGE
            continue
          }
          const nz = Math.sqrt(1 - d2)
          const lam = Math.max(0, dx * -0.55 + dy * -0.42 + nz * 0.72)
          const lon = Math.atan2(dx, nz) / 6.2832 + rot
          const lat = Math.asin(dy) / 3.1416 + 0.5
          const land = out[Math.min(TH - 1, Math.floor(lat * TH)) * TW + Math.floor((((lon % 1) + 1) % 1) * TW)] > 0.56
          const v = lam * (0.62 + (land ? 0.42 : 0))
          buf[y * w + x] = v > thr ? (land && v > 0.85 && thr > 0.7 ? ORANGE : CREAM) : NIGHT
        }
      lg.putImageData(img, 0, 0)

      const g = c.getContext('2d')!
      g.setTransform(1, 0, 0, 1, 0, 0)
      g.clearRect(0, 0, c.width, c.height)
      g.imageSmoothingEnabled = false
      g.drawImage(low, 0, 0, w * 2 * dpr, h * 2 * dpr)
      // Orbits and names at full resolution: one canvas pixel of the planet is 2 CSS pixels.
      g.setTransform(dpr * 2, 0, 0, dpr * 2, 0, 0)
      // Names and orbits take the theme's colours, so they read on black and on cream.
      const css = getComputedStyle(c)
      const [fg, muted] = [css.getPropertyValue('--fg').trim(), css.getPropertyValue('--muted').trim()]
      const [ct, st] = [Math.cos(-0.32), Math.sin(-0.32)]
      const place = (ring: number, a: number) => {
        const rx = R * (1.3 + ring * 0.22)
        const ex = Math.cos(a) * rx
        const ey = Math.sin(a) * rx * 0.26
        return { x: cx + ex * ct - ey * st, y: cy + ex * st + ey * ct, front: Math.sin(a) > 0 }
      }
      const hidden = (p: { x: number; y: number; front: boolean }) => !p.front && (p.x - cx) ** 2 + (p.y - cy) ** 2 < R * R
      for (let ring = 0; ring < 3; ring++)
        for (let k = 0; k < 180; k += 3) {
          const p = place(ring, (k / 180) * Math.PI * 2)
          if (hidden(p)) continue
          g.globalAlpha = p.front ? 0.6 : 0.3
          g.fillStyle = muted
          g.fillRect(Math.round(p.x), Math.round(p.y), 1, 1)
        }
      g.font = '7px "Geist Mono", monospace'
      g.lineJoin = 'round'
      g.textBaseline = 'middle'
      for (const s of sats) {
        s.a += dt * s.v
        const p = place(s.ring, s.a)
        if (hidden(p)) continue
        g.globalAlpha = p.front ? 1 : 0.55
        g.fillStyle = fg
        g.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, 2, 2)
        g.globalAlpha = 1
        g.lineWidth = 1.5
        g.strokeStyle = css.getPropertyValue('--bg').trim()
        g.strokeText(s.name, Math.round(p.x) + 4, p.y)
        g.globalAlpha = p.front ? 1 : 0.55
        g.fillText(s.name, Math.round(p.x) + 4, p.y)
      }
      g.globalAlpha = 1
    }
    return loop(draw, calm)
  }, [names])

  return <canvas ref={canvas} className={className} aria-hidden="true" />
}
