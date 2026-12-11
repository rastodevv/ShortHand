// -------- Shared by the starfield and the planet: dithering and a calm animation loop --------

/** 4 x 4 ordered-dither thresholds (Bayer), 0-15. */
export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]

/** An opaque pixel for a Uint32Array over ImageData (little-endian: ABGR). */
export function pack(r: number, g: number, b: number) {
  return (0xff000000 | (b << 16) | (g << 8) | r) >>> 0
}

/**
 * Calls draw(dt, t) about 30 times a second while the tab is visible; once if calm
 * (reduced motion). Returns a stop function.
 */
export function loop(draw: (dt: number, t: number) => void, calm: boolean) {
  let raf = 0
  let last = 0
  const tick = (now: number) => {
    if (now - last > 33 && !document.hidden) {
      draw(last ? Math.min(0.1, (now - last) / 1000) : 0.033, now / 1000)
      last = now
    }
    raf = requestAnimationFrame(tick)
  }
  if (calm) draw(0, 0)
  else raf = requestAnimationFrame(tick)
  return () => cancelAnimationFrame(raf)
}
