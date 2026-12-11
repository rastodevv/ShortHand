=== SKILL.md ===
---
name: expenses
description: Turn a CSV of personal expenses into a monthly summary with totals per category, a total per month, and a list of every single expense over $500. Use this skill whenever the user has an expenses, spending, budget, credit-card or bank-statement CSV and wants it summarized, broken down by month or category, totaled, or checked for large purchases, even if they only say something like "where did my money go this month" or "go through my spending export".
---

# Expense CSV -> monthly summary

The user wants three things from their expense CSV: totals by category for each month, a total for each month, and a flag on any single expense over $500. The bundled script does the arithmetic so the numbers are exact and repeatable; your job is to point it at the right columns, run it, and present the result.

## Steps

1. **Look at the file first.** Read the header and a few rows so you know which columns hold the date, the amount, the category and the description. Bank exports name these many ways (`Transaction Date`, `Posted Date`, `Merchant`, `Payee`, ...).

2. **Run the script.**

   ```bash
   python scripts/summarize.py path/to/expenses.csv
   ```

   (`scripts/` is inside this skill's folder; it needs only Python 3, no packages.) It finds common column names on its own. If it picks the wrong column or can't find one, pass it explicitly: `--date-col`, `--amount-col`, `--category-col`, `--desc-col` (exact header text). Read the "Notes" section at the bottom of its output: it says which columns it used, whether it flipped signs, and which rows it skipped. Check those against what you saw in step 1.

3. **Present the report.** Show the Markdown output to the user. Add a short plain-language lead-in (e.g. the biggest category and how many expenses were flagged). If the user asked for a file, save the output as a `.md` file next to their CSV, or wherever they asked.

## Things that need judgment

- **No category column.** The script puts everything under "Uncategorized". If the descriptions make the categories obvious (e.g. "Shell" -> Gas, "Netflix" -> Subscriptions), offer to categorize: write a copy of the CSV with an added `Category` column and rerun the script on the copy. Never overwrite the user's original file; it is their record.
- **Separate debit and credit columns.** The script reads one amount column. Use the debit (spending) column as `--amount-col`, and tell the user credits were left out.
- **Income or transfers mixed in.** Paychecks, card payments and transfers between the user's own accounts aren't expenses and would inflate totals. If you see them, mention it and offer to rerun on a filtered copy.
- **Sign convention.** Many banks record spending as negative numbers. If most amounts are negative the script flips signs automatically, so refunds end up negative and reduce their category's total. If the file is the other way round, the Notes will make it clear.
- **Ambiguous dates.** The script tries US order (month/day) before day/month, since amounts are in dollars. If the dates look like day/month (a "13" or higher in the first position), say so.
- **Several CSVs.** Combine them into one copy with the same columns, then run once, so months that span files are totaled together.

## What "over $500" means

A single row whose amount is strictly greater than $500.00 is flagged; exactly $500.00 is not. The threshold applies to each expense on its own, not to a category or month total. If the user asks for a different threshold, change `THRESHOLD` at the top of a copy of the script, or just filter the rows yourself.

## Output format

The script prints:

```
# Expense summary
## January 2026
| Category | Total |        (categories sorted biggest first)
| **Month total** | ... |
...
**Grand total (N month(s)): $X**
## Flagged: single expenses over $500.00
| Date | Description | Category | Amount |
## Notes
```

Keep this structure when presenting so the user gets the same layout every time. Money is shown as `$1,234.56`.


=== scripts/summarize.py ===
#!/usr/bin/env python3
"""Summarize an expenses CSV by month and category, flagging single expenses over $500.

Usage: python summarize.py expenses.csv [--date-col D] [--amount-col A] [--category-col C] [--desc-col X]
       python summarize.py --self-test
Prints a Markdown report to stdout. Standard library only.
"""
import argparse, csv, io, sys
from collections import defaultdict
from datetime import datetime
from decimal import Decimal, InvalidOperation

THRESHOLD = Decimal("500")  # flag a single expense strictly greater than this

ALIASES = {
    "date": ["date", "transaction date", "posted date", "posting date", "trans date", "day"],
    "amount": ["amount", "cost", "price", "total", "value", "debit", "amount (usd)", "spent"],
    "category": ["category", "type", "expense type", "group", "tag"],
    "desc": ["description", "merchant", "payee", "name", "memo", "details", "item", "note", "notes"],
}
# US formats first: the threshold is in dollars, so a US-style export is the likeliest.
DATE_FORMATS = ["%Y-%m-%d", "%m/%d/%Y", "%m/%d/%y", "%d/%m/%Y", "%Y/%m/%d", "%d-%m-%Y",
                "%b %d, %Y", "%d %b %Y", "%B %d, %Y", "%Y-%m-%d %H:%M:%S", "%m/%d/%Y %H:%M"]


def find_col(headers, key, override):
    if override:
        if override not in headers:
            sys.exit(f"Column '{override}' not found. Columns are: {headers}")
        return override
    lower = {h.strip().lower(): h for h in headers}
    for alias in ALIASES[key]:
        if alias in lower:
            return lower[alias]
    return None


def parse_amount(raw):
    s = (raw or "").strip().replace("$", "").replace(",", "").replace(" ", "")
    neg = s.startswith("(") and s.endswith(")")  # accounting style (12.50) = negative
    s = s.strip("()")
    if not s:
        return None
    try:
        v = Decimal(s)
    except InvalidOperation:
        return None
    return -v if neg else v


def parse_date(raw):
    s = (raw or "").strip()
    for fmt in DATE_FORMATS:
        try:
            return datetime.strptime(s, fmt)
        except ValueError:
            pass
    return None


def summarize(text, cols=None):
    cols = cols or {}
    reader = csv.DictReader(io.StringIO(text.lstrip("﻿")))
    headers = reader.fieldnames or []
    c = {k: find_col(headers, k, cols.get(k)) for k in ALIASES}
    if not c["date"] or not c["amount"]:
        sys.exit(f"Could not find a date and an amount column in {headers}. "
                 "Pass --date-col / --amount-col.")

    rows, skipped = [], []
    for i, r in enumerate(reader, start=2):  # line 1 is the header
        d, a = parse_date(r.get(c["date"])), parse_amount(r.get(c["amount"]))
        if d is None or a is None:
            skipped.append(i)
            continue
        cat = (r.get(c["category"]) or "").strip() if c["category"] else ""
        desc = (r.get(c["desc"]) or "").strip() if c["desc"] else ""
        rows.append((d, a, cat or "Uncategorized", desc))

    # Bank exports often record spending as negatives; if most amounts are negative, flip signs.
    flipped = sum(a < 0 for _, a, _, _ in rows) > len(rows) / 2
    if flipped:
        rows = [(d, -a, cat, desc) for d, a, cat, desc in rows]

    months = defaultdict(lambda: defaultdict(Decimal))
    flagged = []
    for d, a, cat, desc in rows:
        months[d.strftime("%Y-%m")][cat] += a  # refunds (negative) net against their category
        if a > THRESHOLD:
            flagged.append((d, a, cat, desc))

    out = ["# Expense summary", ""]
    grand = Decimal(0)
    for m in sorted(months):
        cats = months[m]
        total = sum(cats.values(), Decimal(0))
        grand += total
        out += [f"## {datetime.strptime(m, '%Y-%m').strftime('%B %Y')}", "",
                "| Category | Total |", "|---|---:|"]
        out += [f"| {k} | {money(v)} |" for k, v in sorted(cats.items(), key=lambda kv: -kv[1])]
        out += [f"| **Month total** | **{money(total)}** |", ""]
    out += [f"**Grand total ({len(months)} month(s)): {money(grand)}**", ""]

    out += [f"## Flagged: single expenses over {money(THRESHOLD)}", ""]
    if flagged:
        out += ["| Date | Description | Category | Amount |", "|---|---|---|---:|"]
        out += [f"| {d:%Y-%m-%d} | {desc or '-'} | {cat} | {money(a)} |"
                for d, a, cat, desc in sorted(flagged)]
    else:
        out.append("None.")
    out.append("")

    notes = [f"Columns used: date='{c['date']}', amount='{c['amount']}', "
             f"category='{c['category'] or '(none - all Uncategorized)'}', "
             f"description='{c['desc'] or '(none)'}'."]
    if flipped:
        notes.append("Most amounts were negative, so signs were flipped (negatives treated as spending).")
    if skipped:
        notes.append(f"Skipped {len(skipped)} row(s) with an unreadable date or amount (CSV lines: "
                     f"{', '.join(map(str, skipped[:20]))}{' ...' if len(skipped) > 20 else ''}).")
    out += ["## Notes", ""] + [f"- {n}" for n in notes]
    return "\n".join(out) + "\n"


def money(v):
    return f"-${-v:,.2f}" if v < 0 else f"${v:,.2f}"


def self_test():
    sample = ("Date,Description,Category,Amount\n"
              "2026-01-03,Rent,Housing,\"$1,200.00\"\n"
              "01/15/2026,Groceries,Food,85.50\n"
              "2026-01-20,Grocery refund,Food,(10.00)\n"
              "2026-02-02,Laptop,Electronics,500.00\n"
              "2026-02-09,Flight,Travel,500.01\n"
              "not a date,Mystery,Other,5\n")
    r = summarize(sample)
    assert "## January 2026" in r and "## February 2026" in r, r
    assert "| Housing | $1,200.00 |" in r and "| Food | $75.50 |" in r, r
    assert "**$1,275.50**" in r and "**$1,000.01**" in r, r
    flagged = r.split("## Flagged")[1].split("## Notes")[0]
    assert "Rent" in flagged and "Flight" in flagged and "Laptop" not in flagged, flagged  # 500.00 is not "over"
    assert "Skipped 1 row" in r, r
    neg = summarize("date,amount,merchant\n2026-03-01,-600,Shop\n2026-03-02,-20,Cafe\n")
    assert "signs were flipped" in neg and "| Uncategorized | $620.00 |" in neg and "Shop" in neg, neg
    print("self-test passed")


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("csv", nargs="?")
    p.add_argument("--date-col"); p.add_argument("--amount-col")
    p.add_argument("--category-col"); p.add_argument("--desc-col")
    p.add_argument("--self-test", action="store_true")
    a = p.parse_args()
    if a.self_test:
        self_test()
    elif not a.csv:
        p.error("give a CSV path")
    else:
        with open(a.csv, newline="", encoding="utf-8-sig", errors="replace") as f:
            sys.stdout.write(summarize(f.read(), {"date": a.date_col, "amount": a.amount_col,
                                                  "category": a.category_col, "desc": a.desc_col}))
