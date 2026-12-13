import type { PlannedStep } from '../lib/types'

// -------- A workflow as stops on a rail line: each skill a stop, the result the terminus --------
// The line is drawn in CSS; the list itself carries the names and the choices, so it reads
// the same to a screen reader as it looks.
export type StopState = 'write' | 'yours' | 'writing' | 'written'

type Props = {
  steps: PlannedStep[]
  final: string
  stateOf: (skill: string) => StopState
  locked: boolean // after "Write", the choices can't change
  choose: (skill: string, owned: boolean) => void
  paste: Record<string, string>
  setPaste: (skill: string, text: string) => void
  pastedAlready: Record<string, string>
}

const SAYS: Record<StopState, string> = {
  write: 'to write',
  yours: 'your skill',
  writing: 'being written',
  written: 'written',
}

export function RailMap({ steps, final, stateOf, locked, choose, paste, setPaste, pastedAlready }: Props) {
  return (
    <ol className="rail" aria-label="Workflow stops">
      {steps.map((step) => {
        const state = stateOf(step.skill)
        const owned = state === 'yours'
        return (
          <li key={step.skill} className={`stop stop-${state}`}>
            <span className="stop-dot" aria-hidden="true" />
            <div className="stop-body">
              <p>
                <code>{step.skill}</code> <span className="muted">{step.purpose}</span>
                {step.external && <span className="stop-tag"> asks before acting</span>}
                <span className="sr-only">, {SAYS[state]}</span>
              </p>
              {!locked && (
                <div className="row" role="group" aria-label={`${step.skill}: write it or use yours`}>
                  <button type="button" className="btn-line" aria-pressed={!owned} onClick={() => choose(step.skill, false)}>
                    Write it
                  </button>
                  <button type="button" className="btn-line" aria-pressed={owned} onClick={() => choose(step.skill, true)}>
                    I have it
                  </button>
                </div>
              )}
              {owned && !locked && !(step.skill in pastedAlready) && (
                <div className="field">
                  <label htmlFor={`paste-${step.skill}`}>Paste your {step.skill} SKILL.md</label>
                  <textarea id={`paste-${step.skill}`} rows={4} value={paste[step.skill] ?? ''} onChange={(e) => setPaste(step.skill, e.target.value)} />
                </div>
              )}
            </div>
          </li>
        )
      })}
      <li className="stop stop-terminus">
        <span className="stop-dot" aria-hidden="true" />
        <div className="stop-body">
          <p>
            <span className="muted">Arrives at </span>
            <code>{final}</code>
          </p>
        </div>
      </li>
    </ol>
  )
}
