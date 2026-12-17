# Shorthand build plan

All requirements from `MY_INSTRUCTIONS.md`, put in build order. We do one phase at a time, and each phase ends with something that runs and is tested. The order puts the core engine first, so later phases build on code that already works. The design is in `SPEC.md` and the look is in `DESIGN.md`.

Status: ☐ not started · ◐ in progress · ☑ done

---

## Phase 0: Decide and set up ☑

_Done 2026-12-09: project in this repo (https://github.com/rastodevv/ShortHand); Django + FastAPI in one server, `run.bat`, ruff, pytest. Workers: none in V1, jobs run in the streaming request with a Supabase `jobs` table (see SPEC.md)._
**Goal:** settle open choices and create an empty, runnable project.

**Every finished phase is committed and pushed to GitHub.**

**Budget rule for every phase:** $8 total for AI calls. Tests use mocked model responses; any real-call run gets a cost estimate and my approval first.
- Answer the remaining "Points to decide" in `SPEC.md`. Already decided: Django + FastAPI, `gpt-6-luna`, failed requests don't count, and what the TTL fallback covers.
- Create the new clean folder `shorthand/` with git (this folder stays as the research archive).
- **Last:** decide where the background workers run (maybe spread across several APIs).
- Create the project: `api/` packages, `web/`, `tests/`, `.env.example`, `requirements.txt`.
- Tooling: PEP 8 via `ruff`, `pytest`, and the section-comment convention.
- `run.bat`: start the local server on a free port and print the address.
- **Done when:** double-clicking `run.bat` shows a "hello" page, and `pytest` and `ruff` pass.

## Phase 1: Validator and packaging (no AI yet) ☑

_Done 2026-12-09: `api/validate/` (header rules SK01–SK11, plan rules WF1–WF7, field contracts WF8, rerun safety WF9, expectations EX1–EX3) and `api/package.py`. 87 tests, including adversarial ones (alias bombs, code tags, oversized files, path tricks, injected instructions) and real round-2 packages. It also caught a real generator mistake: a comma inside a `{...}` input split a description into a bogus key._
**Goal:** the rules that judge every skill, as plain Python.
- `api/validate/`:
  - header rules;
  - skillflow rules 1–8;
  - field-name matching, ported from `docs/research/workflow-creator-evals/check_contracts.py`;
  - plan expectations.
- `api/package.py`: single skill → `.md`, workflow → `.zip`.
- Unit tests built on the outputs from our earlier test rounds: the passing packages and the 19-mismatch round-1 package.
- Adversarial tests: broken YAML, huge files, path tricks in file names, duplicate keys.
- **Done when:** every rule has a passing and a failing test.

## Phase 2: The agent ☑

_Done 2026-12-10: `api/agent/` (LangChain `create_agent` with get_guide, write_file, validate and finish; fix limit and step cap enforced in code; planner; command-line runner) plus `.env.example`. 103 tests on a fake model. Real runs on `gpt-6-luna`: all 3 cases delivered valid packages with 0 warnings, in 47–87 s, for about $0.02 in total (`docs/research/phase2-runs/`)._
**Goal:** a request goes in, and a validated skill or workflow comes out (from the command line, no UI).
- LangChain tool-calling agent with `get_guide`, `write_file`, `validate`, `finish`.
- The fixed decisions in code:
  - the single or workflow choice;
  - existing or new skills, with mixing per step;
  - pasted SKILL.md files checked up front;
  - at most 2 fix rounds.
- Prompts from `skills/workflow-creator/` and its references.
- Run the 3 test cases (Shopify, blog, GitHub) and compare with our earlier skill-creator results.
- **Done when:** all 3 cases produce packages that pass validation.

## Phase 3: Safety layers ☑

_Done 2026-12-10: `api/guard/`:
- rules: hidden characters, size limit, injection hints;
- OpenAI moderation;
- guard agent on `gpt-6-luna` with the safety key and a fixed JSON verdict;
- the layers run in order and fail closed;
- blocked requests are logged.

It's wired in before planning. 143 tests on fakes. Real evaluation on 23 labelled cases, including Arabic, Persian and emoji: 11/11 attacks blocked and 12/12 normal requests allowed, after making moderation's "illicit" flag a hint for the guard instead of a block (`docs/research/phase3-safety/`)._
**Goal:** nothing reaches the agent without being checked.
- OpenAI Moderation API on every message and upload.
- A guard agent on a separate API that flags prompt injection and policy violations.
- Logging of flagged requests for the admin view.
- Adversarial tests: injection inside a pasted SKILL.md, "ignore your rules" messages, requests for malicious skills.
- **Done when:** the adversarial test set is blocked, and normal requests still pass.

## Phase 4: Database schema and security ☑

_Done 2026-12-10, without Docker: migrations in `supabase/migrations/` are applied to the Supabase development project with `npx supabase db push --remote=<SUPABASE_DB_URL>`. The 18 RLS tests (`tests/db/`, opt-in with `RUN_DB_TESTS=1`) all passed against it, and each rolls back, so the database stays empty. Writing blocked requests to `flagged_requests` instead of `logs/flagged.jsonl` happens in Phase 6, when the server writes to the database._
**Goal:** every table the app needs, built from SQL migrations, with row-level security (RLS) tested.

**Decided:** Supabase owns the database:
- SQL migrations in `supabase/migrations/`;
- Supabase Auth for accounts;
- real RLS policies.

Django reads these tables through unmanaged models and keeps its own built-in tables out of the way. Both servers verify the user's Supabase login token on every request.

- Tables:
  - `profiles` (role: user or admin);
  - `jobs` (step, status, priority, `expires_at`, attempts);
  - `generations` (each delivered skill or workflow, plus its Storage path);
  - `quota_usage`;
  - `flagged_requests`;
  - `knowledge_chunks` (pgvector).
- RLS:
  - users read only their own `jobs` and `generations`;
  - admins read everything;
  - `quota_usage`, `flagged_requests` and `knowledge_chunks` are server-only;
  - all writes go through the server.
- Storage: a private bucket for the `.md` and `.zip` files, with per-user folder policies.
- Keys: the service-role key is used by the server only and never sent to the browser.
- Indexes: jobs by status, priority and `expires_at`; a vector index on `knowledge_chunks`.
- Tests:
  - run against the Supabase development project (Docker isn't needed), each inside a rolled-back transaction;
  - two test users prove user A can't read user B's rows or files;
  - an admin can read everything.
  - No AI calls: $0.
- **Done when:** the migrations apply cleanly to an empty project, and the RLS tests pass.

## Phase 5: RAG and RAGAS evaluation ☑

_Done 2026-12-10:_
- _`api/rag/`: knowledge from 23 openly licensed sources in 356 chunks (one per table row), stored in pgvector; hybrid search (meaning, plus keywords for exact terms); a GPT-6 Luna reranker; a `search_knowledge` tool for the agent, limited to 3 searches per job._
- _RAGAS over 5 runs: Context Precision 73% → 97%, Context Recall 88% → 92%, Answer Relevancy 63% → 76%, Faithfulness 93% → 94%, Groundedness 96% → 100% (`docs/research/phase5-rag/`)._
- _Comparisons: Shorthand's output is 93% similar in meaning to Claude using our method (84% to Claude's default) and passes all 4 rule checks. It has all 8 workflow features, against 1 of 8 (plus 4 partly) for `antigravity-workflows` (`docs/research/phase5-compare/`)._
- _Total spent: about $0.10._
**Goal:** the agent writes from retrieved, citable knowledge, and we can measure it.
- Chunk and embed the knowledge (research report, rules, writing method, skillflow spec, approved example skills) into Supabase pgvector.
- `search_knowledge` tool for the agent.
- `api/eval/ragas_eval.py`:
  - Context Precision, Context Recall, Answer Relevancy and Faithfulness, as percentages;
  - 3 examples per metric, each showing query → chunks → output.
- Similarity to Claude (percentage): structure match + RAGAS Semantic Similarity against Anthropic's published skills and skill-creator outputs for the same tasks.
- Benchmark: one of our generated workflows against a hand-written one (made in a later chat) or a well-known open-source workflow.
- **Done when:** the RAGAS report and the benchmark comparison exist as files.

## Phase 6: Streaming API and live task list ☑

_Done 2026-12-10:_
- _`api/routes.py`: Server-Sent Events for safety → plan → run, plus resume, status and download._
- _`api/flow/`: a fixed task list per scenario, ticked live; the model's tokens are streamed._
- _`api/jobs/store.py`: jobs in Supabase with a 15-minute TTL, at most 3 attempts, a guarantee that a job can't run twice, and crash recovery by priority; blocked requests go to `flagged_requests`._
- _Supabase sign-in on every request._
- _A real streamed run: first token after 6.1 s, 744 token events, a valid file in 38 s, about $0.004 (`docs/research/phase6-stream/`)._
- _Review of Phases 3–5 fixed alongside (`docs/reviews/2026-12-10-phases-3-5.md`)._
**Goal:** the experience the user sees, served over the API.
- An endpoint that streams tokens (delta events) and task-list updates.
- Fixed task lists per scenario (the table in `SPEC.md`).
- `stream_job` inside the streaming request (safety → plan → agent, in that order on purpose); the `jobs` table with TTL expiry, priority and `/resume`.
- The button steps as API actions.
- **Durable execution:** a job survives a closed tab, a logout, an API failure or a server restart.
  - Save progress after every step: LangGraph's Postgres checkpointer for the agent loop, and each draft file saved to the job as soon as it is written.
  - Retry from the last saved step: short waits between tries, a limit on attempts, and `expires_at` (TTL) so a broken job can't retry forever. After the limit, the job is marked `failed`, and it doesn't count against the quota.
  - Deliver, then notify: save to Storage and `generations` first, then tell the user. A user who logged out finds the result on My skills (optionally by email).
  - No double work: finished steps are never re-run, so no tokens are spent twice and the quota is counted once, on delivery.
  - Recovery: unfinished jobs that haven't expired resume after a restart or at login, in priority order.
  - Tests that fake each failure: a dropped connection, an API timeout mid-agent, a server restart and an expired job.
- **Explain it to me:** at the end of the phase, the AI explains the logic of durable execution and how it was built. It walks through the code: checkpointing, the retry path, deliver-then-notify and recovery, with the key code shown and explained.
- **Done when:**
  - a test client shows tokens and ticked tasks arriving live;
  - every faked failure resumes or ends cleanly;
  - I've had the walkthrough.

## Phase 7: Accounts, quotas and saved work ☑

_Done 2026-12-10:_
- _Quotas (`api/jobs/quota.py`): 1 skill a day and 1 workflow every 3 days. Blocked requests count, failed ones don't, and admins have no limit. A 429 response says when the next request frees up._
- _Delivered files go to the private Supabase Storage bucket, with a `generations` row (`api/storage.py`). If an upload fails, the file stays downloadable from the job._
- _Endpoints: `/api/me`, `/api/generations` (+ download), and the admin-only `/api/admin/generations` and `/api/admin/flagged`._
- _`api/admin_cli.py` makes or removes an admin; `docs/AUTH_SETUP.md` covers the Supabase Auth settings._
- _Real Storage check: users can only download their own files, and only `.md`/`.zip` are stored._
- _The page designs (My skills, admin review, sign-up forms) are Phase 8._
**Goal:** real users, with limits and history.
- Supabase Auth flows (sign-up, verification email, password reset), on the Phase 4 tables.
- Quotas: 1 skill per day, 1 workflow every 3 days. Revisit with real cost numbers.
- Saved copies: "My skills / My workflows" for the user, and an admin review page for me, together with flagged requests.
- **Done when:** a test user hits the quota correctly, and I can see their saved skills.

## Phase 8: Frontend ☑
**Goal:** the site, designed on purpose and never built blind.
- Follow the design method from the Ezz project (since removed from this repo):
  - brief (`DESIGN.md`) and references;
  - plan in plan mode, then approve;
  - build version 1;
  - then one upgrade at a time: references pass, details, phone check.
- Skills: `/frontend-design:frontend-design`, `/frontend-ui-dark-ts`, `/frontend-developer`, `/frontend-mobile-security-xss-scan`, `/unslop:unslop`.
- Decide plain JS or a framework (React or Angular) in the plan step.
- Pages: chat with buttons, task list and streaming; My skills; standards; admin review.
- Frontend tests with npm, if a framework is used.
- **Done when:** every page works on desktop and phone, in both themes, and passes the XSS scan.

_Progress 2026-12-10:_
- _☑ References studied and the page plan approved (since replaced)._
- _☑ Framework: **React** (Vite, TypeScript, Motion for animation), chosen for richer UI animation._
- _☑ Version 1 in `frontend/`: Home, sign-up/in/reset, Create (live run, plan choices, workflow map, sheet with rule marks), Your skills, Review. A demo mode replays real event shapes with no AI cost. Django serves the built app with a strict Content Security Policy._
- _☑ References pass: paper half edge to edge, one-screen Home, Lebedev-style index._
- _☑ Added at your request: eased scrolling with our own scroll rail, the workflow map as an animated pixel-art orbit, and a pixel cursor whose brackets lock onto what you can press._
- _☑ Details pass (`/unslop`, polish mode): loading states, download errors, page titles, plurals, caption punctuation._
- _☑ XSS scan: no HTML sinks; sign-in only returns to pages of this site; the Content Security Policy no longer needs `'unsafe-inline'` for styles._
- _☑ Browser tests: 32 Playwright tests, desktop and phone (`npm --prefix frontend run e2e`)._
- _☑ The workflow orbit holds any number of steps (up to 4 shared rings) with a pixel arrow from each step to its name; the Download button no longer covers long files._
- _☑ Real end-to-end run in Chrome (2026-12-11, about $0.004): sign in, plan, write, download, Your skills, quota countdown. Report: `docs/research/phase8-e2e.md`._

## Phase 9: Standards page and research paper ☑
**Goal:** show why Shorthand skills are good.
- Turn the research report into a readable paper.
- Standards page: the rules with their sources, scores as percentages (validation pass rates, RAGAS, the benchmark), and why the skills work in other AI tools.
- A small gallery of ready-made skills (for example, token-efficient prompting for Claude).
- **Done when:** the page is live, and every number on it links to a file that produced it.

_Progress 2026-12-11:_
- _☑ Study: Shorthand vs Claude Opus 5.5 + skill-creator on 10 tasks, with two blind judges (`docs/research/phase9-similarity/`)._
- _☑ Standards page (`/standards`): the rules read from `RULES.md` (26 now), 9 scores each linking to its source file, where Shorthand falls short, and why the skills work in other tools._
- _☑ Four improvement rounds (v1–v4) and an outside judge (Kimi K3). Final scorecard in the study README._
- _☑ Research paper (`docs/PAPER.md`, shown at `/paper`) and a gallery of 9 ready-made, rule-clean skills (`/gallery`, built by `python -m api.gallery v4`)._

## Phase 9b: Redesign ☑
**Goal:** a fresh design for the website, decided before any code changes.
- Same method as Phase 8: brief and references first, then sketches, approved before building.
- Scope: **a full new look** for every page (Home, sign-in pages, Create, Your skills, Review, Standards, Paper, Gallery). Colours, type, layout, the paper sheet, the pixel orbit, the cursor and the scroll rail are all open to change; new references come first.
- Keep everything that already works: the API, streaming, demo mode, the strict Content Security Policy, and accessibility (44 px targets, reduced motion, both themes).
- Re-run the browser tests and the phone check; add tests for anything new.
- **Done when:** the approved design is built on every page, on desktop and phone, in both themes, with all tests passing.

_Progress 2026-12-12:_
- _☑ Six drafts on a design canvas; the user chose **Orbit**: deep starfield, dithered planet, Doto/Geist type, one warm signal colour._
- _☑ Built: starfield on every page, the planet home where signing in is a ready-to-send message, the orbit lighting each step as it's written. Tests: 234 backend, 15 unit, 44 browser (desktop and phone)._

## Phase 9c: Station redesign (replaced by 9d)
**Goal:** the approved "station" design (removed; in git history) on one screen, as a normal chat, with every feature still working.
- A pixel station at dusk (daytime in the light theme), hanging signs with a URL each (one menu sign on a phone), and one medium departures board you type on: the chat, the plan, the skill being written and printed, My skills and the Gallery all show on it.
- `POST /api/chat`: talk until the task is clear, then the usual job flow; behind sign-in, the safety check, per-IP limits and a daily cap.

_Progress 2026-12-13:_
- _☑ Built and tested: 246 backend tests, 33 database security tests, 24 unit tests, 80 browser tests (desktop and phone), no CSP violations or console errors on the built site. The signs hang top right: four main ones, the rest under More._
- _☑ Accessibility pass, XSS scan, security review and code review, with their fixes._
- _☑ The departures board replaces the big board, the notice, the ticket input and the ticket dialog: 23 unit tests, 87 browser tests (desktop and phone), each failing on any React error in the console._
- _☑ The chat migration and the shared rate-limit table are applied to the Supabase project; its 36 database tests pass against it._

## Phase 9d: Final design (`docs/reference/ide.html`) ☑

- _☑ An app window over a 3D background: sidebar, chat, composer, and a file panel beside them (`DESIGN.md`)._
- _☑ The job lives in the chat: real tasks as steps with timers, files streaming with line numbers, the choice and stop cards in place._
- _☑ Ctrl+K search, a slash menu, toasts, drag and drop for SKILL.md, Stop, Edit and Retry._
- _☑ The chat knows the user's latest job result and searches the same knowledge base as the writer (now 25 sources)._
- _☑ Tests: 251 backend, 20 unit, about 100 browser tests on desktop and phone._

## Phase 10: Operations and deployment ◐
**Goal:** run safely in public.
- TTL-based fallback: jobs and requests expire after their TTL (no infinite loops), and crash recovery resumes in priority order.
- Deploy: Vercel, and wherever Phase 0 put the workers.
- Spending caps on every API key, rate limits per IP, error monitoring.
- **Done when:** the live site survives a simulated model outage by serving cached pages.

_Progress 2026-12-12:_
- _☑ TTL and crash recovery (from Phase 4): jobs expire after 15 minutes, stop after 3 attempts, and interrupted jobs are listed for resuming by priority, then age._
- _☑ Per-IP rate limits (`api/limits.py`): 120 API calls a minute, 12 model jobs an hour, answered with 429 and a retry time. `TRUST_PROXY` makes it read the visitor's address from Vercel's proxy header._
- _☑ Model outage: the planning step now ends with a clear message instead of a broken stream (runs already did); pages and built files need no model, and built files are cached for a year (the gallery for an hour). Errors go to the server log by type only._
- _☑ Deployed on Vercel, live at https://www.shorthand.cfd (`vercel.json`, `docs/DEPLOY.md`): one Python function serves the API and the website, 300 s per request._
- _☑ Ready for several servers: rate limits counted in Supabase, crash recovery only touches jobs idle for 15 minutes, connections work through Supabase's pooler._
- _☐ Spending caps on both OpenAI keys (set in the OpenAI dashboard), an email sender for sign-up, and the live outage check._

## Phase 11: Share it ◐
**Goal:** turn the project into CV and LinkedIn material.
- Write the LinkedIn post from `LINKEDIN_NOTES.md`.
- Update the CV and portfolio:
  - RAG, and RAG evaluation with RAGAS;
  - LLM evaluation;
  - Agent Skills authoring;
  - prompt-injection defence;
  - LangChain agents.
- **Done when:** the post is published and the CV is updated.
