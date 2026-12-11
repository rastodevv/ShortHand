import { expect, test } from 'vitest'
import { GUTTER, labelSlot, MAX_RINGS, ORBIT_W, orbitHeight, orbitPoint } from './orbit'

const COUNTS = [1, 2, 3, 4, 5, 10, 13, 30]

test('every step stays inside the orbit area, between the label gutters', () => {
  for (const count of COUNTS)
    for (let i = 0; i < count; i++)
      for (let t = 0; t < 60; t += 0.7) {
        const p = orbitPoint(i, count, t)
        expect(p.x - 3).toBeGreaterThanOrEqual(GUTTER)
        expect(p.x + 3).toBeLessThanOrEqual(ORBIT_W - GUTTER)
        expect(p.y - 3).toBeGreaterThanOrEqual(0)
        expect(p.y + 3).toBeLessThanOrEqual(orbitHeight(count))
      }
})

test('never more than four rings, and steps on one ring never touch', () => {
  for (const count of COUNTS) {
    const rings = new Set(Array.from({ length: count }, (_, i) => orbitPoint(i, count, 0).ring))
    expect(rings.size).toBe(Math.min(count, MAX_RINGS))
    for (let a = 0; a < count; a++)
      for (let b = a + 1; b < count; b++) {
        const p = orbitPoint(a, count, 5)
        const q = orbitPoint(b, count, 5)
        if (p.ring === q.ring) expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeGreaterThan(6)
      }
  }
})

test('labels never overlap: at least one line apart on each side', () => {
  for (const count of COUNTS) {
    const slots = Array.from({ length: count }, (_, i) => labelSlot(i, count))
    for (const side of ['left', 'right']) {
      const ys = slots.filter((s) => s.side === side).map((s) => s.y)
      ys.slice(1).forEach((y, k) => expect(y - ys[k]).toBeGreaterThanOrEqual(8))
      ys.forEach((y) => expect(y).toBeLessThanOrEqual(orbitHeight(count)))
    }
  }
})
