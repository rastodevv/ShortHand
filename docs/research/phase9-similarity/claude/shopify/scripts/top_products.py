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
