import type { Issue, Kind } from '../lib/types'

// -------- Margin marks: one per rule (docs/RULES.md), red pencil on the sheet --------
// SK07 is left out: it's the optional "Claude only" rule, switched off by default.
const SKILL_RULES = ['SK01', 'SK02', 'SK03', 'SK04', 'SK05', 'SK06', 'SK08', 'SK09', 'SK10', 'SK11']
const WORKFLOW_RULES = ['WF1', 'WF2', 'WF3', 'WF4', 'WF5', 'WF6', 'WF7', 'WF8', 'WF9']

export type Mark = { rule: string; state: 'pass' | 'fail' | 'warn' }

/** A rule with no issue passed: the validator only reports what's wrong. */
export function marksFor(kind: Kind, issues: Issue[]): Mark[] {
  const rules = kind === 'workflow' ? [...SKILL_RULES, ...WORKFLOW_RULES] : SKILL_RULES
  return rules.map((rule) => {
    const found = issues.filter((i) => i.rule === rule)
    const state = found.some((i) => i.severity === 'error')
      ? 'fail'
      : found.length
        ? 'warn'
        : 'pass'
    return { rule, state }
  })
}
