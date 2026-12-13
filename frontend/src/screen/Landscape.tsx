import { useEffect, useRef } from 'react'
import { changes, dawn } from './dawn'

// -------- The landscape behind the chat (docs/reference/mix.html, paint() as it is there) --------
// The sky warms from night to sunrise as the skill gets made. Reduced motion: still frames only.
const rnd = (n: number) => {
  const v = Math.sin(n * 127.1) * 43758.5453
  return v - Math.floor(v)
}
const mix = (a: string, b: string, k: number) =>
  '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')

type Scene = { W: number; H: number; t: number; warm: number; mx: number }

function paint(g: CanvasRenderingContext2D, { W, H, t, warm, mx }: Scene) {
  if (!W || !H) return // not laid out yet
  const glow = (x: number, y: number, r: number, color: string) => {
    const l = g.createRadialGradient(x, y, 0, x, y, r)
    l.addColorStop(0, color)
    l.addColorStop(1, color.slice(0, 7) + '00')
    g.fillStyle = l
    g.fillRect(x - r, y - r, r * 2, r * 2)
  }
  const sky = g.createLinearGradient(0, 0, 0, H * 0.85)
  ;([[0, '#070b17', '#1d3052'], [0.45, '#1b2c4a', '#5f5078'], [0.72, '#5b4f6e', '#c4755f'], [1, '#d0785a', '#e8ab6c']] as const).forEach(
    ([at, night, day]) => sky.addColorStop(at, mix(night, day, warm)),
  )
  g.fillStyle = sky
  g.fillRect(0, 0, W, H)
  for (let i = 0; i < 130; i++) {
    g.globalAlpha = Math.max(0, (0.35 + 0.65 * Math.sin(t / 26 + i * 7)) * (1 - warm * 1.2))
    g.fillStyle = '#fff'
    g.fillRect(rnd(i) * W, rnd(i + 3) * H * 0.55, rnd(i + 9) * 1.8 + 0.4, rnd(i + 9) * 1.8 + 0.4)
  }
  g.globalAlpha = 1
  const sx = W * 0.7 + mx * 10
  const sy = H * (0.74 - warm * 0.34)
  glow(sx, sy, H * 0.42, '#ffb26b66')
  glow(sx, sy, H * 0.14, '#ffe0a8aa')
  g.fillStyle = '#fff1d0'
  g.beginPath()
  g.arc(sx, sy, H * 0.045, 0, 7)
  g.fill()
  ;([['#4a4a68', '#b27d80'], ['#353a55', '#87627a'], ['#222b40', '#594665'], ['#131b29', '#332c47'], ['#070c12', '#141522']] as const).forEach(
    ([night, day], i) => {
      const shift = mx * (i + 1) * 7
      const base = H * (0.64 + i * 0.082)
      const top = (x: number) => base - Math.abs(Math.sin((x + shift) / (190 - i * 20) + i * 1.7)) * H * (0.15 - i * 0.024) - Math.sin((x + shift) / 43 + i * 4) * 5
      g.fillStyle = mix(night, day, warm)
      g.beginPath()
      g.moveTo(0, H)
      for (let x = 0; x <= W + 5; x += 5) g.lineTo(x, top(x))
      g.lineTo(W, H)
      g.fill()
      if (i >= 3)
        for (let n = 0; n < W / 17; n++) {
          // pines on the near ridges
          const x = n * 17 + rnd(n + i * 50) * 12 - (shift % 17)
          const h = 9 + rnd(n + i) * 26 * (i - 2)
          const y = top(x) + 4
          const sway = Math.sin(t / 30 + n) * 1.2
          g.beginPath()
          g.moveTo(x + sway, y - h)
          g.lineTo(x + h * 0.22, y)
          g.lineTo(x - h * 0.22, y)
          g.fill()
        }
      if (i < 4) glow(W * (0.5 + Math.sin(t / 220 + i * 2) * 0.45), base + 6, W * 0.34, '#dbe4ee1c')
    },
  )
}

export function Landscape() {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const cv = canvas.current!
    const g = cv.getContext('2d')!
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const scene: Scene = { W: 0, H: 0, t: 0, warm: still ? dawn : 0, mx: 0 }
    const resize = new ResizeObserver(() => {
      scene.W = cv.width = cv.clientWidth
      scene.H = cv.height = cv.clientHeight
      paint(g, scene)
    })
    resize.observe(cv)
    if (still) {
      const jump = () => {
        scene.warm = dawn
        paint(g, scene)
      }
      changes.addEventListener('dawn', jump)
      return () => {
        resize.disconnect()
        changes.removeEventListener('dawn', jump)
      }
    }
    const point = (e: PointerEvent) => (scene.mx = e.clientX / innerWidth - 0.5) // the mouse parallax
    addEventListener('pointermove', point)
    const id = setInterval(() => {
      if (document.hidden) return
      scene.t++
      scene.warm += (dawn - scene.warm) * 0.04
      paint(g, scene)
    }, 33)
    return () => {
      clearInterval(id)
      resize.disconnect()
      removeEventListener('pointermove', point)
    }
  }, [])

  return <canvas ref={canvas} className="landscape" aria-hidden="true" />
}
