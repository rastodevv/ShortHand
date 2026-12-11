---
name: weekly-team-update
description: >-
  Turns a week of Git commits and closed tickets into one team update. Use on
  Mondays when preparing the weekly update for the team channel.
---

# Weekly team update

```yaml
schema_version: skillflow/v1
inputs:
  week: { type: string, required: true }
steps:
  - id: changelog
    skill: weekly-git-changelog
    goal: Summarise the week's commits.
    with: { week: { $ref: "inputs#/week" } }
    done_when: Every commit is under Features, Fixes or Other.
  - id: tickets
    skill: closed-ticket-digest
    goal: List the tickets closed this week.
    with: { week: { $ref: "inputs#/week" } }
    done_when: Each closed ticket is listed once.
  - id: update
    skill: team-update-writer
    goal: Write one short update from both summaries.
    needs: [changelog, tickets]
    with:
      changelog: { $ref: "steps/changelog/output#/weekly_team_changelog" }
      tickets: { $ref: "steps/tickets/output#/closed_tickets" }
    done_when: The update has Features, Fixes and Tickets sections.
```
