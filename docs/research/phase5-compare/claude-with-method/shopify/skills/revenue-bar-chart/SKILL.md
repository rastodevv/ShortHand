---
name: revenue-bar-chart
description: >-
  Draws a PNG bar chart of products ranked by revenue from a
  shopify-top-products results JSON. Use when a ranked revenue list needs a
  chart image, including when called as the chart step of
  weekly-shopify-sales-slack.
---

# Revenue Bar Chart

Takes the results JSON written by `shopify-top-products` and returns the path of a horizontal bar chart PNG saved next to it.

## Input

- `results_path` (string, required): path to the week's results JSON. If the file is missing, stop and say so.

## Procedure

1. Run `python scripts/bar_chart.py <results_path>` from this skill's folder. It needs `matplotlib`; if the import fails, stop and tell the user to run `pip install matplotlib`.
2. If it exits with an `error:` line, stop and report it.
3. Check that the printed `chart_path` exists and is larger than 0 bytes.

## Rules

- Draw from the JSON only, never from numbers retyped by hand, so the chart always matches the table in the message.
- Bars are horizontal and sorted with the largest at the top, because long product names do not fit under vertical bars.

## Output

Return exactly these fields:

- `chart_path` (string): absolute path of the PNG.

## Example

Input: `results_path: C:/.../sales-reports/2026-W49.json`
Output: `{"chart_path": "C:/.../sales-reports/2026-W49.png"}`
