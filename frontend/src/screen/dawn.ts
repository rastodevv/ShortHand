// -------- Where the landscape's sky is heading: 0 is night, 1 is sunrise --------
export let dawn = 0
export const changes = new EventTarget()

export function setDawn(value: number) {
  dawn = value
  changes.dispatchEvent(new Event('dawn'))
}
