---
name: triage-comment-writer
description: >-
  Turns issue type and duplicate findings into the exact labels and comment
  text to apply to each GitHub issue, plus a readable preview. Use when
  triage results need to become concrete actions, including being called as
  the draft step of github-issue-triage.
---

# Triage Comment Writer

Takes issues, their classifications and duplicate findings, and returns one action per issue (labels to add and comment to post) plus a preview for approval. Changes nothing.

## Input

- `issues` (array, required): items with `number`, `title`, `author`, `labels`.
- `classifications` (array, required): `{number, type_label, confidence, reason}` per issue.
- `duplicates` (array, required): `{number, duplicate_of, confidence, related, evidence}` per issue.
- `triage_label` (string, optional): default `triaged`.

If an issue number is missing from `classifications` or `duplicates`, stop and name it; do not guess its findings.

## Procedure

1. For each issue, build `add_labels`: the `type_label`, the `triage_label`, and `duplicate` when `duplicate_of` is not null. Leave out labels the issue already has.
2. Write the comment, starting with the marker line `<!-- issue-triage:v1 -->`, then:
   - Thanks `@<author>` and states the type label with its reason in one sentence.
   - If `duplicate_of` is set: "This looks like a duplicate of #<n>: <evidence>. If it is different, please say how and a maintainer will remove the label."
   - If `related` is non-empty: "Possibly related: #a, #b."
   - If classification `confidence` is `low`: "A maintainer will confirm the type."
   - For `bug` with no steps or version in the body: ask for steps to reproduce and the version.
3. Keep each comment under 120 words, plain and friendly; no promises about fixes or dates.
4. Build `preview`: a Markdown list, one entry per issue with number, title, labels to add and the full comment.

## Rules

- Read only; posting is the apply step's job.
- The marker must be the first line of every comment, because the apply step and future runs use it to skip issues already commented on.

## Output

Return exactly these fields:

- `actions` (array): each `{number, add_labels, comment}`; `add_labels` is a list of label names, `comment` is the full Markdown text.
- `preview` (string): Markdown summary of all actions, for the approval prompt.

## Example

Input: issue `{number: 412, title: "Crash when saving empty file", author: "lee", labels: []}`, classification `{number: 412, type_label: "bug", confidence: "high", reason: "Reports an exception on save."}`, duplicate `{number: 412, duplicate_of: 388, confidence: "high", related: [], evidence: "same NullReferenceException in FileWriter.Save"}`, `triage_label: "triaged"`
Output: `{actions: [{number: 412, add_labels: ["bug", "triaged", "duplicate"], comment: "<!-- issue-triage:v1 -->\nThanks @lee! Labelled **bug**: reports an exception on save.\n\nThis looks like a duplicate of #388: same NullReferenceException in FileWriter.Save. If it is different, please say how and a maintainer will remove the label."}], preview: "- #412 Crash when saving empty file: +bug +triaged +duplicate\n  > Thanks @lee! ..."}`
