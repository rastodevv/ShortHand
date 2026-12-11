=== SKILL.md ===
---
name: meeting-report
description: Turns raw, messy meeting notes into a short weekly status report with exactly three sections - Done, In progress and Blockers. Use this whenever the user pastes meeting notes, standup notes, sync notes, a call transcript or a jumble of bullet points and wants a weekly report, status update, recap or summary of where things stand, even if they don't say "report" (e.g. "here are Monday's notes", "clean this up for the team", "what's the status from this meeting?").
---

# Meeting notes to weekly report

The user pastes raw notes from their weekly (usually Monday) meeting. Turn them into a short report someone can read in under a minute. The value is in sorting each item into the right bucket and cutting the noise, not in rewriting everything.

## Output format

Reply with the report as Markdown, ready to paste into email or chat. Use this template:

```markdown
# Weekly report - week of <date>

## Done
- <item> (<owner>)

## In progress
- <item> (<owner>) - <next step or expected date, if the notes give one>

## Blockers
- <what is blocked> - <why / what is needed> (<who can unblock>, if known)
```

- **Date**: use the meeting date if the notes mention one; otherwise the Monday of the current week.
- **Owner**: add a name in parentheses only when the notes say who owns it. Do not guess.
- **Empty section**: keep the heading and write `- None reported.` so readers know it was checked, not forgotten.
- Nothing before or after the report except, if needed, one short line listing items you could not place (see below).

## How to sort items

- **Done**: finished, shipped, merged, sent, decided, closed. Past tense in the notes ("launched", "fixed", "signed off") is the usual signal.
- **In progress**: started but not finished, or planned for this week with someone already on it. If an item's status is unclear, put it here; it is the safest bucket.
- **Blockers**: anything waiting on someone or something, at risk, or stuck ("waiting on legal", "can't deploy until...", "need access to..."). A blocker belongs only in Blockers, even if the work is also in progress, so the reader sees it once and in the place that asks for action.

## Keeping it short

The report is meant to be skimmed, so:

- One line per item, starting with the thing, not the person ("Pricing page redesign", not "Sara said she has been working on...").
- Merge duplicates and items that are the same piece of work mentioned twice.
- Drop chatter, jokes, attendance, agenda lines and discussion with no outcome.
- Aim for no more than about 15 bullets in total. If the notes are long, keep the items with real impact and fold small related ones into one line.
- Keep the user's own terms, project names and abbreviations; they know what they mean even if you don't.

## Stay faithful to the notes

This report goes to other people, so a made-up date or owner does real harm. Only state what the notes say. Do not add deadlines, owners, percentages or causes that are not there. If something is too vague to place at all, leave it out of the sections and add one line after the report: `Not included (unclear): <item>, <item>`.

Write the report in the same language as the notes.

## Example

**Notes:**
```
mon sync - ana, raj, tom
- raj: login bug fixed + deployed fri
- ana still on pricing page, design review wed
- tom cant start data export, waiting on DB creds from IT (asked twice)
- someone mentioned maybe a team lunch?
- newsletter went out
- raj looking at the slow search next
```

**Report:**
```markdown
# Weekly report - week of <Monday date>

## Done
- Login bug fixed and deployed (Raj)
- Newsletter sent

## In progress
- Pricing page (Ana) - design review Wednesday
- Slow search investigation (Raj)

## Blockers
- Data export - waiting on DB credentials from IT, asked twice (Tom)
```

The lunch chatter is dropped, and the data export appears only under Blockers.
