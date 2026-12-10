# Shorthand

A chatbot that writes Agent Skills (`SKILL.md`) and workflows that chain several skills.
Built in phases from a researched spec. Start with [`docs/SPEC.md`](docs/SPEC.md) (design and decisions) and [`docs/PLAN.md`](docs/PLAN.md) (phases and status).

## Run locally

Double-click `run.bat`. The first run creates `.venv` and installs the packages; it then starts
the server on a free port and prints the address.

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

## RAG and evaluation

```powershell
.venv\Scripts\python -m api.rag.cli ingest                       # load the knowledge base (re-runs skip unchanged files)
.venv\Scripts\python -m api.rag.cli search "how do skills post safely?"
.venv\Scripts\python -m api.eval.ragas_eval run6 --rerank         # RAGAS (real calls, ~$0.02)
.venv\Scripts\python -m api.eval.compare                          # similarity to Claude's skills
```

The evaluation tools need `requirements-eval.txt` (it explains a two-step install). Results are in `docs/research/phase5-rag/` and `docs/research/phase5-compare/`.

## Checks

```powershell
.venv\Scripts\python -m pytest
.venv\Scripts\ruff check .
```

## Layout

| Folder | What it holds |
|---|---|
| `api/main.py` | FastAPI app; Django serves the pages from the same server |
| `api/config.py` | Settings from `.env` |
| `api/agent/` | The LangChain agent: planner, tools, session limits, runner, cost estimate, command-line runner |
| `api/validate/` | All skill and workflow rules, in plain Python (listed in [`docs/RULES.md`](docs/RULES.md)) |
| `api/package.py` | Delivery: `.md` for a single skill, `.zip` for a workflow |
| `api/rag/` | Knowledge base: chunking, pgvector storage, hybrid search, reranker |
| `api/eval/` | RAGAS evaluation and the comparison with Claude's skills |
| `web/` | Django settings, page routes and templates |
| `supabase/` | SQL migrations (tables, RLS, Storage) and the Supabase CLI config |
| `tests/` | pytest tests (`tests/db/` runs against the database, opt-in) |
| `skills/workflow-creator/` | Our workflow-writing skill: the agent's instructions for workflows, with its YAML spec and test cases |
| `docs/` | Spec, plan, design brief and requirements |
| `docs/research/` | The deep-research report our rules come from, and the workflow-creator test results |
| `docs/reference/` | Third-party skills we studied (with their licences) and our frontend design method |
