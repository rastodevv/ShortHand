---
name: shopify-top-products
description: >-
  Ranks products by revenue from a Shopify orders CSV export and saves the
  week's result as JSON. Use when someone has a Shopify orders export and
  wants the top products by revenue, including when called as the rank step
  of weekly-shopify-sales-slack.
---

# Shopify Top Products

Takes a Shopify orders CSV export and returns the top N products by net line-item revenue, saved to a weekly JSON file.

## Input

- `orders_csv` (string, required): path to the orders CSV exported from Shopify admin (Orders > Export > CSV for Excel/Numbers or plain CSV). If missing or not readable, stop and ask for it.
- `report_dir` (string, required): folder where each week's result JSON is kept. Created if missing.
- `top_n` (number, optional, default 10): how many products to return.

## Procedure

1. Run `python scripts/top_products.py <orders_csv> <report_dir> <top_n>` from this skill's folder.
2. If it exits with an `error:` line, stop and report that line. Do not rank by hand; a guessed ranking is worse than none.
3. Return the JSON it printed as the Output.

## Rules

- Revenue is `quantity x Lineitem price - Lineitem discount`, before tax and shipping. Cancelled, voided and fully refunded orders are left out. Partial refunds are not subtracted because the export does not say which line was refunded.
- Products are grouped by `Lineitem name` (which includes the variant), so "Tee - M" and "Tee - L" are separate rows.
- Mixed currencies stop the run rather than adding up different money.

## Output

Return exactly these fields:

- `week_label` (string): ISO week of the latest order, e.g. `2026-W49`. Used to name files and to tag the Slack post.
- `period_start` (string): date of the earliest counted order, `YYYY-MM-DD`.
- `period_end` (string): date of the latest counted order.
- `currency` (string): shop currency code.
- `order_count` (number): orders counted.
- `total_revenue` (number): net line-item revenue of all counted orders.
- `top_products` (array): up to `top_n` items `{rank, product, revenue, units}`, highest revenue first.
- `results_path` (string): absolute path of the saved JSON.
- `previous_results_path` (string): absolute path of the most recent earlier week's JSON in `report_dir`, or `""` if there is none.

## Example

Input: `orders_csv: exports/orders_2026-12-04.csv`, `report_dir: sales-reports`, `top_n: 10`
Output: `{"week_label": "2026-W49", "period_start": "2026-11-28", "period_end": "2026-12-04", "currency": "USD", "order_count": 212, "total_revenue": 18432.5, "top_products": [{"rank": 1, "product": "Canvas Tote - Natural", "revenue": 3120.0, "units": 104}, ...], "results_path": "C:/.../sales-reports/2026-W49.json", "previous_results_path": "C:/.../sales-reports/2026-W48.json"}`
