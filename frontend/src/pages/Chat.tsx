import { useTitle } from '../lib/useTitle'
import { Terminal } from '../station/Terminal'

// -------- Chat: the departures board, where you talk, choose the plan and watch it written --------
export function Chat() {
  useTitle('')
  return <Terminal view={{ kind: 'chat' }} />
}
