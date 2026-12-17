// -------- How far the job is (0 to 1) and whether something runs: the background follows both --------
export const state = { energy: 0, working: false, ripple: 9 }

export function setProgress(energy: number, working: boolean) {
  if (energy > state.energy) state.ripple = 0 // a finished step sends a wave through the field
  state.energy = energy
  state.working = working
}
export const pulse = () => (state.ripple = 0) // a sent message does too
