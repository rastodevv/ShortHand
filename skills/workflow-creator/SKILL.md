---
name: workflow-creator
description: >-
  Creates workflow skills: a SKILL.md that makes an AI agent run several
  other skills in a fixed order, with the steps written as a skillflow YAML
  plan. Use when the user wants to chain, combine or sequence skills, turn a
  multi-step process into a reusable workflow, or says things like "make a
  workflow that does X then Y", "run these skills in order" or "automate
  this pipeline with skills". Not for a single-purpose skill (use
  skill-creator) and not for CI/CD files such as GitHub Actions.
metadata:
  version: "0.1"
  workflow-profile: skillflow/v1
---

# Workflow Creator

Creates a workflow skill: a normal SKILL.md whose job is to run other skills in order, pass results between them, and stop safely when something fails.

A workflow is still a skill. Its frontmatter follows the Agent Skills standard (`name`, `description`). Its body has two parts: controller prose that tells the agent how to execute, and one `yaml` block holding the plan in the skillflow/v1 format. Read [references/skillflow-v1.md](references/skillflow-v1.md) before writing the YAML block.

Agents read the YAML as instructions; nothing executes it automatically. That is why the controller prose matters as much as the plan.

A complete answer is the whole package: the workflow plus every skill it uses that the user doesn't already have. A workflow that points at skills nobody has written is not finished.

## Where this runs

You may be running inside an app that does some of the work for you. If the environment gives you a list of the user's available skills, a validator, or a packaging step, use them instead of reading files or checking by hand: they are the source of truth there. Otherwise, read the skill files yourself and validate with the checklist in step 4.

## Process

Find where the user is and start there:

1. Capture intent
2. Map steps to skills
3. Write the workflow
4. Validate
5. Test with a dry run
6. Revise and package

If the user already has a draft, start at step 4. If they only want a quick draft, skip step 5 and say it was not tested.

This skill makes workflows only. If the job turns out to be a single step with nothing to chain, don't wrap it in a one-step plan: tell the user it is a single skill and hand it to skill-creator, or to the app's own skill generator if you are running inside one.

## 1. Capture intent

The current conversation may already describe the process (the user did it by hand, or listed steps). Extract what you can first, then ask only for what is missing. Ask at most five questions:

1. What final result should the workflow produce? Ask for one realistic input and what a good output looks like.
2. What requests should start this workflow, and which similar requests should not?
3. What are the steps, in order, and what does each step hand to the next?
4. Which steps change things outside the conversation (send, publish, write files, call APIs)? Those need approval.
5. How will we know each step succeeded, and what should happen when one fails?

Adjust the wording to the user. Explain terms like "input schema" only if they seem unfamiliar.

## 2. Map steps to skills

For each step, find the skill that will do it:

- **Existing skill:** use its exact name and read its SKILL.md to learn what input it needs and what it returns. Check that it really does the job: a skill with the right name can cover something else.
- **Missing skill:** write it yourself as a sub-skill at `skills/<name>/SKILL.md` inside the workflow package. Read [references/subskill.md](references/subskill.md) first; it has the template and the rules. Never reference a skill that does not exist.
- **Too small for a skill** (one sentence of instruction): fold it into the neighbouring step's `goal` instead of inventing a skill.

Decide each step's output fields now, and use the same names in the plan's `$ref`s and in the sub-skill's Output section. Names that drift between the two are the most common way a generated workflow breaks.

Keep workflows short. Three to six steps covers most cases. If you need more, split into two workflows, where the second takes the first's output as input.

## 3. Write the workflow

Use this exact structure:

````markdown
---
name: <kebab-case, matches folder>
description: >-
  <What the workflow produces>. Use when <user requests and contexts>.
  Not for <closest confusable request>.
metadata:
  workflow-profile: skillflow/v1
---

# <Title>

<One sentence: what the workflow does and its final output.>

## Steps in plain words

1. **<step-id>** (`<skill>`): <what it does>. Give it <the inputs, in words: "the topic", "the draft from step 2">. <Runs only if ...>. Done when <done_when>.
2. ...

## How to run

Follow the steps above; the YAML plan below says the same thing in a form the rules can check.
A `$ref` such as `steps/draft/output#/draft` means: take the `draft` field from the draft step's result.
1. Check that every required input is present; ask for missing ones.
2. Check that every skill in the plan is available; stop and say which is missing.
3. Run steps in the listed order. Before each step, say which step and skill you are starting. Load that skill's SKILL.md and pass only the inputs in `with`.
4. After each step, check its `done_when`. Do not start a step until all of its `needs` succeeded.
5. Skip a step whose `when` condition is false; it produces no output.
6. Before any step with `approval: true`, show the exact action and data, and wait for the user's yes.
7. On failure, follow the step's `on_error`. Never invent a result to keep going.
8. Finish with the `outputs`, plus a short log: each step, its status, and its evidence.

## Plan

```yaml
<skillflow/v1 plan>
```

## Skills used

- `<skill>`: <what it does here>
````

Writing rules:
- **Steps in plain words come first.** An agent with no workflow runner must be able to follow them alone. They must say exactly what the YAML plan says: same steps, same order, same inputs, conditions and done checks.

- The description carries every trigger. The body is loaded only after the workflow is chosen.
- Every step gets a `done_when` the agent can actually check ("report has a Sources section with at least 3 links"), not "step is done".
- Steps pass data only through `with` and `$ref`. Do not rely on "the agent will remember".
- Any step with `effect: external` must have `approval: true` and no automatic retry.
- Make external steps safe to run twice. Workflows get rerun after a failure or on the next schedule, so the step should skip work that was already done (for example, a marker in the comment it posts, or a check for an existing post with the same title). Offer a preview or dry-run mode that shows exactly what would happen without doing it.
- When a workflow repeats on a schedule, consider saving each run's result so the next run can compare or pick up where it stopped.
- Explain the reason for unusual rules in one line, instead of writing MUST in capitals.
- Keep the whole file under 500 lines. Put long explanations in `references/`.

## 4. Validate

Check the draft against this list and fix every failure before showing it:

- [ ] Frontmatter has `name` (lowercase, digits, hyphens, ≤64 chars, matches folder) and `description` (≤1024 chars, includes "Use when").
- [ ] Exactly one `yaml` block, and it parses.
- [ ] `schema_version` is `skillflow/v1`; no unknown keys.
- [ ] Step ids are unique; every `skill` exists or is bundled.
- [ ] Every `needs` id and `$ref` points to an input or an earlier step.
- [ ] No step reads the output of a step that may be skipped.
- [ ] `effect: external` steps have `approval: true` and `on_error` other than `retry`.
- [ ] `retry` is used only with `max_attempts` of 3 or less.
- [ ] Every step has a checkable `done_when`.
- [ ] Every entry in `outputs` points to a step that always runs.
- [ ] Every bundled sub-skill has valid frontmatter and an Output section.
- [ ] Every `steps/<id>/output#/<field>` in the plan names a field listed in that step's skill Output section, and every key in a step's `with` is listed in that skill's Input section.
- [ ] Every `external` step skips already-done work on a rerun and has a preview mode.

The rules come from the Agent Skills specification and from the research report's validation table (rules SK01–SK04, WF01–WF05, WF08, WF09, WF11).

## 5. Test with a dry run

Write two or three realistic test prompts: one normal case, one with a missing input, and one where a step fails. Save them to `evals/evals.json` using skill-creator's format:

```json
{
  "skill_name": "<workflow-name>",
  "evals": [
    {"id": 1, "prompt": "<realistic request>", "expected_output": "<what should happen>", "files": []}
  ]
}
```

For each prompt, walk through the plan without performing real side effects, and write the trace: which step ran, the data it received, whether `done_when` passed, and where approval was requested. Check that:

- steps ran in order and none were skipped by mistake
- each `$ref` resolved to the right data
- the missing-input case stopped and asked
- the failure case followed `on_error` and did not invent output
- approval came before every external step

Show the traces to the user and ask what looks wrong.

## 6. Revise and package

Fix what the traces and the user's feedback showed, then validate again. Generalise from feedback: fix the rule that caused the problem, not just the one test prompt.

Final package:

```
<workflow-name>/
  SKILL.md
  evals/evals.json
  skills/          # every sub-skill the user didn't already have
    <sub-skill>/SKILL.md
```

## Example

User: "Every Monday I take my raw meeting notes, clean them up, write a weekly report, and email it to my manager."

Resulting plan (controller prose omitted):

```yaml
schema_version: skillflow/v1
id: weekly-report-email
inputs:
  notes: {type: string, required: true, description: Raw notes from the week}
  manager_email: {type: string, required: true, description: Recipient address}
steps:
  - id: clean
    skill: notes-cleaner
    goal: Remove noise and group the notes by project.
    with:
      notes: {$ref: "inputs#/notes"}
    effect: read
    done_when: Every project has at least one bullet and no raw timestamps remain.
    on_error: pause
  - id: draft
    skill: weekly-report
    goal: Turn the cleaned notes into a one-page report.
    needs: [clean]
    with:
      notes: {$ref: "steps/clean/output#/notes"}
    effect: read
    done_when: Report has Summary, Progress, Blockers and Next week sections.
    on_error: stop
  - id: send
    skill: send-email
    goal: Email the report to the manager.
    needs: [draft]
    with:
      to: {$ref: "inputs#/manager_email"}
      body: {$ref: "steps/draft/output#/report"}
    effect: external
    approval: true
    done_when: The email tool returned a message id.
    on_error: stop
outputs:
  report: {$ref: "steps/draft/output#/report"}
```

Note why `send` has `approval: true` and `on_error: stop`: sending email cannot be undone, and a blind retry could send it twice.
