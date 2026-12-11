---
name: shopify-weekly-sales-report
description: Weekly Shopify sales report workflow - takes a Shopify orders CSV export, ranks the top 10 products by revenue, draws a bar chart, writes a short summary, and posts both to the #sales Slack channel. Use this whenever the user (or a scheduled Friday run) asks for the weekly sales report, the Friday Shopify report, top products by revenue, best sellers this week, or "post the sales numbers to Slack", or drops an orders_export CSV from Shopify and wants it summarized, even if they don't say "report" or "Slack" explicitly.
---

# Shopify weekly sales report

Every Friday the team wants one Slack post in #sales: a bar chart of the week's top 10 products by revenue and a few sentences on what happened. This skill turns a Shopify orders export into that post. The numbers come from a script so they are the same every week; your job is to pick the right file, sanity-check the output, write the summary and post it.

## 1. Find the orders export

Shopify's export (Admin > Orders > Export > CSV for Excel, Numbers, or other spreadsheet programs) is named like `orders_export_1.csv` and has one row per line item.

- If the user gave a path, use it.
- Otherwise look for the newest `orders_export*.csv` in the user's Downloads folder. Tell the user which file you picked and its modified time, because a stale file from last week is the most likely way this report goes wrong.
- If no file is found, stop and ask the user to export it. Don't invent numbers.

## 2. Run the script for the reporting week

The reporting week is the 7 days ending the day before the run (on a Friday: last Friday through Thursday). Shopify exports often include extra days, so pass the dates explicitly:

```bash
python <skill-dir>/scripts/top_products.py <orders.csv> --out-dir <report-dir> --since YYYY-MM-DD --until YYYY-MM-DD
```

Use a dated folder like `sales-report-YYYY-MM-DD/` next to the CSV as `<report-dir>`. If the user asks for a different period or a different N, change `--since/--until` or `--top`. The script needs `matplotlib` (`pip install matplotlib` if missing).

What the script counts, so you can explain it if asked:
- Revenue per product = quantity x line-item price - line-item discount. Shipping, tax and order-level discounts are not in it, so the total will not match Shopify's "Total sales" exactly.
- Cancelled, refunded and voided orders are left out. Partially refunded orders stay in.
- Products are grouped by the `Lineitem name` column, so each variant ("Hoodie - L") is its own line.

It writes `top_products.csv`, `top_products.png` and `summary.json`, and prints the summary.

## 3. Sanity-check before writing anything

Look at `summary.json`:
- `period.first_order` / `last_order` should fall inside the reporting week. If the file stops days early, the export is probably stale; tell the user rather than posting a partial week as if it were complete.
- `orders_counted` of 0 or a total far off a normal week usually means the wrong file or wrong dates.
- Open the chart image and check it reads clearly.

If the script exits with "Missing columns", the file is not an orders export (a products or customers export is a common mix-up). Say so.

## 4. Write the summary

Keep it short: people read it in Slack between other things. Use only numbers from `summary.json`; don't guess at causes you can't see in the data. Use this shape:

```
*Weekly sales: <start date, e.g. Dec 4> to <end date>*
Product revenue: <currency> <total> from <orders_counted> orders.
Top 10 products brought in <top_n_revenue> (<pct>% of the total).
1. <product> - <revenue> (<units> units)
2. ...
3. ...
<One or two sentences on what stands out: a product far ahead of the rest, a long tail, an unusually high unit count.>
```

List the top 3 in text; the chart shows all 10. If the user has saved last week's `summary.json`, you may add a week-over-week line, but only with real figures from both files.

## 5. Post to #sales

Post the summary text and attach `top_products.png` in the same message.

- Use whatever Slack tool this agent has (a Slack connector or MCP server, or a bot token the user has configured). The chart must go up as a file upload; a plain webhook can only send text, so with one of those, post the text and tell the user the chart could not be attached.
- If running interactively, show the user the draft and the chart and get a yes before posting: a post to a shared channel can't be quietly taken back. A scheduled run the user set up to post on its own can post directly.
- If no Slack access is available, don't look for workarounds. Give the user the summary text ready to paste and the path to the chart.

## 6. Report back

Tell the user, in a few lines: which file and date range were used, the total, the #1 product, and the link to the Slack message (or where the files are if it wasn't posted). Mention anything odd you saw in step 3.
