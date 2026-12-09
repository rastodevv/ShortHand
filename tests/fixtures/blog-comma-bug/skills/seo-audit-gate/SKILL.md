---
name: seo-audit-gate
description: >-
  Reads an SEO audit report and returns a pass or fail decision with the
  score and the audit notes. Use when a workflow must decide whether content
  is good enough to publish based on an seo-audit report, including being
  called as the gate step of blog-seo-publish.
---

# SEO Audit Gate

Takes an seo-audit report and a minimum score, and returns whether the content passed, the score, and the notes the user needs to fix it.

## Input

- `audit_report` (string, required): the full report from the seo-audit skill. If it has no "Overall Score", stop and say the audit is incomplete; do not guess a score.
- `min_score` (number, optional): lowest passing score. Default 75.

## Procedure

1. Find the Overall Score (0 to 100) and the Health Status in the report.
2. List every finding with Severity Critical or High.
3. Set `passed` to true only if the score is at least `min_score` and there are no Critical or High findings. The audit's own rules say a high score with unresolved Critical issues is invalid, so severity overrides the score.
4. Write `audit_notes`: first line "PASS" or "FAIL" with the score and the reason; then every finding as "Severity - Issue - Recommendation", Critical first; then the report's Prioritized Action Plan, if any.

## Rules

- Copy the score and findings from the report. Never change, round up or add findings, because the publish decision depends on them.
- This skill only reads; it never edits the post.

## Output

Return exactly these fields:

- `passed` (boolean): true if the post may be published.
- `score` (number): the Overall Score from the report.
- `audit_notes` (string): the decision line plus the findings and action plan, in markdown.

## Example

Input: `audit_report` with "Overall Score: 68 / 100, Health Status: Fair" and one High finding "Meta description is 212 characters"; `min_score: 75`
Output: `passed: false`, `score: 68`, `audit_notes: "FAIL - score 68 is below 75 and 1 High finding.\n- High - Meta description is 212 characters - Shorten to 150-160 characters.\n..."`
