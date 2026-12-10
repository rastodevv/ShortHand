---
name: weekly-shopify-sales-report
description: Weekly Shopify sales report. Takes a Shopify orders CSV export, finds the top 10 products by revenue, makes a bar chart, writes a short summary, and posts it to the #sales Slack channel. Use when the user says "do the weekly sales report", "Friday sales post", "top products to Slack", or hands over a Shopify orders export.
---

# Weekly Shopify Sales Report

Every Friday: Shopify orders CSV -> top 10 products by revenue -> bar chart + short summary -> #sales on Slack.

## Inputs

- **Orders CSV**: Shopify Admin > Orders > Export > "Current page"/"All orders" filtered to the reporting week, "Plain CSV file". If the user did not give a path, look for the newest `orders_export*.csv` in their Downloads folder, show which file you picked, and confirm it before going on.
- **Channel**: `#sales` unless the user names another.
- **Week**: the 7 days ending on the run date (Sat-Fri), unless the user says otherwise. The script does not filter by date; the export must already cover the week. If the `Created at` dates in the file clearly fall outside the week, say so before posting.

## Steps

1. **Crunch the numbers and draw the chart**

   ```
   python scripts/top_products.py <orders.csv> --out <work_dir> --top 10
   ```

   Writes `top_products.json` and `top_products.png` to `<work_dir>`. It:
   - counts revenue per line item as `quantity * price - line discount` (before tax and shipping),
   - excludes cancelled orders and orders whose financial status is `refunded` or `voided`,
   - fails with a clear message if the file is not a Shopify orders export.

   If it fails, stop and tell the user what is wrong. Do not guess numbers.

2. **Write the summary** from `top_products.json` only. Keep it to roughly 5 lines:

   ```
   *Weekly sales: top 10 products by revenue* (<week start> - <week end>)
   Total product revenue: <currency> <total> across <orders_counted> orders.
   #1 <product> - <revenue> (<share_pct>% of revenue, <units> units)
   Top 3 together: <sum share_pct>% of revenue.
   <one optional observation, e.g. a product that is far ahead or a long tail>
   Chart attached. Excludes cancelled/refunded orders, tax and shipping.
   ```

   If last week's `top_products.json` is available (see "Run history"), add one line on the biggest mover. Otherwise do not invent week-over-week comparisons.

3. **Post to Slack**: upload `top_products.png` to the channel with the summary as the message (initial comment), using the Slack connector/tool available to the agent.
   - If no Slack tool is connected, do not post by other means (no scraping tokens, no browser automation). Give the user the summary text and the chart path to post by hand.
   - When run interactively, show the summary and chart and wait for "ok" before posting. When the user has set this up as an unattended scheduled run, post directly to the configured channel only.

4. **Save run history**: copy `top_products.json` and `top_products.png` to `reports/<YYYY-MM-DD>/` next to the CSV (or the user's chosen folder) so next week can compare.

5. **Report back**: one line saying where it was posted (channel + message link if the tool returns one) and where the files were saved.

## Checks before posting

- Top 10 list has 10 entries (fewer is fine for a slow week; mention it).
- Currency is a single value. If the JSON shows several currencies, say so in the summary; the totals are mixed.
- Numbers in the summary match the JSON exactly.

## Self-test

`python scripts/top_products.py --self-test` checks the revenue math, the exclusion of refunded/cancelled orders and the error on a bad file.
