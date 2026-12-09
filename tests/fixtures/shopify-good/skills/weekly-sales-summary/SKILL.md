---
name: weekly-sales-summary
description: >-
  Writes a short weekly sales summary and the Slack message text from a
  shopify-top-products results JSON, comparing with last week when a
  previous result exists. Use when turning ranked weekly product revenue
  into a short written update, including when called as the summarize step
  of weekly-shopify-sales-slack.
---

# Weekly Sales Summary

Takes this week's results JSON (and last week's, if any) and returns a short summary plus the full Slack message to post.

## Input

- `results_path` (string, required): this week's results JSON. If missing, stop.
- `previous_results_path` (string, optional): last week's results JSON, or `""`. When empty, write the summary without comparisons and do not invent any.

## Procedure

1. Read `results_path`. If `previous_results_path` is not empty, read it too.
2. Write `summary`: 3 to 5 sentences, at most 100 words. Cover total revenue and order count, the top product and its share of total revenue, and one notable change: a new entry in the top list, a big mover, or the week-over-week change in total revenue (only when there is a previous week).
3. Build `marker` as `weekly-top-products:<week_label>`.
4. Build `message` in Slack mrkdwn, in this order:
   - `*Top <N> products by revenue, <period_start> to <period_end>*`
   - the summary
   - a code block table: rank, product, revenue (currency, thousands separators), units
   - a last line `_ref: <marker>_`, which lets the post step find this week's post on a rerun.

## Rules

- Every number in the summary and table comes from the JSON files. Do not round differently from the table or estimate anything not in them.
- Do not post or send anything. This step only writes text.

## Output

Return exactly these fields:

- `summary` (string): the 3 to 5 sentence summary.
- `message` (string): the full Slack message, ending with the `_ref:` line.
- `marker` (string): `weekly-top-products:<week_label>`.

## Example

Input: `results_path: .../2026-W49.json`, `previous_results_path: .../2026-W48.json`
Output:
- `summary`: "We made USD 18,433 from 212 orders between Nov 28 and Dec 4, up 9% on last week. Canvas Tote - Natural led with USD 3,120 (17% of revenue). Wool Beanie - Grey is new in the top 10 at #4."
- `message`: "*Top 10 products by revenue, 2026-11-28 to 2026-12-04*\n<summary>\n```\n 1  Canvas Tote - Natural   USD 3,120  104\n...```\n_ref: weekly-top-products:2026-W49_"
- `marker`: "weekly-top-products:2026-W49"
