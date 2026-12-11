// -------- Orbit layout for the workflow map (pure maths, so it can be tested) --------
// The canvas is ORBIT_W real pixels wide: the orbit in the middle, a label gutter on each side.
// Up to 4 rings; with more steps, steps share rings, spaced evenly, so any number fits.
export const ORBIT_W = 224
export const GUTTER = 56 // label room on each side, in canvas pixels
export const MAX_RINGS = 4
const LABEL_GAP = 9 // canvas pixels between labels on one side (18 px on screen at scale 2)

/** Canvas height: tall enough for the orbit, and for every label on the busier side. */
export function orbitHeight(count: number) {
  return Math.max(96, Math.ceil(count / 2) * LABEL_GAP + 8)
}

/** Where step i of count is at time t (seconds). */
export function orbitPoint(i: number, count: number, t: number) {
  const rings = Math.min(count, MAX_RINGS)
  const ring = i % rings
  const slot = Math.floor(i / rings)
  const onRing = Math.ceil((count - ring) / rings) // steps sharing this ring
  const rx = 22 + (ring * 28) / Math.max(rings - 1, 1)
  const ry = rx * 0.42
  const speed = 0.5 / (1 + ring * 0.6) // inner rings move faster, like real orbits
  const angle = ring * 1.3 + (slot * Math.PI * 2) / onRing + t * speed
  const cy = orbitHeight(count) / 2
  return {
    x: ORBIT_W / 2 + Math.cos(angle) * rx,
    y: cy + Math.sin(angle) * ry,
    behind: Math.sin(angle) < 0, // drawn behind the centre square
    rx,
    ry,
    ring,
  }
}

/** Where step i's name sits: even steps on the left, odd on the right, top to bottom. */
export function labelSlot(i: number, count: number) {
  const side: 'left' | 'right' = i % 2 === 0 ? 'left' : 'right'
  const onSide = side === 'left' ? Math.ceil(count / 2) : Math.floor(count / 2)
  const row = Math.floor(i / 2)
  const h = orbitHeight(count)
  const y = Math.round(((row + 0.5) * h) / Math.max(onSide, 1))
  return { side, x: side === 'left' ? GUTTER : ORBIT_W - GUTTER, y }
}
