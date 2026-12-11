# Choices made instead of asking the user

- Name: `expenses` (short, matches the folder).
- Bundled a stdlib-only Python script (`scripts/summarize.py`) for the math, as skill-creator advises for deterministic tasks, so totals are exact (Decimal) and consistent.
- Column detection by common header names, with `--date-col/--amount-col/--category-col/--desc-col` overrides for odd exports.
- "Over 500 dollars" = strictly greater than $500.00, per single row, not per category or month.
- Missing category column -> "Uncategorized"; SKILL.md tells Claude to offer categorizing a copy from descriptions, never editing the original.
- Negative-amount bank exports: if most amounts are negative, signs are flipped. Refunds net against their category.
- Dates: US month/day tried before day/month (dollars imply US). Unparseable rows are skipped and listed in the Notes.
- Output: Markdown to stdout (per-month category table sorted biggest first, month totals, grand total, flagged table, notes). Saved to a file only if the user asks.
- Threshold is a constant, not a CLI flag: nobody asked for a configurable one.
- Skipped per instructions: test cases, evals folder, benchmark, description optimization, packaging. Only the script's own in-memory `--self-test` was run (passed).
