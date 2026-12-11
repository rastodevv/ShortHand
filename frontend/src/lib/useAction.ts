import { useState } from 'react'

// -------- Sign-in calls: a busy flag and a plain error message --------
/** Run an auth call with a busy flag and a plain error message. */
export function useAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const run = async (action: () => Promise<{ error: { message: string } | null }>, then: () => void) => {
    setBusy(true)
    setError('')
    try {
      const { error } = await action()
      if (error) setError(error.message)
      else then()
    } catch {
      setError("Can't reach the sign-in service. Check your connection and try again.")
    } finally {
      setBusy(false)
    }
  }
  return { busy, error, setError, run }
}
