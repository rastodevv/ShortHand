# How good skills are written (learned from real skills + the research report)

Sources read directly: anthropics `skill-creator`, `frontend-design`, `webapp-testing`; vercel-labs `find-skills`; obra `subagent-driven-development`; plus `Research_Report.md`.

## 1. The format: a folder, a SKILL.md, YAML only in the header
```
my-skill/
  SKILL.md          # required
  references/       # optional: extra docs, read only when needed
  scripts/          # optional: run, don't read
  assets/           # optional: templates for outputs
```
YAML is just the syntax of the header (frontmatter) between two `---` lines. Everything below it is plain Markdown instructions. YAML is also used for the *steps list* inside a workflow skill (our `skillflow` idea), but that is our own design, not a standard.

Header fields: `name` (required, lowercase-hyphens, ≤64, matches folder), `description` (required, ≤1024), optional `license`, `compatibility`, `metadata`, `allowed-tools`.

## 2. The description is the trigger
The agent reads only name + description to decide whether to load the skill. So it must say WHAT it does and WHEN to use it, in the words users really say.
- find-skills: lists the exact phrases: "how do I do X", "find a skill for X".
- skill-creator: "Use when users want to create a skill from scratch, edit, or optimize...".
- Weak: "Helps with stuff". Strong: capability + "Use when..." + one boundary ("Not for...").

## 3. Body patterns seen in the real skills
| Pattern | Seen in | Idea |
|---|---|---|
| Discovery funnel | find-skills | When to use → steps 1-4 → verify quality → present → no-results fallback |
| Plan, self-review, build, critique | frontend-design | Make a short plan first, check it against the brief, then build, then critique |
| Decision tree + black-box scripts | webapp-testing | ASCII tree picks the path; run `--help`, don't read big scripts |
| Eval loop | skill-creator | Draft → test prompts → compare with/without skill → grade → revise |
| Controller with state | subagent-driven-development | Fresh worker per task, review gates, progress ledger file, stop conditions |

Common traits: short direct verbs, concrete examples, explicit stop/failure rules, a reason given for important rules, details moved to `references/` and linked with the condition for reading them.

## 4. Body template our generator should follow
Purpose → Inputs (and what to do if missing) → Procedure (numbered) → Rules → Output format (exact) → Example (real input + output) → Verification → Resources.
Keep it under 500 lines / ~5,000 tokens.

## 5. Workflow skills
Real published workflows are mostly prose + diagrams, not YAML. For ours: a SKILL.md whose prose says "treat the YAML as the plan, run steps in order, validate each output", followed by one YAML block listing steps (`id`, `skill`, `with`, `needs`, `on_error`, `approval`). Declare each step's inputs/outputs, keep progress in a file, and put approval before any step that changes the outside world.

## 6. Don'ts
Vague descriptions; triggers hidden only in the body; giant manuals; unreferenced files; examples that break their own output format; claiming success without a check; copying text from a skill with a restrictive license (the Anthropic `pdf` skill).
