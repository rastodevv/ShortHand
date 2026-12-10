# Phase 5: Shorthand compared with Claude and with an open-source workflow (2026-12-10)

## 1. How close are Shorthand's skills to Claude's?

The same 4 tasks (Shopify → Slack, blog + SEO audit, GitHub triage, and a single weekly-report skill) were each made three ways:

| Version | Made by | Saved in |
|---|---|---|
| **Shorthand** | The app: GPT-6 Luna, with our agent, rules and validator (Phase 2) | `docs/research/phase2-runs/` |
| **Claude, no method** | Claude with no skill: the round-1 baseline; Claude wrote the single skill in Phase 5 | `claude-default/` |
| **Claude + our method** | Claude following our `workflow-creator` skill (round 2) | `claude-with-method/` |

Run it with `python -m api.eval.compare` (embeddings only, about $0.0001). Raw numbers are in `results.json`.

### Meaning: RAGAS Semantic Similarity (embedding cosine of the main SKILL.md)

| Task | vs Claude, no method | vs Claude + our method |
|---|---|---|
| Shopify → Slack | 82% | 92% |
| Blog + SEO audit | 84% | 93% |
| GitHub triage | 85% | 95% |
| Single skill | 89% | n/a |
| **Average (workflows)** | **84%** | **93%** |

Any two documents about the same task score fairly high on this metric, so read the scores relatively. **Shorthand's output is much closer to what Claude writes with our method (93%) than to Claude's default (84%).** The app reproduces the Claude-quality method on a model that costs a fraction as much.

### Structure: same sections and header fields

| | vs Claude, no method | vs Claude + our method |
|---|---|---|
| Same section headings (workflows) | 0% | 100% |
| Same header fields (workflows) | 67% | 100% |

Claude's default workflows are free-form prose with different headings. With our method, the structure is identical.

### Shorthand's rules (`docs/RULES.md`)

| Version | Packages with 0 errors | Why some failed |
|---|---|---|
| **Shorthand** | **4/4** | (none) |
| Claude, no method | 1/4 | The 3 workflows have no machine-readable plan (WF1). The Shopify skill's ` #sales` turned the rest of its description into a YAML comment. |
| Claude + our method | 2/3 | Blog: a comma inside `{...}` split a description into a bogus key, plus the 3 installed skills it uses weren't pasted. That second part is expected in this test. |

**The comparison also improved our validator.** It found two issues, both now fixed with tests:
1. **SK10 was too literal.** It rejected Claude's "Use this whenever the user pastes…", a natural way to say when to use a skill. It now accepts variants like "use this whenever" or "use it when".
2. **The YAML comment trap gave a vague message.** When a ` #` cuts a description short, the message now explains it and says how to fix it (quotes, or `>-`).

## 2. Benchmark: Shorthand's workflow vs. an open-source workflow skill

**Compared with:** `antigravity-workflows` (MIT) from `sickn33/agentic-awesome-skills` (about 51k GitHub stars), the most complete workflow skill we found while researching. **Ours:** the GitHub-triage workflow Shorthand generated in Phase 2. Graded by reading both, using the same features our tests check.

| Feature | Shorthand | antigravity-workflows |
|---|---|---|
| Steps in a fixed order | Yes: YAML plan in the SKILL.md | Yes: JSON steps in a separate data file |
| Data passed between steps | Yes: `$ref` to named fields | No: steps only list "recommended skills" |
| A checkable "done" per step | Yes: a `done_when` on every step | Partly: "verify completion criteria" in general; exit criteria in the prose cards |
| Approval before outside actions | Yes: `approval: true`, enforced by the validator | Partly: authorisation is required for installing skills only |
| Failure handling | Yes: per step (`stop`, `pause`, `retry`) | Partly: one general "fix and rerun the check" rule |
| Safe to rerun (no double posts) | Yes: markers + preview mode | Not covered |
| Creates the skills it needs | Yes: bundled in the package | No: "depends on the local availability of referenced skills" |
| Checked by machine | Yes: 24 rules, including a field-contract check | No (our validator: no plan in the SKILL.md, WF1) |
| **Score on the 8 features** | **8/8** | **1/8, plus 4 partly** |

**Where antigravity-workflows is stronger:**
- Five ready-made playbooks (SaaS MVP, security audit, AI agent, browser QA, domain design) that need no generation step.
- Routing that picks a playbook from the user's goal.
- Human-readable fallback cards when its data files are missing.

Shorthand makes one workflow to order instead. The two could work together: a Shorthand workflow could be turned into a playbook entry.

## Limits

- 4 tasks and 1 open-source comparison. These results show the direction, not statistics.
- The "Claude, no method" single skill was written by Claude in this session, specifically for this comparison.
- The benchmark grading was done by reading, with the evidence above. It wasn't scored by a model.
