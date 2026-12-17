// -------- Toasts are asked for from anywhere; <Toasts /> shows them --------
export const notes = new EventTarget()
export const toast = (text: string) => notes.dispatchEvent(new CustomEvent('toast', { detail: text }))
