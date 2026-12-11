import rulesMarkdown from '../../../docs/RULES.md?raw'

// -------- The rules, read from docs/RULES.md at build time, so the page can't drift from it --------
export type Rule = { id: string; check: string; severity: string; source: string }
export type RuleGroup = { title: string; rules: Rule[] }

export function parseRules(markdown: string): RuleGroup[] {
  const groups: RuleGroup[] = []
  for (const line of markdown.split(/\r?\n/)) {
    const heading = /^## (.+)$/.exec(line)
    if (heading) groups.push({ title: heading[1].replace(/\s*\(`.*$/, ''), rules: [] })
    const row = /^\|\s*((?:SK|WF|EX)\d+)\s*\|(.+)\|(.+)\|(.+)\|\s*$/.exec(line)
    if (row && groups.length)
      groups.at(-1)!.rules.push({ id: row[1], check: row[2].trim(), severity: row[3].trim(), source: row[4].trim() })
  }
  return groups.filter((g) => g.rules.length)
}

export const RULE_GROUPS = parseRules(rulesMarkdown)
export const RULE_COUNT = RULE_GROUPS.reduce((n, g) => n + g.rules.length, 0)
