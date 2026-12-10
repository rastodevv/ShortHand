# Phase 6: a real streamed job through the API (2026-12-10)

A temporary Supabase user signed in, sent one request through `POST /api/jobs`, chose "single" with `POST /api/jobs/{id}/run`, downloaded the file, and was deleted afterwards (its job went with it).

| Time | Event |
|---|---|
| 1.4 s → 7.3 s | Safety check running → done (moderation + guard, safety key) |
| 7.3 s → 13.2 s | Plan running → done: single skill `weekly-git-changelog` |
| 6.1 s after Run | First live token; 744 token events in total as the skill was written |
| 32 s → 38 s | Write skill → Validate (passed) → Fix skipped → Ready |
| 37.8 s | Result: valid, 0 issues; download 200 (3 KB `.md`); an invalid token gets 401 |

Cost: about $0.004 (20.5k tokens in, 1.9k out on GPT-6 Luna). The delivered skill is `weekly-git-changelog.md`.

**What the run taught us:** "Write skill" only switched to *running* when the writing had already finished, because the app reacted only to the completed tool call. It now ticks as soon as the file starts streaming (`_Progress.drafting`, with a test).
