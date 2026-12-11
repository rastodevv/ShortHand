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
