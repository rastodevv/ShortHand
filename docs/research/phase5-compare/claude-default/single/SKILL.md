---
name: weekly-status-report
description: Turn raw meeting notes into a short weekly status report with Done, In progress and Blockers sections. Use this whenever the user pastes meeting notes, standup notes or a brain dump and wants a weekly report, status update or summary of what happened this week, even if they don't say "report".
---

# Weekly status report

Turns messy meeting notes into a short, scannable weekly report.

## What to do

1. Read all the notes first. They are often out of order, abbreviated or repeated.
2. Sort every item into one of three groups:
   - **Done**: finished this week (shipped, merged, sent, decided).
   - **In progress**: started but not finished, including anything with a "next step".
   - **Blockers**: anything waiting on someone else, missing information, or at risk.
3. Merge duplicates and rewrite each item as one short line that starts with a verb.
4. Keep names, dates and numbers exactly as written. Don't guess missing details.
5. If something doesn't fit any group (an idea, a question), put it under a short "Notes" line at the end, or leave it out if it's trivial.

## Output format

```markdown
# Weekly report: <week, e.g. 8–12 Dec>

## Done
- <item>

## In progress
- <item> (next: <next step>)

## Blockers
- <item> (waiting on: <who or what>)
```

If a section has nothing in it, write "None this week" rather than dropping the heading, so readers know it was checked.

## Example

**Notes:** "mon - fixed login bug, pushed. tue call w acme re pricing, they want proposal by fri. wed-thu roadmap planning still going. need design mocks from sara before we can start onboarding work"

**Report:**

```markdown
# Weekly report: 8–12 Dec

## Done
- Fixed and pushed the login bug
- Held pricing call with Acme

## In progress
- Roadmap planning (next: finish this week)
- Acme pricing proposal (next: send by Friday)

## Blockers
- Onboarding work (waiting on: design mocks from Sara)
```

Keep the whole report short enough to read in under a minute. If the notes are very long, keep only what a manager would need to know.
