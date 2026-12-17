import { useEffect, useRef } from 'react'
import { state } from './progress'

// -------- 3D background (docs/reference/ide.html): points in perspective that swell while working --------
// Reduced motion: one still frame.
export function Background() {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const cv = canvas.current!
    const g = cv.getContext('2d')!
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    let W = 0
    let H = 0
    let t = 0
    let mx = 0
    let my = 0
    let lift = 0
    const dust = Array.from({ length: 220 }, () => ({ x: (Math.random() - 0.5) * 3200, y: (Math.random() - 0.7) * 1400, z: Math.random() * 1600 + 60 }))
    const paint = () => {
      lift += ((state.working ? 1 : 0) + state.energy * 0.5 - lift) * 0.04
      g.clearRect(0, 0, W, H)
      const COLS = 46
      const ROWS = 30
      const focal = H * 0.9
      const fog = g.createRadialGradient(W / 2, H * 0.42, 0, W / 2, H * 0.42, W * 0.65)
      fog.addColorStop(0, `rgba(76,141,255,${0.13 + lift * 0.08})`)
      fog.addColorStop(1, 'rgba(76,141,255,0)')
      g.fillStyle = fog
      g.fillRect(0, 0, W, H)
      for (const p of dust) {
        p.z -= 1.4 + lift * 5
        if (p.z < 60) {
          p.z = 1600
          p.x = (Math.random() - 0.5) * 3200
          p.y = (Math.random() - 0.7) * 1400
        }
        const k = focal / p.z
        const x = W / 2 + (p.x - mx * 260) * k
        const y = H * 0.42 + (p.y - my * 160) * k
        g.fillStyle = `rgba(170,200,255,${Math.min(0.8, (1 - p.z / 1600) * 1.1)})`
        g.fillRect(x, y, k * 2.4, k * 2.4)
      }
      let last: number[][] | null = null
      for (let z = ROWS; z > 0; z--) {
        // far rows first
        const row: number[][] = []
        for (let i = 0; i <= COLS; i++) {
          const x = (i - COLS / 2) * 90
          const depth = 220 + z * 75
          const dist = Math.hypot(x, depth - 900)
          const r = state.ripple
          const wave =
            Math.sin(x / 260 + t / 45) * Math.cos(depth / 210 - t / 60) * (55 + lift * 70) +
            (r < 8 ? Math.exp(-((dist - r * 420) ** 2) / 20000) * 130 * (1 - r / 8) : 0)
          const yaw = mx * 0.18
          const rx = x * Math.cos(yaw) - (depth - 900) * Math.sin(yaw)
          const rz = x * Math.sin(yaw) + (depth - 900) * Math.cos(yaw) + 900
          const k = focal / Math.max(120, rz)
          row.push([W / 2 + rx * k, H * (0.36 + my * 0.05) + (330 - wave) * k, k, wave])
        }
        const fade = 1 - z / ROWS
        g.strokeStyle = `rgba(125,160,230,${0.12 + fade * 0.5})`
        g.lineWidth = 1
        g.beginPath()
        row.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
        if (last)
          for (let i = 0; i <= COLS; i += 2) {
            g.moveTo(row[i][0], row[i][1])
            g.lineTo(last[i][0], last[i][1])
          }
        g.stroke()
        for (const [x, y, k, wave] of row)
          if (wave > 30) {
            g.fillStyle = `rgba(110,170,255,${fade * Math.min(1, wave / 110)})`
            g.fillRect(x - k, y - k, k * 2.6, k * 2.6)
          }
        last = row
      }
    }
    const size = () => {
      W = cv.width = innerWidth
      H = cv.height = innerHeight
      paint()
    }
    size()
    addEventListener('resize', size)
    if (still) return () => removeEventListener('resize', size)
    const point = (e: PointerEvent) => {
      mx = e.clientX / innerWidth - 0.5
      my = e.clientY / innerHeight - 0.5
    }
    addEventListener('pointermove', point)
    let frame = 0
    // It moves only while something happens: a job running, a wave passing, the swell settling.
    // Idle, it stays a still frame.
    const tick = () => {
      const target = (state.working ? 1 : 0) + state.energy * 0.5
      if (state.working || state.ripple < 8 || Math.abs(target - lift) > 0.01) {
        t++
        state.ripple += 0.06
        paint()
      }
      frame = requestAnimationFrame(tick)
    }
    tick()
    return () => {
      cancelAnimationFrame(frame)
      removeEventListener('resize', size)
      removeEventListener('pointermove', point)
    }
  }, [])

  return <canvas ref={canvas} id="bg" aria-hidden="true" />
}
