# Notes: choices made instead of asking the user

skill-creator says to interview the user about intent, edge cases, formats and tests. There was no user, so these are the choices I made.

- **Name:** `release-notes`. Short and matches what users will say.
- **Input:** PR titles only (no bodies or diffs), in any format: plain, conventional commits, with #numbers/authors/labels, or raw git/gh output. The skill must not ask the user to reformat.
- **Missing product name/version:** don't ask; use a plain "What's new" heading with no placeholders.
- **Sections:** Action required, New, Improved, Fixed, Security (optional), in that order, empty ones skipped. Breaking changes go first because missing them hurts users most.
- **Internal changes:** CI, tests, refactors, dependency bumps, internal docs, reverts and unreleased flagged work are left out. When unsure, keep and flag rather than drop.
- **Related PRs:** merged into one user-facing item.
- **Wording:** benefit-first, second person, product vocabulary, symptoms for fixes, no PR numbers/authors, no hype, no invented details.
- **Transparency:** a separate "For the author" block after the notes lists what was left out and what needs checking. It can be turned off on request.
- **Output format:** Markdown by default; adapts to app store text, HTML, Slack/email or a flat list for tiny releases.
- **Bundled files:** none. The task is pure writing judgement, and the SKILL.md stays well under 500 lines, so scripts/references would add nothing.
- **Tests:** skipped as instructed. The output is subjective writing, which skill-creator says is better judged by a person than by assertions anyway.
- **Review pass:** checked against skill-creator guidance (pushy description with triggers, imperative instructions that explain why, an output template, a worked example, under 500 lines) and tightened the wording.
