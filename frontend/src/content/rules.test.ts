import { expect, test } from 'vitest'
import { RULE_GROUPS, parseRules } from './rules'

test('every rule in docs/RULES.md reaches the page: 26 rules in 3 groups', () => {
  expect(RULE_GROUPS.map((g) => g.rules.length)).toEqual([13, 9, 4])
  expect(RULE_GROUPS.flatMap((g) => g.rules.map((r) => r.id))).toContain('SK07')
})

test('a rule row keeps its check, severity and source', () => {
  const [group] = parseRules('## Every SKILL.md (`x.py`)\n| SK04 | `description` is short | error | Spec |\n')
  expect(group).toEqual({
    title: 'Every SKILL.md',
    rules: [{ id: 'SK04', check: '`description` is short', severity: 'error', source: 'Spec' }],
  })
})

test('paper links open the files on GitHub, other links stay as they are', async () => {
  const { toDocsLink } = await import('../lib/docsLinks')
  expect(toDocsLink('research/phase9-similarity/README.md')).toBe(
    'https://github.com/rastodevv/ShortHand/blob/main/docs/research/phase9-similarity/README.md',
  )
  expect(toDocsLink('https://agentskills.io')).toBe('https://agentskills.io')
  expect(toDocsLink('#limits')).toBe('#limits')
})

test('paper links never become javascript: links', async () => {
  const { paperLink } = await import('../lib/docsLinks')
  expect(paperLink('javascript:alert(1)')).toBe('')
  expect(paperLink('research/README.md')).toBe('https://github.com/rastodevv/ShortHand/blob/main/docs/research/README.md')
})
