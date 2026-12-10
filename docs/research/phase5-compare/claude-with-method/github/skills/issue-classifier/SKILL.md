---
name: issue-classifier
description: >-
  Classifies GitHub issues by type, choosing one label per issue from a
  given label set. Use when issues need a type label (bug, enhancement,
  question, documentation), including being called as the classify step of
  github-issue-triage.
---

# Issue Classifier

Takes a list of issues and a label set, and returns one type label per issue with a short reason. Changes nothing.

## Input

- `issues` (array, required): items with at least `number`, `title`, `body`. An empty list returns an empty result.
- `label_set` (array, optional): allowed type labels, default `[bug, enhancement, question, documentation]`.

## Procedure

1. For each issue, read the title and full body.
2. Pick the single best label from `label_set`:
   - `bug`: something that worked or should work is broken (error, crash, wrong result, regression).
   - `enhancement`: asks for new behaviour or a change to working behaviour.
   - `question`: asks how to do something, with no claim that anything is broken.
   - `documentation`: the problem is in docs, README, examples or comments.
   For a custom label set, use each label's plain meaning.
3. Set `confidence` to `high` when the text clearly fits one label, `low` when it fits two or is too short to tell.
4. Write a one-sentence `reason` quoting or pointing at the words that decided it.

## Rules

- Exactly one label per issue, always from `label_set`; never invent a label, because applying a label that does not exist on the repo fails or creates noise.
- Read only. Do not call GitHub write APIs.

## Output

Return exactly these fields:

- `classifications` (array): each `{number, type_label, confidence, reason}`; `confidence` is `high` or `low`.

## Example

Input: `{issues: [{number: 412, title: "Crash when saving empty file", body: "App throws NullReferenceException when I save a new empty file."}], label_set: [bug, enhancement, question, documentation]}`
Output: `{classifications: [{number: 412, type_label: "bug", confidence: "high", reason: "Reports an exception thrown when saving an empty file."}]}`
