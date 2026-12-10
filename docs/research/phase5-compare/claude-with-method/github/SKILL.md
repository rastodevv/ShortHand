---
name: github-issue-triage
description: >-
  Triages new GitHub issues on one repository: reads issues that have not
  been triaged yet, labels each by type (bug, enhancement, question,
  documentation), checks for duplicates among existing issues, and posts one
  triage comment per issue after approval. Use when the user asks to triage,
  sort, label or review new or incoming GitHub issues, check new issues for
  duplicates, or run issue triage on a schedule. Not for creating new issues,
  reviewing pull requests, closing or deleting issues, or writing GitHub
  Actions workflow files.
metadata:
  workflow-profile: skillflow/v1
---

# GitHub Issue Triage

Reads untriaged issues on a repository, classifies them, checks each for duplicates, and (after the user approves) applies labels and posts one triage comment per issue, returning the planned actions and what was actually done.

## How to run

Treat the YAML plan below as the execution plan, not an example.
1. Check that every required input is present; ask for missing ones. `repo` must look like `owner/name`.
2. Check that every skill in the plan is available; stop and say which is missing. All five are bundled under `skills/`.
3. Run steps in the listed order. Before each step, say which step and skill you are starting. Load that skill's SKILL.md and pass only the inputs in `with`.
4. After each step, check its `done_when`. Do not start a step until all of its `needs` succeeded.
5. Skip a step whose `when` condition is false; it produces no output.
6. Before any step with `approval: true`, show the exact action and data, and wait for the user's yes. For `apply`, show the `preview` from `draft`: every issue, the labels to add, and the full comment text. If the user removes or edits items, pass only the edited `actions`.
7. On failure, follow the step's `on_error`. Never invent a result to keep going.
8. Finish with the `outputs`, plus a short log: each step, its status, and its evidence.

Extra rules for this workflow:

- If `fetch` returns zero issues, the later read steps return empty lists and `apply` has nothing to do: say "no new issues" and skip the approval question rather than asking the user to approve nothing.
- With `dry_run: true`, `apply` makes no GitHub calls and reports what it would do; approval is still asked so the preview is shown in the same place as a real run.
- Every comment carries the marker `<!-- issue-triage:v1 -->` and every triaged issue gets the `triage_label`. That is how a rerun (after a failure or on the next schedule) skips issues already handled.
- The workflow never closes, locks, assigns or edits issues. Marking something a duplicate only adds a label and a comment, because a wrong automatic close is hard for a reporter to notice and undo.
- Use the GitHub access the environment already has (`gh` CLI logged in, or a GitHub connector). Never ask for a token in chat; if there is no access, stop at `fetch`.

## Plan

```yaml
schema_version: skillflow/v1
id: github-issue-triage
inputs:
  repo: {type: string, required: true, description: "Repository as owner/name"}
  max_issues: {type: number, required: false, default: 20, description: Most issues to triage in one run}
  label_set:
    type: array
    required: false
    default: [bug, enhancement, question, documentation]
    description: Type labels the classifier may choose from; each must already exist on the repo
  triage_label: {type: string, required: false, default: triaged, description: Label that marks an issue as already triaged}
  dry_run: {type: boolean, required: false, default: false, description: Preview only; make no changes on GitHub}
steps:
  - id: fetch
    skill: github-issue-fetch
    goal: List open issues that do not yet have the triage label.
    with:
      repo: {$ref: "inputs#/repo"}
      max_issues: {$ref: "inputs#/max_issues"}
      triage_label: {$ref: "inputs#/triage_label"}
    effect: read
    done_when: "`issues` is a list (possibly empty) whose length equals `count`, and every item has number, title, body and url."
    on_error: retry
    max_attempts: 2
  - id: classify
    skill: issue-classifier
    goal: Pick one type label from the label set for each fetched issue.
    needs: [fetch]
    with:
      issues: {$ref: "steps/fetch/output#/issues"}
      label_set: {$ref: "inputs#/label_set"}
    effect: read
    done_when: "`classifications` has exactly one entry per fetched issue number, and every `type_label` is in the label set."
    on_error: pause
  - id: dedupe
    skill: duplicate-finder
    goal: Search existing issues in the repo for likely duplicates of each fetched issue.
    needs: [fetch]
    with:
      repo: {$ref: "inputs#/repo"}
      issues: {$ref: "steps/fetch/output#/issues"}
    effect: read
    done_when: "`duplicates` has exactly one entry per fetched issue number, and every non-null `duplicate_of` is an existing issue number other than the issue itself, with evidence."
    on_error: pause
  - id: draft
    skill: triage-comment-writer
    goal: Combine type and duplicate findings into the exact labels and comment for each issue.
    needs: [classify, dedupe]
    with:
      issues: {$ref: "steps/fetch/output#/issues"}
      classifications: {$ref: "steps/classify/output#/classifications"}
      duplicates: {$ref: "steps/dedupe/output#/duplicates"}
      triage_label: {$ref: "inputs#/triage_label"}
    effect: read
    done_when: "`actions` has one entry per fetched issue, each `add_labels` includes the triage label, and each `comment` starts with the marker `<!-- issue-triage:v1 -->`."
    on_error: stop
  - id: apply
    skill: github-issue-apply-triage
    goal: Add the labels and post the comments on GitHub, skipping anything already done.
    needs: [draft]
    with:
      repo: {$ref: "inputs#/repo"}
      actions: {$ref: "steps/draft/output#/actions"}
      dry_run: {$ref: "inputs#/dry_run"}
    effect: external
    approval: true
    done_when: "`results` has one entry per action with status applied, skipped, would_apply or failed, and every applied entry has a comment_url."
    on_error: stop
outputs:
  actions: {$ref: "steps/draft/output#/actions"}
  results: {$ref: "steps/apply/output#/results"}
  applied_count: {$ref: "steps/apply/output#/applied_count"}
```

## Skills used

- `github-issue-fetch`: lists open issues on the repo that are not yet triaged (bundled).
- `issue-classifier`: picks one type label per issue from the label set (bundled).
- `duplicate-finder`: searches the repo's existing issues for likely duplicates (bundled).
- `triage-comment-writer`: turns the findings into exact labels and comment text per issue, plus a preview (bundled).
- `github-issue-apply-triage`: adds labels and posts comments, idempotent, with dry-run (bundled; the only step that changes GitHub).
