---
name: github-issue-fetch
description: >-
  Lists open GitHub issues on a repository that have not been triaged yet,
  read-only. Use when an agent needs the untriaged issues of a repo,
  including being called as the fetch step of github-issue-triage.
---

# GitHub Issue Fetch

Takes a repository and returns its open issues that do not carry the triage label. Changes nothing.

## Input

- `repo` (string, required): `owner/name`. If missing or not in that form, stop and say so.
- `max_issues` (number, optional): most issues to return, default 20.
- `triage_label` (string, optional): label meaning "already triaged", default `triaged`.

## Procedure

1. Confirm GitHub access: `gh auth status` succeeds, or a GitHub connector is available. If neither, stop with "no GitHub access".
2. List open issues without the triage label, oldest first, excluding pull requests:
   `gh issue list --repo <repo> --state open --search "-label:<triage_label> sort:created-asc" --limit <max_issues> --json number,title,body,author,createdAt,labels,url`
3. Return them in the Output shape. Keep issues that already have a `<!-- issue-triage:v1 -->` comment but lack the label: a previous run commented and then failed to label, and the apply step will add only the missing labels without commenting again.

## Rules

- Read only. Never label, comment or edit here; that belongs to the external apply step.
- Keep the body as written; do not summarise it, the classifier needs the full text.

## Output

Return exactly these fields:

- `issues` (array): each `{number, title, body, author, created_at, labels, url}`; `labels` is a list of label names.
- `count` (number): length of `issues`.

## Example

Input: `{repo: "acme/widgets", max_issues: 20, triage_label: "triaged"}`
Output: `{issues: [{number: 412, title: "Crash when saving empty file", body: "Steps: ...", author: "lee", created_at: "2026-12-08T10:02:00Z", labels: [], url: "https://github.com/acme/widgets/issues/412"}], count: 1}`
