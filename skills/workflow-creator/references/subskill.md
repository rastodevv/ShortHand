# Writing a sub-skill

Read this when a workflow step needs a skill the user doesn't have. A sub-skill is a normal skill that lives inside the workflow package at `skills/<name>/SKILL.md`, so the workflow works without installing anything else.

## Template

````markdown
---
name: <kebab-case, matches its folder>
description: >-
  <What it does, in one sentence>. Use when <the situations it is for,
  including being called as the <step-id> step of <workflow-name>>.
---

# <Title>

<One sentence: what it takes in and what it returns.>

## Input

- `<field>` (<type>, required|optional): <meaning>. <What to do if missing or invalid.>

## Procedure

1. <Imperative step, naming the exact tool, command or file when there is one.>
2. <Imperative step.>

## Rules

- <A limit or forbidden action, with the reason.>

## Output

Return exactly these fields:

- `<field>` (<type>): <meaning>

## Example

Input: <small realistic input>
Output: <the matching output, using the exact field names above>
````

## Rules for sub-skills

- **The Output section is the contract.** Every field the workflow's plan reads from this step (`steps/<id>/output#/<field>`) must be listed in Output, with the same name. The Input fields must match the keys in that step's `with`. The workflow breaks silently if the names drift, which is why the validator checks it.
- **One job per sub-skill.** If the procedure needs more than about eight steps, the workflow probably needs another step.
- **Only external sub-skills touch the outside world.** A sub-skill used by a `read` or `write` step must not send, post, publish or call write APIs. Put those in their own sub-skill, used by an `external` step.
- **External sub-skills are safe to run twice.** Before acting, check whether the action was already done (a marker in the posted text, an existing item with the same id or title) and skip it if so. Support a preview mode that shows exactly what would happen without doing it. Never ask for passwords or tokens in chat; use the connection or credentials the environment already has, and stop if there are none.
- **Concrete steps.** Name the command, tool, file or API for each step ("list issues with `gh issue list --label ...`"), and say what to do when an input is missing or empty. An agent can follow concrete steps; abstract ones ("obtain the data") leave it guessing.
- **Put deterministic work in a script.** Parsing files, maths and charts are more reliable as a small Python script (standard library only) that the procedure runs, than as instructions followed by hand. Save it as `skills/<name>/scripts/<file>.py`, and long lookup tables as `skills/<name>/references/<file>.md`. Mention each one in the sub-skill's procedure ("run `scripts/top_products.py <csv>`"), or no agent will use it.
- **Defaults, not demands.** Pick safe defaults instead of making the user supply inputs up front: "new issues" can mean open issues without a `triaged` label; missing labels can be created. Say which default was used. Ask only when no safe default exists.
- **Messy input, handled.** Skip and report a bad record instead of rejecting everything; accept common variants of formats.
- **Scripts that test themselves.** Every script gets a `--self-test` with a tiny sample including awkward cases (a refund, a blank row), run once before first use. Keep the meaning of signs.
- **Check the example.** Work out every number in the example again from its input before you save. A wrong example teaches the wrong behaviour.
- **Keep it short.** Most sub-skills fit in 20 to 60 lines.
