# Phase 2: first real runs (2026-12-10)

The agent (LangChain `create_agent`, model `gpt-6-luna`) ran the 3 workflow-creator test cases from `skills/workflow-creator/evals/`. Each folder holds the delivered package and `report.json` (the plan, time, tokens and validation issues).

| Case | Time | Tokens in / out (cached in) | Files | Validation |
|---|---|---|---|---|
| Shopify → Slack | 47.2 s | 36,354 / 5,669 (25,244) | workflow + 6 skills | passed, 0 warnings |
| Blog + SEO audit | 86.6 s | 128,227 / 8,967 (113,686) | workflow + 4 skills | passed, 0 warnings |
| GitHub triage | 55.6 s | 67,354 / 6,978 (54,986) | workflow + 5 skills | passed, 0 warnings |

Estimated cost of the 3 runs: about $0.02, at GPT-6 Luna's published prices. That excludes the planner calls, which weren't measured (fixed after this run), and one lost run.

**Notes for the review:**
- Jobs took 47–87 s, which helps the Vercel time-limit question (see SPEC.md).
- The Shopify plan added a "friday-schedule" skill and an "export-shopify-orders" step. Scheduling belongs to the agent's scheduler, and the user exports by hand: the planner prompt needs a rule about this.
- The blog run created skills named like the user's installed ones (`deep-research`, `wordpress`). In the app, "I have them" + paste avoids this, but "create them" with existing names could shadow the user's skills.
- These results come from our structural validator. The round 1–2 scores used extra checks graded by Claude, so the numbers aren't directly comparable.
