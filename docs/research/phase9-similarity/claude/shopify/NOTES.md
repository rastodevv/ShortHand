# Choices made instead of asking the user

- **Name:** `shopify-weekly-sales-report`.
- **Input:** the user exports the CSV by hand (as they do now). The skill does not call the Shopify API. Default location: newest `orders_export*.csv` in Downloads.
- **Reporting week:** the 7 days ending the day before the run (Friday to Thursday), applied with `--since/--until` because exports often cover more days.
- **Revenue definition:** quantity x line-item price - line-item discount. Shipping, tax and order-level discounts are excluded. Cancelled, refunded and voided orders are excluded; partially refunded orders are kept.
- **Product grouping:** by `Lineitem name`, so variants are separate lines. Rolling variants up into one product would need the variant title, which the orders export does not give cleanly.
- **Deterministic script:** `scripts/top_products.py` (stdlib csv + matplotlib) does the ranking and the chart so the numbers are reproducible each week. It handles Shopify's habit of filling order-level columns only on each order's first row.
- **Chart:** horizontal bars, largest at top, value labels, PNG.
- **Summary:** short Slack-formatted text, top 3 in text, the chart for all 10. Only numbers from the script; week-over-week only if last week's `summary.json` exists.
- **Slack:** use whatever Slack tool the agent has; the chart needs a file upload (webhooks are text-only). Interactive runs show the draft and ask before posting; a scheduled run the user set up posts directly. No Slack access means hand back paste-ready text.
- **Skipped:** test cases, evals, benchmark and description optimization (per study rules). The script was not run against a real export.
