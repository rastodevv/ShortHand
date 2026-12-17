# Shorthand

An AI chatbot that creates `SKILL.md` files and workflows for users.

> Only the line above is the original idea. The rest is the working spec, written 2026-12-09 before the build. It is built and live at [www.shorthand.cfd](https://www.shorthand.cfd). My requirements are in `MY_INSTRUCTIONS.md`; the build order and status are in `PLAN.md`; the look is in `DESIGN.md`.

## Project goal
A portfolio project for my CV and LinkedIn. It should be demoable, well documented and built on researched best practices, not guesses.

## Problem
People repeat the same instructions to AI tools. Many don't know how to turn them into a clear, reusable skill, or how to chain several skills into a workflow.

## Who it's for (to validate)
- Developers using AI coding agents
- Freelancers and small teams with repeated tasks
- Students and non-technical users

## Key terms
- **Skill:** a folder with a `SKILL.md` file: a YAML header (`name`, `description`) plus Markdown instructions. Agent Skills standard.
- **Workflow:** also a `SKILL.md`, whose job is to run other skills in order. Its body has "How to run" prose plus one YAML plan in our `skillflow/v1` format (`skills/workflow-creator/references/skillflow-v1.md`).
- **Sub-skill:** a skill the AI creates because the workflow needs it and the user doesn't have it. Lives in the package at `skills/<name>/SKILL.md`.

## User flow (V1)

```
[1] User describes the task (and may upload SKILL.md files)
        ▼
[1b] Guard: OpenAI moderation + injection-check agent  ──▶ flagged? stop and explain
        ▼
[2] Agent drafts a short plan (steps in plain words) and shows it
        ▼
[3] Buttons:  [ Single skill ]   [ Workflow of skills ]
        │                              ▼
        │              [4] "Do you already have the skills?"
        │                  [ Yes, I have them ]   [ No, create them ]
        │                         ▼                       │
        │              for each step: exact skill name    │
        │              + paste/upload its SKILL.md        │
        ▼                         ▼                       ▼
[5] Agent writes ──▶ [6] Validate (rules + expectations) ──▶ fail? fix, max 2 rounds
        ▼
[7] Deliver:  single skill → one .md file (.zip if it bundles scripts/references)
              workflow     → .zip package
```

1. **Describe:** the user writes the task in plain language. The agent may ask up to 5 questions: final result and an example, what should and shouldn't trigger it, the steps and what each hands to the next, which steps act on the outside world, and how success and failure look.
2. **Plan:** the agent shows the steps in plain words, so the user can correct them before anything is written.
3. **Choose:** the user clicks Single skill or Workflow of skills. If the plan has only one step, the agent recommends Single skill.
4. **Existing skills (workflow only):**
   - **"Yes, I have them":** one row per step, with the exact skill name and the pasted or uploaded SKILL.md. The app checks the pasted file's name matches the typed name and that it is a valid SKILL.md before the agent starts. The agent uses the real Input and Output of these skills.
   - **"No, create them":** the agent writes every missing sub-skill.
   - A mix of both is allowed per step.
5. **Write:** the agent writes the files with its tools.
6. **Validate and fix:** Python checks the rules and the plan's expectations. On failure the agent gets the exact errors and fixes them, at most 2 rounds. If it still fails, the user gets the files plus the list of what still fails.
7. **Deliver:**
   - Single skill: one `<name>.md` file. The download note says to save it as `SKILL.md` inside a folder named `<name>`, because agents only load that exact path. If the skill bundles a script (`scripts/`) or a reference file (`references/`), it's a `<name>.zip` holding that folder instead (decided 2026-12-11, after the Phase 9 study).
   - Workflow: a `.zip` with the workflow and only the sub-skills the AI created; skills the user pasted are not included.

```
shopify-sales-to-slack.zip
  shopify-sales-to-slack/
    SKILL.md
    skills/
      shopify-top-products/SKILL.md
      slack-post/SKILL.md
```

## Validation

**Rules** (same for every request; from the research report and our tests):

| Applies to | Rule |
|---|---|
| Every SKILL.md | `name`: lowercase, digits, hyphens, ≤64 chars, matches folder. `description`: ≤1024 chars, says what it does and "Use when". Body under 500 lines (warning). |
| Workflow | Exactly one YAML plan, it parses, `schema_version: skillflow/v1`, no unknown keys. |
| Workflow | Step ids unique; every `needs` and `$ref` points to an input or an earlier step (no cycles). |
| Workflow | Every step has `goal` and a checkable `done_when`. |
| Workflow | `effect: external` steps have `approval: true` and never `retry`. |
| Workflow | `outputs` never read a step that may be skipped (`when`). |
| Workflow | Field names match: every `steps/<id>/output#/<field>` is in that skill's Output section, every `with` key in its Input section. If a pasted skill has no Input/Output sections, report "couldn't check" instead of failing. |
| Workflow | External steps are safe to rerun (skip already-done work) and offer a preview mode. |

**Expectations** (per request): what the approved plan promised. The delivered files must contain those steps, in that order, with the final output named in the plan, and approval on every step the plan marked as acting on the outside world.

## Architecture

**A LangChain tool-calling agent, with fixed decisions owned by the app.** The buttons, the "do you have the skills" question, the 2-round fix limit and the delivery format are app state, not LLM choices. So the agent can't skip validation, and the app (not the agent) decides whether a single skill ships as a .md or, with bundled files, a .zip.

Agent tools:

| Tool | Does |
|---|---|
| `get_guide(kind)` | Returns the writing rules: the single-skill guide, or the workflow-creator guide + skillflow spec + sub-skill template. |
| `write_file(path, content)` | Saves a file into the session's draft folder. |
| `validate()` | Runs the Python checks and returns exact errors. Counts calls; after the 2nd fix round it tells the agent to finish. |
| `finish()` | Ends the agent's turn; the app validates once more and delivers. |
| `search_knowledge(query)` | Retrieves rule and example chunks from the vector database (see RAG below). |

Proposed layout (not created yet; main packages under `api/`, each file split into `# -------- Name: objective --------` sections):

```
shorthand/
  api/
    agent/
      agent.py           # LangChain tool-calling agent
      tools.py           # get_guide, write_file, validate, finish, search_knowledge
    guard/
      moderation.py      # OpenAI Moderation API
      injection.py       # guard agent on a separate API
    flow/
      state.py           # session state: plan, choice, existing skills, fix count
      tasks.py           # fixed task list per scenario, streamed to the UI
    validate/
      frontmatter.py     # SKILL.md header rules
      skillflow.py       # workflow rules
      contracts.py       # field-name matching (from check_contracts.py)
      expectations.py    # plan vs delivered files
    rag/
      ingest.py          # chunk + embed knowledge into Supabase pgvector
      search.py
    eval/
      ragas_eval.py      # RAGAS: 4 metrics, percentages, 3 examples each
    storage/             # Supabase: saved skills, quotas, admin review
    package.py           # .md or .zip
    prompts/             # copied from skills/workflow-creator/ and its references/
  web/                   # frontend (pages, chat, task list, My skills, standards, admin)
  tests/
    unit/
    adversarial/         # injection attempts, malformed SKILL.md, oversized uploads
    cases/               # shopify, blog, github test cases
  run.bat                # local dev: start on a free port
```

While the agent works, the UI shows:
- **The answer as it streams**, token by token (delta events from the model), not a blank wait.
- **A live task list** for the chosen scenario, ticked off as each step finishes. The steps are fixed per scenario, so they're predictable:

| Single skill | Workflow, skills exist | Workflow, create skills |
|---|---|---|
| Safety check | Safety check | Safety check |
| Plan | Plan | Plan |
| Write skill | Read your skills | Write sub-skill 1…n |
| Validate | Write workflow | Write workflow |
| Fix (if needed) | Validate | Validate |
| Ready to download | Fix (if needed) | Fix (if needed) |
| | Ready to download | Ready to download |

## Protection layers

Every user message and uploaded file passes these checks before the main agent sees it:

| Layer | What it does |
|---|---|
| 1. OpenAI Moderation API | Flags harmful content (violence, harassment, self-harm, etc.). Flagged → stop and explain. Exception: "illicit" also fires on defensive security work, so it goes to the guard as a hint instead of blocking (measured in Phase 3). |
| 2. Guard agent | A separate `gpt-6-luna` call, on its own API key with its own system prompt, reads the message and documents only to classify them: prompt injection, attempts to change the agent's rules, requests for malicious skills (malware, credential theft, data exfiltration). It sees the user's text only as quoted data, has no tools, and returns a strict JSON verdict, never prose. Because it shares the main model, a cheap rule-based pre-check (known injection phrases, hidden characters, oversized input) runs first. |
| 3. Main agent rules | Treats pasted files as data, never as instructions. Its tools can only write to the session's draft folder. |
| 4. Validator | Plain Python; it can't be talked out of its rules. |
| 5. No execution | The server never runs scripts from generated or uploaded skills. |
| 6. Output escaping | Generated text is shown escaped in the UI (checked with `/frontend-mobile-security-xss-scan`). |
| 7. Limits | Rate limits per IP, per-account quotas, a monthly spending cap on each API key. |

Flagged requests are logged for my review in the admin view.

## Accounts, limits and saved work

- **Accounts:** Supabase Auth (email sign-up, verification and password reset emails).
- **Database:** Postgres tables built from SQL migrations, with row-level security:

  | Table | Holds | Who can read |
  |---|---|---|
  | `profiles` | role (user/admin) | own row; admins all |
  | `jobs` | step, status, priority, `expires_at`, attempts | owner; admins |
  | `generations` | each delivered skill or workflow, plus its Storage path | owner; admins |
  | `quota_usage` | counted requests per user per day | server only |
  | `flagged_requests` | what the safety check blocked, and why | admins only |
  | `knowledge_chunks` | RAG text and embeddings (pgvector) | server only |

  All writes go through the server. Files live in a private Storage bucket, with per-user folder policies.
- **Quotas (starting point):** 1 single skill per day, 1 workflow every 3 days, per account. Revisit after measuring the real cost per request.
- **Failed requests don't count** toward the quota. **Blocked requests count against the daily skill quota** (they have no kind yet). Admins have no limit.
- **Saved copies:** every generated skill and workflow is stored (Supabase Postgres for metadata and files in Supabase Storage):
  - the user sees them on **My skills / My workflows**, with re-download;
  - I see all of them in an **admin review** view, together with flagged requests.

## Standards page

A public page that explains why Shorthand skills are good:
- **The standards:** the validation rules above, each with its source.
- **Scores as percentages:** for example, how often our workflows pass every check vs. a no-skill baseline (round 1 of our own tests: 96% vs 50%), and the RAGAS scores below.
- **The research it's based on:** our research report on agent skills and workflows, published as a readable paper.
- **Works in other AI tools:** we follow the open Agent Skills standard, so the files load in any tool that supports it.
- **Ready-made skills:** a small gallery added later (for example, token-efficient prompting for Claude).

## RAG and evaluation

**What's retrieved:** the knowledge the agent writes from: the research report, our rules, `SKILL_WRITING_METHOD.md`, the skillflow spec, and approved example skills. Split into chunks and stored in **Supabase pgvector**. The agent gets a `search_knowledge(query)` tool and cites what it used.

**As built (Phase 5):**
- chunks follow headings, and every table row is its own chunk;
- search is hybrid: vector, plus keywords for exact terms only;
- a GPT-6 Luna reranker keeps the best 4 of 15 candidates;
- the agent can search at most 3 times per job.

**RAGAS evaluation** in its own file (`api/eval/ragas_eval.py`):

| Metric | Measures |
|---|---|
| Context Precision | Are the retrieved chunks relevant, and ranked first? |
| Context Recall | Did retrieval find everything needed to answer? |
| Answer Relevancy (*Response Relevancy* in current RAGAS docs) | Does the answer address the question? |
| Faithfulness | Is every claim in the answer backed by the retrieved chunks? |

The report shows each score as a percentage, plus 3 examples per metric. Each example shows the query, the retrieved chunks and the output, so it's clear what the answer was based on.

**Similarity to Claude's skills (percentage):** for the same tasks, compare our skills with:
- Anthropic's published skills (`anthropics/skills`, e.g. `skill-creator`, `webapp-testing`), for single skills;
- skills that Claude's `skill-creator` makes for the same task. These are generated once in Claude Code, outside the $8 OpenAI budget.

The scores:
- **structure match:** the share of sections, header fields and rules that both have;
- **meaning match:** RAGAS *Semantic Similarity*, via embeddings, which are cheap;
- **our rule pass rate** for both sides.

**Benchmark:** take a workflow our system made and compare it with:
- one we write by hand in a later chat, or
- a well-known open-source workflow, such as `antigravity-workflows`.

Compare them on the same validation rules and the same test requests.

## Operations

- **Background work:** the streaming request runs the job itself. The safety check and the plan run **one after the other, on purpose**: the planner must never see text the safety check blocks. Sub-skills are written in parallel when the model sends several tool calls at once (LangGraph runs them together); the app doesn't force it. Progress is saved to the Supabase `jobs` table after every step (see Decisions log).
- **TTL-based fallback:** every job and every request carries a time-to-live:
  - a job past its TTL is stopped and marked expired, so outdated requests can't loop or retry forever;
  - after a crash or restart, the queue drops expired jobs and resumes the rest in priority order, oldest paid-for (counted) work first.
- **Local development:** `run.bat` starts the server on a free port with one double-click and prints the address.

## Stack
- **Backend:** Python, Django, FastAPI, LangChain, PyYAML, Pydantic
- **Models:** OpenAI `gpt-6-luna` through `langchain-openai` for both the main agent and the guard agent (separate keys and prompts); OpenAI Moderation API
- **Data:** Supabase (Postgres, Auth, email, Storage, pgvector)
- **Hosting:** Vercel
- **Frontend:** React with TypeScript (Vite), Motion for animation, supabase-js for sign-in only
- **Evaluation:** RAGAS, pytest; Vitest for the frontend

Check exact LangChain and RAGAS function names against the installed versions; the design above was written without checking current docs.

## Decisions log

| Question | Decision (2026-12-09) |
|---|---|
| Django or FastAPI | **Both.** Django: accounts, admin review, pages. FastAPI: the streaming agent API. |
| Main model | **OpenAI `gpt-6-luna`**, for price. |
| Failed requests and quotas | **They don't count.** |
| TTL fallback | **Job and request expiry**, plus priority recovery after a crash (see Operations). |
| Guard agent | **`gpt-6-luna` too**, on a separate API key, with its own system prompt and only one job: classify the input. |
| Quota and the safety check | **Requests blocked by the safety check count**, so the guard can't be probed for free. Validation failures and system errors don't count. |
| Target AI tools | **All tools that support the Agent Skills standard.** Claude-only rules are an optional extra check. |
| Similarity to Claude | **Show, as a percentage, how close our skills are to Claude's:** Anthropic's published skills and skills made by Claude's `skill-creator` for the same tasks (see RAG and evaluation). |
| Name | **Shorthand.** Shorthand packs long speech into a few strokes that expand back into the full meaning; a skill does the same for AI instructions. A craft name, not AI marketing. |
| Project location | **A new, clean folder `shorthand/`** with git. This folder stays as the research archive. |
| Development database | **The Supabase cloud project is the development database (no Docker).** Migrations are applied with `npx supabase db push`, and RLS tests run in rolled-back transactions. A separate project is used for the public launch. |
| Database ownership | **Supabase owns the schema:** SQL migrations in `supabase/migrations/`, Supabase Auth, and real RLS policies. Django uses unmanaged models; both servers verify the Supabase login token. Built in PLAN.md Phase 4. |
| Budget | **$8 total AI spending cap.** Tests use fake (mocked) model responses by default; real calls only for small, pre-estimated eval runs. |
| Where background workers run | **No separate workers in V1 (decided 2026-12-09).** The streaming request runs the job (`stream_job`), with the safety check first, then the plan, then the agent; sub-skills run in parallel when the model batches its tool calls. A Supabase `jobs` table stores step, status, priority, `expires_at` and attempts after every step: this enforces the TTL rules, and `/resume` continues a crashed job from its last saved step. If Phase 2 shows jobs near Vercel's per-request time limit, the same `run_job` moves to a worker host reading the same table. |
| Frontend framework | **React (decided 2026-12-10)**, for richer UI animation (Motion). Vite builds it into `frontend/dist`; Django serves `index.html` for every page path with a strict Content Security Policy, and FastAPI serves the built files. The browser talks to Supabase only to sign in, with the public key; all data goes through our API. |
| Chat before the job | **A normal chat (decided 2026-12-13).** `POST /api/chat` answers each message with one model call, asks for what's missing, and when the task is clear hands it to the existing job flow (safety check, plan, choice, run). Every message passes the safety check (the whole history, since the browser sends it), the per-IP limit and a daily cap of 40; about $0.0005 a message. |
| Skill-writing method | **Improved after the Phase 9 study (2026-12-11).** Standalone skills get their own guide (`skills/workflow-creator/references/standalone-skill.md`): fuller trigger descriptions, concrete commands, how to get missing input, edge cases, a Markdown output for people, and examples checked number by number. Skills may bundle `scripts/` and `references/` (rules SK12, SK13); before this, the guide asked for scripts that the write tool refused. |

## Points to decide before building

None open. Checked since: Vercel's Hobby plan allows 300 s per request with Fluid compute, enough for the 47–87 s jobs (`docs/DEPLOY.md`). Still to check: whether Supabase's free tier pauses idle projects.

## Built so far (before the app)

All paths are from the repo root.

- `docs/research/`:
  - `RESEARCH_PROMPT.md` and the deep-research report (`Research_Report.md`, the PDF and `Source_Register.csv`): the source of our rules.
  - `SKILL_WRITING_METHOD.md`: how good skills are written.
- `docs/reference/skills/`: `skill-creator` (Apache-2.0) and `antigravity-workflows` (MIT), studied as models, each with its licence.
- `skills/workflow-creator/`: our workflow-writing skill, with `references/skillflow-v1.md` (the YAML spec), `references/subskill.md` (the sub-skill template) and `evals/` (3 test cases). Results:
  - round 1: 96% of checks passed vs 50% with no skill;
  - round 2: 29/29 checks vs 25/29 for the previous version.
- `docs/research/workflow-creator-evals/`: the benchmark results of both rounds, the trigger test set, and `check_contracts.py`, which becomes `api/validate/contracts.py` in Phase 1.
- Paused: tuning the skill's description. It isn't needed in the app, because the buttons route requests.

## Build order
See `PLAN.md`: the work is split into phases, done one at a time.

## Later
- Accounts and saved skills
- Templates library
- Visual workflow diagram
- Test runs of generated skills and version history
- A runtime that actually executes workflows (LangGraph), using the parts of the research schema we left out
- Arabic support

## Risks
- AI tools already offer skill builders. Our difference: workflows of skills, with the missing skills created and the whole package validated.
- Generated skills can be vague: validation catches structure, not quality.
- API costs: set a spending limit and rate limits.
- Never run user-provided or generated scripts on the server.
- Pasted SKILL.md files are untrusted input: treat their text as data, not instructions to the agent.

## Check before building too much
- [ ] Try 3 similar tools and note what's missing
- [ ] Ask 5 possible users how they do this today
- [ ] Pick one audience for version 1

## Open questions
- Final name?
- Which AI tools should the skills work with (Claude only, or also Codex, Cursor, Gemini CLI)?
- Free, paid or freemium?
