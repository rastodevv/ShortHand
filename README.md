# Shorthand

A chatbot that writes Agent Skills (`SKILL.md`) and workflows that chain several skills.
Built in phases from a researched spec. Start with [`docs/SPEC.md`](docs/SPEC.md) (design and decisions) and [`docs/PLAN.md`](docs/PLAN.md) (phases and status).

## Run locally

Double-click `run.bat`. The first run creates `.venv` and installs the packages; it then starts
the server on a free port and prints the address.

## Checks

```powershell
.venv\Scripts\python -m pytest
.venv\Scripts\ruff check .
```

## Layout

| Folder | What it holds |
|---|---|
| `api/` | FastAPI app (`main.py`), `validate/` (all skill and workflow rules, plain Python) and `package.py` (`.md` / `.zip` delivery) |
| `web/` | Django settings, page routes and templates |
| `tests/` | pytest tests |
| `skills/workflow-creator/` | Our workflow-writing skill: the agent's instructions for workflows, with its YAML spec and test cases |
| `docs/` | Spec, plan, design brief and requirements |
| `docs/research/` | The deep-research report our rules come from, and the workflow-creator test results |
| `docs/reference/` | Third-party skills we studied (with their licences) and our frontend design method |
