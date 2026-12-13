import { useEffect, useRef } from 'react'
import { trains } from './train'

// -------- The station, drawn in pixels: dusk in the dark theme, daytime in the light one --------
// Iron roof, lamps, rails, the town beyond, a bench, a traveller and pigeons. A train passes
// when you send a message (trainArrives). Reduced motion: one still frame, no train.
const H = 220

type Palette = {
  sky: string[]
  stars: boolean
  sun: [string, string, number] // outer, inner, height
  town: string
  window: string
  lit: number // share of town windows lit
  rail: [string, string, string, string]
  platform: [string, string, string, string]
  iron: [string, string]
  lamp: string | null // lamp light, or none by day
  traveller: [string, string]
  pigeon: [string, string]
}

const DUSK: Palette = {
  sky: ['#1b1236', '#2e1b4d', '#4d2563', '#7c3270', '#b4466a', '#e3685c', '#f8975a', '#ffc46b'],
  stars: true,
  sun: ['#ffe29a', '#fff4cf', 134],
  town: '#4a2257',
  window: '#ffcf77',
  lit: 0.3,
  rail: ['#241427', '#4a3038', '#b9a7b0', '#8a7580'],
  platform: ['#6d5663', '#8b7280', '#ffc23d', '#57424f'],
  iron: ['#140d22', '#2c1f3d'],
  lamp: 'rgba(255,205,120,.10)',
  traveller: ['#24162c', '#f0c29a'],
  pigeon: ['#b8b4c8', '#8f8aa6'],
}

const DAY: Palette = {
  sky: ['#6fb3e8', '#7ebdea', '#8fc7ec', '#a1d1ee', '#b4dbef', '#c7e4ef', '#d9ecee', '#e9f2ea'],
  stars: false,
  sun: ['#fff1b0', '#fffbe6', 46],
  town: '#8aa7bf',
  window: '#dbe9f2',
  lit: 0.18,
  rail: ['#5d5a57', '#7a6a5c', '#c9c4bd', '#a39d95'],
  platform: ['#b9ada0', '#d3c8bb', '#e0a526', '#a3968a'],
  iron: ['#2f3b40', '#55666d'],
  lamp: null,
  traveller: ['#30404a', '#e8b48c'],
  pigeon: ['#9c98a8', '#77728a'],
}

const rnd = (n: number) => {
  const v = Math.sin(n * 127.1) * 43758.5453
  return v - Math.floor(v)
}

function paint(g: CanvasRenderingContext2D, W: number, t: number, train: number | null, p: Palette) {
  const r = (c: string, x: number, y: number, w = 1, h = 1) => {
    g.fillStyle = c
    g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
  }
  const disc = (c: string, x: number, y: number, rad: number) => {
    for (let j = -rad; j <= rad; j++) {
      const w = Math.sqrt(rad * rad - j * j)
      r(c, x - w, y + j, w * 2, 1)
    }
  }
  // Sky in dithered bands.
  p.sky.forEach((c, i) => {
    r(c, 0, i * 20, W, 21)
    if (i) for (let x = 0; x < W; x += 2) {
      r(c, x, i * 20 - 1)
      r(c, x + 1, i * 20 - 2)
    }
  })
  if (p.stars) for (let i = 0; i < 70; i++) if (rnd(i + Math.floor(t / 12)) > 0.03) r('#ffffff99', rnd(i) * W, rnd(i + 9) * 60)
  disc(p.sun[0], W * 0.76, p.sun[2], 17)
  disc(p.sun[1], W * 0.76, p.sun[2], 12)
  // The town beyond the tracks.
  for (let x = -4, i = 0; x < W; i++) {
    const w = (10 + rnd(i) * 18) | 0
    const h = (10 + rnd(i + 40) * 34) | 0
    r(p.town, x, 160 - h, w, h)
    for (let y = 164 - h; y < 154; y += 6)
      for (let k = x + 2; k < x + w - 2; k += 5) if (rnd(k * 7 + y) > 1 - p.lit) r(p.window, k, y, 2, 2)
    x += w + 1
  }
  // Rails.
  r(p.rail[0], 0, 156, W, 18)
  for (let x = 0; x < W; x += 9) r(p.rail[1], x, 168, 5, 4)
  r(p.rail[2], 0, 167, W, 1)
  r(p.rail[3], 0, 172, W, 1)
  if (train !== null) {
    for (let car = 0; car < 4; car++) {
      const x = train + car * 92
      r('#12302b', x, 130, 88, 36)
      r('#1f5247', x, 133, 88, 30)
      r('#c99a45', x, 154, 88, 3)
      r('#0d1f1c', x, 128, 88, 4)
      for (let w = 6; w < 78; w += 15) {
        r('#ffd98a', x + w, 138, 10, 12)
        if (rnd(car * 9 + w) > 0.5) {
          r('#5a3550', x + w + 3, 142, 4, 4)
          r('#5a3550', x + w + 2, 146, 6, 4)
        }
      }
      for (const w of [8, 20, 62, 74]) disc('#0b0b0e', x + w, 167, 4)
    }
    disc('#fff6c4', train + 2, 156, 2)
  }
  // Platform.
  r(p.platform[0], 0, 174, W, 46)
  r(p.platform[1], 0, 174, W, 3)
  r(p.platform[2], 0, 178, W, 3)
  for (let y = 186; y < 220; y += 9) {
    r(p.platform[3], 0, y, W, 1)
    for (let x = (y * 5) % 24; x < W; x += 24) r(p.platform[3], x, y, 1, 9)
  }
  // Iron roof, columns and lamps.
  r(p.iron[0], 0, 0, W, 6)
  const gap = Math.max(70, W / 4)
  for (let x = 8; x < W + gap; x += gap) {
    for (let i = 0; i <= gap; i++) {
      const y = 6 + Math.pow((i / gap) * 2 - 1, 2) * 20
      r(p.iron[0], x + i, y, 1, 3)
      if (i % 11 === 0) r(p.iron[0], x + i, 6, 1, y - 6)
    }
    r(p.iron[0], x - 3, 6, 6, 182)
    r(p.iron[1], x - 1, 6, 1, 182)
    r(p.iron[0], x - 6, 184, 12, 5)
    r(p.iron[0], x - 6, 26, 12, 4)
    if (p.lamp) {
      g.fillStyle = p.lamp
      g.beginPath()
      g.moveTo(x + 11, 48)
      g.lineTo(x - 12, 200)
      g.lineTo(x + 36, 200)
      g.fill()
    }
    r(p.iron[0], x + 3, 40, 10, 2)
    r(p.iron[0], x + 8, 42, 8, 5)
    r(p.lamp ? '#ffe29a' : '#d9d2c0', x + 9, 47, 6, 3)
  }
  // Bench, traveller and pigeons.
  const b = W * 0.1
  r('#3b2016', b, 192, 30, 3)
  r('#3b2016', b, 186, 30, 3)
  r('#1c100c', b + 2, 195, 3, 8)
  r('#1c100c', b + 25, 195, 3, 8)
  const m = W * 0.89
  const sway = t % 40 < 20 ? 1 : 0
  r(p.traveller[0], m, 184 + sway, 9, 17 - sway)
  r(p.traveller[1], m + 2, 178 + sway, 5, 6)
  r(p.traveller[0], m + 1, 176 + sway, 7, 3)
  r(p.traveller[0], m + 1, 201, 3, 7)
  r(p.traveller[0], m + 6, 201, 3, 7)
  r('#a8452f', m - 10, 196, 8, 11)
  r(p.traveller[0], m - 8, 193, 4, 3)
  for (let i = 0; i < 3; i++) {
    const x = W * 0.24 + i * 13
    const peck = (t + i * 17) % 30 < 5 ? 2 : 0
    r(p.pigeon[0], x, 207, 6, 4)
    r(p.pigeon[1], x + 5, 204 + peck, 3, 3)
    r('#e8a03a', x + 8, 205 + peck, 1, 1)
  }
}

export function Scene() {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const c = canvas.current!
    const g = c.getContext('2d')!
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    let W = 0
    let t = 0
    let train: number | null = null
    const palette = () => (document.documentElement.dataset.theme === 'light' ? DAY : DUSK)
    const draw = () => paint(g, W, t, train, palette())
    const size = () => {
      W = c.width = Math.round((H * innerWidth) / innerHeight)
      c.height = H
      draw()
    }
    const arrive = () => {
      if (!calm) train = W
    }
    // Redraw when the theme changes, so the station turns from dusk to day at once.
    const themes = new MutationObserver(draw)
    themes.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    size()
    addEventListener('resize', size)
    trains.addEventListener('arrive', arrive)
    const id = calm
      ? 0
      : window.setInterval(() => {
          if (document.hidden) return
          t++
          if (train !== null && (train -= 9) < -370) train = null
          draw()
        }, 90)
    return () => {
      clearInterval(id)
      themes.disconnect()
      removeEventListener('resize', size)
      trains.removeEventListener('arrive', arrive)
    }
  }, [])

  return <canvas ref={canvas} className="scene" aria-hidden="true" />
}
