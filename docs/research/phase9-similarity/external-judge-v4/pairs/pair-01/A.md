=== SKILL.md ===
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


=== scripts/top_products.py ===
#!/usr/bin/env python3
"""Top products by revenue from a Shopify orders CSV export, plus a bar chart.

Usage:
  python top_products.py orders_export.csv --out-dir report/ [--top 10]
         [--since YYYY-MM-DD] [--until YYYY-MM-DD]

Writes to --out-dir: top_products.csv, top_products.png, summary.json.
Prints summary.json to stdout. Needs matplotlib only for the chart.
"""
import argparse
import csv
import json
import os
import sys
from collections import defaultdict

REQUIRED = ["Name", "Created at", "Lineitem name", "Lineitem quantity", "Lineitem price"]
SKIP_STATUSES = {"refunded", "voided"}


def money(value):
    value = (value or "").replace(",", "").strip()
    return float(value) if value else 0.0


def aggregate(rows, since=None, until=None):
    first_rows = {}  # Shopify fills order-level columns only on each order's first row
    revenue, units, orders = defaultdict(float), defaultdict(int), defaultdict(set)
    kept, skipped, currency, days = set(), set(), None, []
    for row in rows:
        order = first_rows.setdefault(row["Name"], row)
        status = (order.get("Financial Status") or "").strip().lower()
        day = (order.get("Created at") or "")[:10]
        if (order.get("Cancelled at") or "").strip() or status in SKIP_STATUSES \
                or (since and day < since) or (until and day > until):
            skipped.add(row["Name"])
            continue
        product = row["Lineitem name"].strip()
        qty = int(money(row["Lineitem quantity"]))
        revenue[product] += qty * money(row["Lineitem price"]) - money(row.get("Lineitem discount"))
        units[product] += qty
        orders[product].add(row["Name"])
        kept.add(row["Name"])
        days.append(day)
        currency = currency or (order.get("Currency") or "").strip() or None
    return revenue, units, orders, kept, skipped, currency, days


def chart(top, currency, path, title):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt

    names = [t["product"] if len(t["product"]) <= 40 else t["product"][:37] + "..." for t in top][::-1]
    values = [t["revenue"] for t in top][::-1]
    fig, ax = plt.subplots(figsize=(10, 0.5 * len(top) + 1.5))
    bars = ax.barh(names, values, color="#4C78A8")
    ax.bar_label(bars, labels=[f"{v:,.0f}" for v in values], padding=4, fontsize=9)
    ax.set_xlabel(f"Revenue ({currency})" if currency else "Revenue")
    ax.set_title(title)
    ax.spines[["top", "right"]].set_visible(False)
    ax.margins(x=0.12)
    fig.tight_layout()
    fig.savefig(path, dpi=150)
    plt.close(fig)


def main():
    p = argparse.ArgumentParser()
    p.add_argument("csv")
    p.add_argument("--out-dir", required=True)
    p.add_argument("--top", type=int, default=10)
    p.add_argument("--since", help="first order date to include, YYYY-MM-DD")
    p.add_argument("--until", help="last order date to include, YYYY-MM-DD")
    a = p.parse_args()

    with open(a.csv, newline="", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        missing = [c for c in REQUIRED if c not in (reader.fieldnames or [])]
        if missing:
            sys.exit(f"Not a Shopify orders export? Missing columns: {', '.join(missing)}")
        revenue, units, orders, kept, skipped, currency, days = aggregate(reader, a.since, a.until)

    if not revenue:
        sys.exit("No qualifying orders in this file for the given dates.")

    total = sum(revenue.values())
    ranked = sorted(revenue, key=revenue.get, reverse=True)[: a.top]
    top = [{
        "rank": i + 1,
        "product": name,
        "revenue": round(revenue[name], 2),
        "units": units[name],
        "orders": len(orders[name]),
        "share_of_total": round(revenue[name] / total, 4) if total else 0,
    } for i, name in enumerate(ranked)]

    os.makedirs(a.out_dir, exist_ok=True)
    with open(os.path.join(a.out_dir, "top_products.csv"), "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(top[0]))
        w.writeheader()
        w.writerows(top)

    summary = {
        "period": {"first_order": min(days), "last_order": max(days),
                   "since": a.since, "until": a.until},
        "currency": currency,
        "orders_counted": len(kept),
        "orders_excluded": len(skipped - kept),
        "products_sold": len(revenue),
        "total_product_revenue": round(total, 2),
        "top_n_revenue": round(sum(t["revenue"] for t in top), 2),
        "top": top,
        "chart": os.path.join(a.out_dir, "top_products.png"),
    }
    title = f"Top {len(top)} products by revenue, {summary['period']['first_order']} to {summary['period']['last_order']}"
    chart(top, currency, summary["chart"], title)
    with open(os.path.join(a.out_dir, "summary.json"), "w", encoding="utf-8") as f:
        json.dump(summary, f, indent=2)
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
