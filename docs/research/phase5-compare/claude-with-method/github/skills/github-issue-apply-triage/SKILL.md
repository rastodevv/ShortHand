---
name: github-issue-apply-triage
description: >-
  Applies triage actions on GitHub: adds labels and posts one comment per
  issue, skipping anything already done, with a dry-run preview mode. Use
  when approved triage actions must be written to a repository, including
  being called as the apply step of github-issue-triage.
---

# Apply Issue Triage

Takes a repository and a list of approved actions, adds the labels and posts the comments, and returns what happened per issue. This is the only part of the triage workflow that changes GitHub.

## Input

- `repo` (string, required): `owner/name`. If missing, stop.
- `actions` (array, required): `{number, add_labels, comment}` per issue, as approved by the user. An empty list returns empty results.
- `dry_run` (boolean, optional): default false. When true, make no write calls.

## Procedure

1. Confirm GitHub access (`gh auth status` or a connector) with permission to label and comment. If not, stop; never ask for a token in chat.
2. For each action, read the issue's current labels and comments (`gh issue view <n> --repo <repo> --json labels,comments,state`).
3. Work out what is still needed: labels in `add_labels` the issue lacks, and the comment only if no existing comment contains `<!-- issue-triage:v1 -->`. If nothing is needed, record `skipped`.
4. If `dry_run`, record `would_apply` with the labels and whether a comment would be posted, and move on.
5. Otherwise post the comment first (`gh issue comment <n> --repo <repo> --body-file <tmp>`), then add the labels (`gh issue edit <n> --repo <repo> --add-label "<a>,<b>"`). Record `applied` with the comment URL. Comment first, so that if labelling fails the marker still stops a rerun from commenting twice.
6. If a call fails, record `failed` with the error and continue with the next issue; do not retry automatically.

## Rules

- Only add labels and post the given comment. Never close, lock, reopen, assign, edit the issue body or remove labels.
- Post the comment text exactly as approved; do not reword it.
- If a label does not exist on the repo, record `failed` for that issue rather than creating the label.

## Output

Return exactly these fields:

- `results` (array): each `{number, status, labels_added, comment_url, error}`; `status` is `applied`, `skipped`, `would_apply` or `failed`; `comment_url` and `error` may be null.
- `applied_count` (number): how many results have status `applied`.

## Example

Input: `{repo: "acme/widgets", actions: [{number: 412, add_labels: ["bug", "triaged", "duplicate"], comment: "<!-- issue-triage:v1 -->\nThanks @lee! ..."}], dry_run: false}`
Output: `{results: [{number: 412, status: "applied", labels_added: ["bug", "triaged", "duplicate"], comment_url: "https://github.com/acme/widgets/issues/412#issuecomment-1", error: null}], applied_count: 1}`
