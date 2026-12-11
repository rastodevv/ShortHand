# Validation rules

Every skill and workflow Shorthand delivers passes these checks. They are plain Python (`api/validate/`), with no AI involved.
- An **error** blocks delivery: the agent gets the message and may fix it, up to 2 rounds.
- A **warning** is shown but doesn't block.

Sources:
- **Spec:** the open Agent Skills specification (https://agentskills.io/specification).
- **Report:** our deep-research report, `docs/research/Research_Report.md`, §9.
- **Ours:** decided for Shorthand and backed by our tests: `skills/workflow-creator/references/skillflow-v1.md` and `docs/SPEC.md`.

## Every SKILL.md (`frontmatter.py`)

| Id | Rule | Severity | Source |
|---|---|---|---|
| SK01 | Starts with a YAML header between two `---` lines, written as `key: value` fields | error | Spec |
| SK02 | `name` and `description` exist and are text | error | Spec |
| SK03 | `name`: 1–64 lowercase letters, digits and single hyphens, and matches its folder | error | Spec |
| SK04 | `description` is at most 1,024 characters | error | Spec |
| SK05 | `compatibility` is 1–500 characters; `metadata` maps text to text; unknown fields only warn | error / warning | Spec |
| SK06 | `license` and `allowed-tools` are text | error | Spec |
| SK07 | Claude only (optional): no "anthropic" or "claude" in names, no XML tags | error, when switched on | Anthropic guide |
| SK08 | Body under 500 lines | warning | Spec |
| SK09 | Safe YAML only: no duplicate keys, no aliases (`*name`), no code tags | error | Report |
| SK10 | The description says when to use the skill ("Use when …", "Use this whenever …"); a hint explains when a ` #` cut it short | error for created skills, warning for pasted ones | Ours |
| SK11 | File under 100 KB | error | Ours |
| SK12 | Bundled files (`scripts/`, `references/`) are mentioned in their skill's SKILL.md, belong to a skill in the package, and number 10 at most | error | Ours |
| SK13 | Bundled Python scripts parse; packages outside the standard library, or no `--self-test`, only warn | error / warning | Ours |

## Workflow plans (`skillflow.py`, `contracts.py`)

| Id | Rule | Severity | Source |
|---|---|---|---|
| WF1 | Exactly one `yaml` plan; it parses; `schema_version: skillflow/v1`; no unknown keys; valid inputs, bindings, `needs` lists and `when` conditions | error | Ours (Report §6) |
| WF2 | Step ids are valid and unique | error | Report |
| WF3 | Every `needs` and `$ref` points to an input or an earlier step (so there are no cycles) | error | Report |
| WF4 | External steps have `approval: true` and never retry | error | Report |
| WF5 | `max_attempts` is 1–3, only with `on_error: retry` | error | Report |
| WF6 | Nothing reads a step that may be skipped, unless the reader has the same condition | error | Report |
| WF7 | Every step has a `goal` and a `done_when` that can be checked | error | Ours |
| WF8 | Every field passed to a skill is listed in its `## Input`; every field read from it is listed in its `## Output`; a missing section only warns | error / warning | Ours |
| WF9 | External skills skip work already done on a rerun and offer a preview (keyword check) | warning | Ours |

## The approved plan (`expectations.py`, `agent/session.py`)

| Id | Rule | Severity | Source |
|---|---|---|---|
| EX1 | Planned steps appear in the planned order (extra steps only warn); a single skill uses the planned name | error / warning | Ours |
| EX2 | The final output promised in the plan exists | error | Ours |
| EX3 | Steps the plan marked as external are external and ask for approval | error | Ours |
| EX4 | The agent never writes a skill with the name of one the user pasted | error | Ours |
