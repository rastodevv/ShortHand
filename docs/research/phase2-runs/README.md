# Phase 2: first real runs (2026-12-10)

The agent (LangChain `create_agent`, model `gpt-6-luna`) ran the 3 workflow-creator test cases from `skills/workflow-creator/evals/`. Each folder holds the delivered package and `report.json` (the plan, time, tokens and validation issues).

| Case | Time | Tokens in / out (cached in) | Files | Validation |
|---|---|---|---|---|
| Shopify → Slack | 47.2 s | 36,354 / 5,669 (25,244) | workflow + 6 skills | passed, 0 warnings |
| Blog + SEO audit | 86.6 s | 128,227 / 8,967 (113,686) | workflow + 4 skills | passed, 0 warnings |
| GitHub triage | 55.6 s | 67,354 / 6,978 (54,986) | workflow + 5 skills | passed, 0 warnings |

Estimated cost of the 3 runs: about $0.02, at GPT-6 Luna's published prices. That excludes the planner calls, which weren't measured (fixed after this run), and one lost run.

## Same checks as round 2 (comparable result)

The 29 checks from `skills/workflow-creator/evals/*/graders/` were graded with the same method as round 2: the rule-based validator plus reading each package.

| Case | Phase 2 (GPT-6 Luna, in the app) | Round 2 (Claude, new skill version) |
|---|---|---|
| Shopify → Slack | 9/9 | 9/9 |
| Blog + SEO audit | 11/11 | 11/11 |
| GitHub triage | 9/9 | 9/9 |
| **Total** | **29/29** | **29/29** |

GPT-6 Luna was also faster (47–87 s vs. 122–203 s per job) and cheaper.

## Findings and fixes (2026-12-10)

1. **Extra planner steps.** The Shopify plan added a "friday-schedule" skill and an "export orders" step. **Fixed:** the planner prompt now forbids steps for scheduling and for work the user does by hand. Not yet re-run.
2. **Name clashes with the user's skills.** The blog run created skills named after the user's installed ones. **Fixed:** the planner marks skills the user says they have as `existing`, the job won't start until those are pasted, and the agent can't write a skill with a pasted skill's name (rule EX4).
3. **Incomplete cost report.** Planner tokens weren't counted. **Fixed:** the runner now records planner and agent tokens separately, plus an estimated cost (`api/agent/cost.py`). These 3 runs: $0.0165.
4. **Results not comparable.** **Fixed:** graded with the round-2 checks above.
