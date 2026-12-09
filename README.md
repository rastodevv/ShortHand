# Shorthand

A chatbot that writes Agent Skills (`SKILL.md`) and workflows that chain several skills.
Planning documents (spec, phases, design, decisions) are in `../skillforge-temp/`.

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
| `api/` | FastAPI app (`main.py`) and, in later phases, the main packages |
| `web/` | Django settings, page routes and templates |
| `tests/` | pytest tests |
