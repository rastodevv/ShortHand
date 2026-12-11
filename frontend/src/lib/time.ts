// -------- Time: the live clock and the quota countdown --------
const pad = (n: number) => String(n).padStart(2, '0')

/** 14h 02' 11" (or 2d 04h 11' once it's more than a day away). Never negative. */
export function countdown(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000))
  const d = Math.floor(s / 86400)
  const h = Math.floor((s % 86400) / 3600)
  const m = Math.floor((s % 3600) / 60)
  if (d > 0) return `${d}d ${pad(h)}h ${pad(m)}'`
  return `${pad(h)}h ${pad(m)}' ${pad(s % 60)}"`
}

export function clock(date: Date): string {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

export function shortDate(iso: string): string {
  const d = new Date(iso)
  const month = d.toLocaleString('en-GB', { month: 'short' })
  return `${pad(d.getDate())} ${month} ${d.getFullYear()}  ${pad(d.getHours())}:${pad(d.getMinutes())}`
}
