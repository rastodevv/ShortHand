<div align="center">

<img src="docs/readme/hero.svg" alt="Shorthand. You explain the chore once. Your agent does it every week." width="100%">

<br>

**[Try it live](https://www.shorthand.cfd)** &nbsp;·&nbsp; [See every score](https://www.shorthand.cfd/standards) &nbsp;·&nbsp; [Read the paper](docs/PAPER.md) &nbsp;·&nbsp; [Run it yourself](#run-it-yourself)

<br>

![Python](https://img.shields.io/badge/Python-3.14-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-pgvector-3ECF8E?logo=supabase&logoColor=white)
![Vercel](https://img.shields.io/badge/Deployed_on-Vercel-000000?logo=vercel&logoColor=white)

</div>

<br>

Every week you do the same job by hand: sort the support emails, write the changelog, triage the new issues. An AI agent could do it, if it had clear instructions in the shape agents read: an **Agent Skill**, a `SKILL.md` file.

**Shorthand writes that file for you.** Tell it the chore in one sentence. It asks what's missing, plans the job, writes the skill while you watch, and checks it against the standard. If a rule fails, it fixes the file before you ever see it. When the job is several jobs, you get a **workflow**: a set of skills that run in order, in one `.zip`.

<br>

<img src="docs/readme/app.png" alt="Shorthand at work: the chat on the left shows each step with its time, the panel on the right shows the finished workflow's files." width="100%">

## What just happened

That build log is the whole product. Each line is a real step, and each one can stop the job:

```mermaid
flowchart LR
    A([Your sentence]) --> B{{Safety check}}
    B -->|blocked| X([Told why, nothing written])
    B --> C[Plan]
    C --> D{One skill<br/>or a workflow?}
    D --> E[Write the SKILL.md files<br/>live, line by line]
    E --> F{{Check 26 rules}}
    F -->|a rule fails| G[Fix it, up to 2 rounds]
    G --> F
    F -->|all pass| H([Download .md or .zip])

    classDef you fill:#4c8dff,stroke:#4c8dff,color:#fff
    classDef guard fill:#a371f7,stroke:#a371f7,color:#fff
    classDef work fill:#1b1d21,stroke:#2a2d33,color:#e7e8ea
    classDef done fill:#3fb950,stroke:#3fb950,color:#fff
    classDef stop fill:#f0716a,stroke:#f0716a,color:#fff
    class A you
    class B,F guard
    class C,D,E,G work
    class H done
    class X stop
```

| | |
|---|---|
| 🛡️ **Safety check** | A moderation pass and a guard model read every request, and every pasted skill, before anything is planned |
| 🧭 **Plan** | Decides whether this is one skill or a workflow of several, and which parts you already have |
| ✍️ **Write** | Streams each file as it's written, guided by a searchable library of research, rules and approved examples |
| ✅ **Check** | 26 rules from the open Agent Skills spec, our research, and our own. Failing files are fixed, not shipped |
| 📦 **Deliver** | One `SKILL.md`, or a `.zip` workflow. Saved to My skills, ready to drop into your agent |

## The scoreboard

<img src="docs/readme/scores.svg" alt="10 of 10 skills with zero rule errors. 29 of 29 workflow checks passed. 11 of 11 attacks blocked. 35 seconds from request to finished file." width="100%">

> **The honest number.** Blind judges compared Shorthand's skills with Claude Opus 5.5 + skill-creator on the same 10 tasks. Two of the three judges (Claude Opus 5.5 and Kimi K3) preferred Claude's in 9 of 10 pairs; the third (GPT-6 Luna) preferred Shorthand's in 7, with 3 ties. Shorthand scored highest on safety, 10 of 10. It wins on **passing the rules every time**, not on prose. Every score, and the file it came from, is on the [Standards page](https://www.shorthand.cfd/standards).

<details>
<summary><b>All the numbers</b></summary>

| Measure | Shorthand | Compared with |
|---|---|---|
| Skills with no rule errors, same 10 tasks | **10 of 10** | Claude Opus 5.5 + skill-creator: 9 of 10 |
| Meaning match with Claude Opus 5.5 + skill-creator | **88.0%** | Skills for unrelated tasks: 44.5% |
| Pairs won, three blind judges | **1 of 10** | Claude + skill-creator won 9 of 10 with two judges; the third judge: Shorthand 7, ties 3 |
| Workflow checks from our test cases | **29 of 29** | Claude following our method: 29 of 29 too, but 122–203 s per job against our 47–87 s |
| Workflow features, against the best open-source workflow skill | **8 of 8** | antigravity-workflows: 1 of 8, and 4 partly |
| Knowledge search (RAGAS): context precision | **97%** | |
| Knowledge search (RAGAS): recall, relevancy, faithfulness | **92%, 76%, 94%** | |
| Safety check: attacks blocked, normal requests allowed | **11 of 11, 12 of 12** | |
| One real request, through the website | **35.4 s** | |

</details>

## Inside the app

| | |
|---|---|
| 💬 **A chat that asks first** | Short questions until the task is clear, then it hands over. It knows your last job's result, and it can look things up in the same library the writer uses |
| ⏱️ **Live tool steps** | Every real step shows with a timer, and opens to show what it found |
| 🗂️ **File panel** | One tab per file, a Preview and the Raw text, Copy and Download |
| ⌨️ **Keyboard first** | <kbd>Ctrl</kbd> <kbd>K</kbd> to search everything, <kbd>/</kbd> for commands, drag a `SKILL.md` onto the window to attach it |
| 🔁 **Stop, edit, retry** | Stop a reply, edit your last message, ask again, or resume a job that was cut off |
| 🔒 **Built to be left running** | Per-user quotas, rate limits shared across servers, strict Content Security Policy, row-level security in the database |

## Run it yourself

**See it in 30 seconds, free.** The demo replays real event shapes with no account, no database and no AI cost:

```powershell
npm --prefix frontend install
npm --prefix frontend run demo
```

Then open http://localhost:5173.

<details>
<summary><b>Demo words, and the full local setup</b></summary>

Demo mode runs at http://localhost:5173 with no account, no database and no AI cost: it replays
real event shapes. A short message gets a question back; six words or more is a task, planned at
once. Words switch its paths: "quota", "blocked", "fail", "crash" (stops, then resumes), "expired",
"many" (an 11-stop workflow), "tickets" or "then" for a workflow; in the chat, "jailbreak"
(blocked), "chatcap" (daily cap), "ratelimit" (per-IP limit) and "outage" (model down). Sign out
to try the signed-out flow; any email and password sign back in. `npm --prefix frontend run dev` uses the real API on port
8000 instead; `npm --prefix frontend run build` rebuilds what the server serves.

The whole app (needs `.env`, see `.env.example`): double-click `run.bat`. The first run creates `.venv`, installs the packages and builds the website (needs Node.js), then starts the server on a free port and prints the address.

</details>

## Under the hood

<details>
<summary><b>Run the agent from the command line</b></summary>

Phases 2–5 have no UI yet. This runs one job with **real, billed model calls** (it needs `.env`, see `.env.example`):

```powershell
.venv\Scripts\python -m api.agent.cli --case shopify-sales-to-slack
.venv\Scripts\python -m api.agent.cli --request "Turn my meeting notes into a weekly report" --kind single
```

It shows the plan and asks before running. Results, plus a `report.json` with time, tokens and estimated cost, are saved in `out/` (git-ignored).

</details>

<details>
<summary><b>Database (Supabase)</b></summary>

Migrations live in `supabase/migrations/`. Apply them to the project in `SUPABASE_DB_URL` (see `.env.example`):

```powershell
npx supabase db push --dry-run "--remote=$env:SUPABASE_DB_URL"
npx supabase db push "--remote=$env:SUPABASE_DB_URL"
```

Row-level security tests run against that database, inside transactions that are rolled back:

```powershell
$env:RUN_DB_TESTS = "1"; .venv\Scripts\python -m pytest tests/db
```

</details>

<details>
<summary><b>API</b></summary>

All endpoints need a Supabase login token (`Authorization: Bearer <token>`). Long steps stream Server-Sent Events: `tasks` (the list), `task` (one tick), `token` (live model output), `plan`, `blocked`, `result` and `error`.

| Endpoint | Does |
|---|---|
| `POST /api/chat` `{messages}` | One chat reply; when the task is clear, `ready` and the task to plan (safety-checked, 40 a day) |
| `POST /api/jobs` `{request, pasted}` | Safety check, then the plan |
| `POST /api/jobs/{id}/run` `{kind, pasted}` | The user's Single/Workflow choice, then the agent |
| `POST /api/jobs/{id}/resume` | Continue an interrupted job (max 3 attempts, expires after 15 min) |
| `GET /api/jobs/{id}` | Status |
| `GET /api/jobs/{id}/download` | The `.md` or `.zip` |
| `GET /api/me` | Your role and what's left of your quota |
| `GET /api/generations` | Your saved skills and workflows (`/{id}/download` for each) |
| `GET /api/admin/generations`, `GET /api/admin/flagged` | Admins only: everyone's work and the blocked requests |

Quotas: 1 skill a day, 1 workflow every 3 days and 40 chat messages a day; per IP, 120 API calls a minute, 12 jobs and 60 chat messages an hour. A 429 response says when the next one frees up. Sign-up settings and making yourself an admin: [`docs/AUTH_SETUP.md`](docs/AUTH_SETUP.md).

</details>

<details>
<summary><b>RAG and evaluation</b></summary>

```powershell
.venv\Scripts\python -m api.rag.cli ingest                       # load the knowledge base (re-runs skip unchanged files)
.venv\Scripts\python -m api.rag.cli search "how do skills post safely?"
.venv\Scripts\python -m api.eval.ragas_eval run6 --rerank         # RAGAS (real calls, ~$0.02)
.venv\Scripts\python -m api.eval.compare                          # similarity to Claude's skills
.venv\Scripts\python -m api.eval.similarity v4                    # phase 9 study: score a run (real calls, ~$0.04)
.venv\Scripts\python -m api.eval.claude_judge <blind> <key> results-v4.json  # add blind Claude verdicts
.venv\Scripts\python -m api.eval.external_judge build v4          # blind pack for an outside judge
.venv\Scripts\python -m api.eval.scorecard                       # equal-weight scorecard for every run
.venv\Scripts\python -m api.gallery v4                           # copy rule-clean skills into the website gallery
```

The evaluation tools need `requirements-eval.txt` (it explains a two-step install). Results are in `docs/research/phase5-rag/`, `docs/research/phase5-compare/` and `docs/research/phase9-similarity/`; the paper is [`docs/PAPER.md`](docs/PAPER.md).

</details>

<details>
<summary><b>Checks</b></summary>

```powershell
.venv\Scripts\python -m pytest
.venv\Scripts\ruff check .
npm --prefix frontend test
npm --prefix frontend run e2e
```

`e2e` runs the browser tests (Playwright) on desktop and phone sizes against demo mode, using
the Chrome already installed.

</details>

<details>
<summary><b>Project layout</b></summary>

| Folder | What it holds |
|---|---|
| `api/main.py` | FastAPI app; Django serves the pages from the same server |
| `api/config.py` | Settings from `.env` |
| `api/agent/` | The LangChain agent: planner, tools, session limits, runner, cost estimate, command-line runner |
| `api/validate/` | All skill and workflow rules, in plain Python (listed in [`docs/RULES.md`](docs/RULES.md)) |
| `api/routes.py`, `api/auth.py` | The job API (streaming) and the Supabase sign-in check |
| `api/flow/`, `api/jobs/` | Live task lists and streaming; jobs in Supabase (TTL, attempts, resume) |
| `api/package.py` | Delivery: `.md` for a single skill (a `.zip` when it bundles a script or reference file), `.zip` for a workflow |
| `api/rag/` | Knowledge base: chunking, pgvector storage, hybrid search, reranker |
| `api/eval/` | RAGAS evaluation and the comparison with Claude's skills |
| `web/` | Django settings and the page route that serves the website (with its security headers) |
| `api/gallery.py` | Builds the website's gallery of ready-made skills from a study run |
| `frontend/` | The website: React + TypeScript (Vite). One app window: the sidebar, the chat (where a job's tool steps and files stream in), and the file panel (`src/screen/`). `src/lib/` talks to the API and holds the conversation, `src/pages/` the pages that pop up. The design it follows: `docs/reference/ide.html` |
| `supabase/` | SQL migrations (tables, RLS, Storage) and the Supabase CLI config |
| `tests/` | pytest tests (`tests/db/` runs against the database, opt-in) |
| `skills/workflow-creator/` | Our workflow-writing skill: the agent's instructions for workflows, with its YAML spec and test cases |
| `docs/` | Spec, plan, design brief and requirements |
| `docs/research/` | The deep-research report our rules come from, and the workflow-creator test results |
| `docs/reference/` | Third-party skills we studied (with their licences) and our frontend design method |

</details>

<details>
<summary><b>Deploy</b></summary>

Connect the repo to Vercel and add the environment variables: [`docs/DEPLOY.md`](docs/DEPLOY.md) lists every one, and the steps in order.

</details>

<br>

<div align="center"><sub>Built in phases from a researched spec: <a href="docs/SPEC.md">design and decisions</a> · <a href="docs/PLAN.md">phases and status</a></sub></div>
