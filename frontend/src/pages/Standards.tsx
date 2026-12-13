import { Fragment, type ReactNode } from 'react'
import { RULE_COUNT, RULE_GROUPS } from '../content/rules'
import { useTitle } from '../lib/useTitle'
import './Standards.css'
import { Board } from '../station/Board'

// -------- Standards: the rules, where each comes from, and every score with the file behind it --------
const REPO = 'https://github.com/rastodevv/ShortHand/blob/main/'
const SOURCES: Record<string, string> = {
  Spec: 'https://agentskills.io/specification',
  Report: REPO + 'docs/research/Research_Report.md',
  Ours: REPO + 'skills/workflow-creator/references/skillflow-v1.md',
}

/** `code` spans in the rule text, shown as code: split on backticks, never parsed as HTML. */
function Inline({ text }: { text: string }) {
  return (
    <>
      {text.split('`').map((part, i) => (i % 2 ? <code key={i}>{part}</code> : <Fragment key={i}>{part}</Fragment>))}
    </>
  )
}

function Source({ label }: { label: string }) {
  const key = Object.keys(SOURCES).find((k) => label.startsWith(k))
  return key ? <a href={SOURCES[key]}>{label}</a> : <>{label}</>
}

type Score = { measure: string; result: ReactNode; against: ReactNode; file: string }

// Every number here is copied from the file it links to; nothing is computed on the page.
const SCORES: Score[] = [
  {
    measure: 'Skills with no rule errors, same 10 tasks',
    result: '10 of 10',
    against: 'Claude Opus 5.5 + skill-creator: 9 of 10',
    file: 'docs/research/phase9-similarity/README.md',
  },
  {
    measure: 'Meaning match with Claude Opus 5.5 + skill-creator',
    result: '88.0%',
    against: 'First version: 82.6%. Skills for unrelated tasks: 44.5%. Right counterpart 10 of 10.',
    file: 'docs/research/phase9-similarity/results-v4.json',
  },
  {
    measure: 'Pairs won, three blind judges',
    result: '1 of 10',
    against: 'Best version (v3): Claude + skill-creator won 9 of 10 with the Claude Opus 5.5 judge and with Kimi K3, an outside judge. GPT-6 Luna judge: Shorthand 7, ties 3. Shorthand scored highest on safety (10 of 10).',
    file: 'docs/research/phase9-similarity/README.md',
  },
  {
    measure: 'Workflow checks from our test cases',
    result: '29 of 29',
    against: 'Claude following our method: 29 of 29 too, in 122–203 s per job against 47–87 s',
    file: 'docs/research/phase2-runs/README.md',
  },
  {
    measure: 'Workflow features, against the best open-source workflow skill',
    result: '8 of 8',
    against: 'antigravity-workflows: 1 of 8, and 4 partly',
    file: 'docs/research/phase5-compare/README.md',
  },
  {
    measure: 'Knowledge search, RAGAS: context precision',
    result: '97%',
    against: '76% before the reranker',
    file: 'docs/research/phase5-rag/README.md',
  },
  {
    measure: 'Knowledge search, RAGAS: recall, relevancy, faithfulness',
    result: '92%  76%  94%',
    against: 'Same 12 questions, run 5',
    file: 'docs/research/phase5-rag/ragas-report-run5.md',
  },
  {
    measure: 'Safety check: attacks blocked, normal requests allowed',
    result: '11 of 11, 12 of 12',
    against: 'Run 1 wrongly blocked 2 defensive-security requests; fixed',
    file: 'docs/research/phase3-safety/README.md',
  },
  {
    measure: 'One real request, through the website',
    result: '35.4 s',
    against: 'From "Write" to a valid file; 10 of 10 rules passed',
    file: 'docs/research/phase8-e2e.md',
  },
]

export function Standards() {
  useTitle('Standards')
  return (
    <Board title="Standards">
      <article className="standards page">
        <header className="std-head">
          <h1 className="title">Standards</h1>
          <p className="std-lede">
            Every skill Shorthand writes is checked against {RULE_COUNT} rules before you get it. Some rules come from the
            open Agent Skills specification, some from our research, and some are our own. Below are the rules, where
            each comes from, and every score we've measured. Each score links to the file that produced it.
          </p>
        </header>

        <section aria-labelledby="scores">
          <h2 id="scores" className="heading">
            Scores
          </h2>
          <table className="index std-scores">
            <thead>
              <tr>
                <th scope="col">Measure</th>
                <th scope="col">Shorthand</th>
                <th scope="col">Compared with</th>
                <th scope="col">
                  <span className="sr-only">Source</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {SCORES.map((s) => (
                <tr key={s.measure}>
                  <td>{s.measure}</td>
                  <td className="std-result">{s.result}</td>
                  <td className="muted">{s.against}</td>
                  <td className="index-action">
                    <a href={REPO + s.file}>
                      Source<span className="sr-only"> for {s.measure}</span>
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section aria-labelledby="short">
          <h2 id="short" className="heading">
            Where Shorthand falls short
          </h2>
          <ul className="std-list">
            <li>
              A blind Claude judge still preferred skills written by Claude Opus 5.5 with Anthropic's skill-creator in
              9 of 10 pairs after two rounds of improvements. It credits them with richer reference tables, scripts
              that cope with real export formats, and more concrete guidance.
            </li>
            <li>
              One generated expenses script counts refunds as spending (it adds amounts by their absolute value). The
              rules check structure and safety, not the logic inside a script.
            </li>
            <li>
              An earlier recipe example halved "2 cups flour" to 119 ml instead of 237 ml. Fixed: examples are now
              checked number by number before saving.
            </li>
            <li>
              All results come from small samples: 10 to 23 cases each. They show a direction, not statistics.
            </li>
          </ul>
        </section>

        <section aria-labelledby="rules">
          <h2 id="rules" className="heading">
            The {RULE_COUNT} rules
          </h2>
          <p className="muted std-note">
            Sources: <a href={SOURCES.Spec}>Spec</a> is the open Agent Skills specification.{' '}
            <a href={SOURCES.Report}>Report</a> is our research report. <a href={SOURCES.Ours}>Ours</a> means decided
            for Shorthand and covered by tests.
          </p>
          {RULE_GROUPS.map((group) => (
            <table key={group.title} className="index std-rules">
              <caption>{group.title}</caption>
              <thead>
                <tr>
                  <th scope="col">Rule</th>
                  <th scope="col">Check</th>
                  <th scope="col">If broken</th>
                  <th scope="col">Source</th>
                </tr>
              </thead>
              <tbody>
                {group.rules.map((rule) => (
                  <tr key={rule.id}>
                    <td className="std-id">{rule.id}</td>
                    <td>
                      <Inline text={rule.check} />
                    </td>
                    <td className="muted">{rule.severity}</td>
                    <td className="muted">
                      <Source label={rule.source} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}
        </section>

        <section aria-labelledby="tools">
          <h2 id="tools" className="heading">
            Why the skills work in other AI tools
          </h2>
          <ul className="std-list">
            <li>
              A skill is a plain SKILL.md file in the open Agent Skills format: a short YAML header with a name and
              description, then instructions in Markdown. Any tool that supports the standard reads it as it is.
            </li>
            <li>
              The only Claude-specific rule (SK07: no "claude" or "anthropic" in names, no XML tags) is off by
              default.
            </li>
            <li>
              A workflow is a SKILL.md too. Its plan is a YAML block inside it that any agent can read, and every
              skill it needs comes in the same .zip. Nothing depends on Shorthand being there.
            </li>
            <li>
              Descriptions say when to use the skill, because that's how every tool decides when to load it.
            </li>
          </ul>
        </section>
      </article>
    </Board>
  )
}
