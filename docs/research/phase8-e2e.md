# Phase 8: real end-to-end run (2026-12-11)

One real run through the website, in Chrome, against the development Supabase project. A temporary test account was created for it and deleted afterwards, with its saved file; no rows were left behind.

| Step | Result |
|---|---|
| Sign in through the site | 2.9 s |
| Safety check and plan shown | 19.3 s after start; the plan suggested one skill |
| Write, check and package | `weekly-commit-changelog.md`, written in 35.4 s |
| Rule check | 10 passed, 0 failed, 0 warnings |
| Download | 2,742 characters, starts with the `---` header |
| Your skills | 1 row: the new skill, with its date |
| Quota | The strip showed `Skill in 23h 58'` and `Workflow ready` |
| Console errors | None, under the strict Content Security Policy |
| Cost | About $0.004 (estimated from the earlier run of the same size) |

**What the run taught us:** the strip still said "Skill ready" for a few seconds after delivery, because the quota was only re-read once the whole stream had closed (the database is in Tokyo, so closing takes a moment). It's now re-read as soon as the result or a block arrives.

The account's password was never shown or logged: the browser script read it from a scratch file and typed it itself.
