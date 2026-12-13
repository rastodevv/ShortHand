# Shorthand

A chatbot that writes Agent Skills (`SKILL.md`) and workflows that chain several skills.
Built in phases from a researched spec. Start with [`docs/SPEC.md`](docs/SPEC.md) (design and decisions) and [`docs/PLAN.md`](docs/PLAN.md) (phases and status).

## Run locally

Double-click `run.bat`. The first run creates `.venv`, installs the packages and builds the
website (needs Node.js); it then starts the server on a free port and prints the address.

Working on the website (`frontend/`, React):

```powershell
npm --prefix frontend run demo
```

Demo mode runs at http://localhost:5173 with no account, no database and no AI cost: it replays
real event shapes. A short message gets a question back; six words or more is a task, planned at
once. Words switch its paths: "quota", "blocked", "fail", "crash" (stops, then resumes), "expired",
"many" (an 11-stop workflow), "tickets" or "then" for a workflow; in the chat, "jailbreak"
(blocked), "chatcap" (daily cap), "ratelimit" (per-IP limit) and "outage" (model down). Sign out
to try the signed-out flow; any email and password sign back in. `npm --prefix frontend run dev` uses the real API on port
8000 instead; `npm --prefix frontend run build` rebuilds what the server serves.

## Run the agent from the command line

Phases 2–5 have no UI yet. This runs one job with **real, billed model calls** (it needs `.env`, see `.env.example`):

```powershell
.venv\Scripts\python -m api.agent.cli --case shopify-sales-to-slack
.venv\Scripts\python -m api.agent.cli --request "Turn my meeting notes into a weekly report" --kind single
```

It shows the plan and asks before running. Results, plus a `report.json` with time, tokens and estimated cost, are saved in `out/` (git-ignored).

## Database (Supabase)

Migrations live in `supabase/migrations/`. Apply them to the project in `SUPABASE_DB_URL` (see `.env.example`):

```powershell
npx supabase db push --dry-run "--remote=$env:SUPABASE_DB_URL"
npx supabase db push "--remote=$env:SUPABASE_DB_URL"
```

Row-level security tests run against that database, inside transactions that are rolled back:

```powershell
$env:RUN_DB_TESTS = "1"; .venv\Scripts\python -m pytest tests/db
```

## API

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

## RAG and evaluation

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

## Checks

```powershell
.venv\Scripts\python -m pytest
.venv\Scripts\ruff check .
npm --prefix frontend test
npm --prefix frontend run e2e
```

`e2e` runs the browser tests (Playwright) on desktop and phone sizes against demo mode, using
the Chrome already installed.

## Layout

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
| `frontend/` | The website: React + TypeScript (Vite). One screen: the chat over a drawn landscape on the left, the paper on the right, where the checklist, the skill as it is written, and opened skills show (`src/screen/`). `src/lib/` talks to the API and holds the conversation, `src/pages/` the pages that pop up over the screen. The design it follows: `docs/reference/mix.html` |
| `supabase/` | SQL migrations (tables, RLS, Storage) and the Supabase CLI config |
| `tests/` | pytest tests (`tests/db/` runs against the database, opt-in) |
| `skills/workflow-creator/` | Our workflow-writing skill: the agent's instructions for workflows, with its YAML spec and test cases |
| `docs/` | Spec, plan, design brief and requirements |
| `docs/research/` | The deep-research report our rules come from, and the workflow-creator test results |
| `docs/reference/` | Third-party skills we studied (with their licences) and our frontend design method |
