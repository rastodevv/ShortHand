import { useTitle } from '../lib/useTitle'
import { Terminal } from '../station/Terminal'

// -------- The ticket: the finished skill on the board, with Copy and Download below --------
export function Ticket() {
  useTitle('Ticket')
  return <Terminal view={{ kind: 'ticket' }} />
}
