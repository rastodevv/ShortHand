---
name: weekly-meeting-report
description: >-
  Turns raw meeting notes into a concise weekly report with Done, In progress, and
  Blockers sections. Use when the user wants a weekly status report from meeting notes,
  especially for their Monday reporting routine.
---

# Weekly Meeting Report

This skill takes raw meeting notes and returns a short weekly report organized by status.

## Input

- `notes` (text, required): Raw meeting notes for the reporting period. If missing or empty, ask the user to provide them; do not invent a report.

## Procedure

1. Read the notes and identify completed work, work still underway, and blockers or risks explicitly mentioned.
2. Summarize each distinct item in concise, plain language, preserving important names, deliverables, and deadlines.
3. Put each item under the best-fitting section: completed work under Done, unfinished active work under In progress, and impediments or risks under Blockers.
4. Return the report using exactly the three required headings. If a section has no supported items, write “None noted.”

## Rules

- Do not infer status, ownership, deadlines, or blockers that the notes do not support.
- Do not repeat an item across sections unless the notes clearly describe separate aspects of it.
- Keep the report brief; omit meeting discussion that does not affect status.
- Preserve uncertainty when the notes are ambiguous rather than presenting a guess as fact.

## Output

Return exactly these fields:

- `report` (text): A concise report with the headings `Done`, `In progress`, and `Blockers`, in that order.

## Example

Input: Notes: Finished the onboarding guide. Maya is building the dashboard, due Friday. Waiting on Finance to approve the vendor budget.

Output:

report: |
  Done
  - Finished the onboarding guide.

  In progress
  - Maya is building the dashboard; due Friday.

  Blockers
  - Waiting on Finance to approve the vendor budget.
