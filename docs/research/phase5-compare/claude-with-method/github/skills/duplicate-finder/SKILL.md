---
name: duplicate-finder
description: >-
  Finds likely duplicates of GitHub issues by searching the same repository's
  open and closed issues, read-only. Use when checking whether new issues were
  already reported, including being called as the dedupe step of
  github-issue-triage.
---

# Duplicate Finder

Takes a repository and a list of issues, and returns for each issue the most likely earlier duplicate (or none) with evidence. Changes nothing.

## Input

- `repo` (string, required): `owner/name`. If missing, stop and say so.
- `issues` (array, required): items with at least `number`, `title`, `body`. An empty list returns an empty result.

## Procedure

1. For each issue, pick 3 to 5 distinctive search terms from the title and body (error messages, function names, feature names; not words like "bug" or "please").
2. Search the repo's issues, open and closed: `gh search issues --repo <repo> "<terms>" --limit 10 --json number,title,state,url,createdAt`. Run a second search with different terms if the first returns nothing.
3. Drop the issue itself, pull requests, and any candidate created after the issue (the newer one is the duplicate, not the older).
4. Open the top candidates (`gh issue view <n> --repo <repo> --json title,body,state`) and compare: same symptom and same area = duplicate; same area, different symptom = related.
5. Set `duplicate_of` to the best match only when `confidence` is `high`; list weaker matches in `related`.

## Rules

- Read only. Never label, comment on or close anything; the workflow decides what to do with the findings.
- `evidence` must name the concrete overlap (same error text, same steps), so a maintainer can check it in seconds.
- Prefer no match over a guessed one: a false duplicate label annoys reporters more than a missed one.

## Output

Return exactly these fields:

- `duplicates` (array): each `{number, duplicate_of, confidence, related, evidence}`; `duplicate_of` is an issue number or null, `confidence` is `high`, `low` or `none`, `related` is a list of issue numbers, `evidence` is one sentence (empty when nothing found).

## Example

Input: `{repo: "acme/widgets", issues: [{number: 412, title: "Crash when saving empty file", body: "NullReferenceException in FileWriter.Save"}]}`
Output: `{duplicates: [{number: 412, duplicate_of: 388, confidence: "high", related: [], evidence: "#388 reports the same NullReferenceException in FileWriter.Save on empty files."}]}`
