"""Shorthand server: FastAPI serves the API, Django serves the pages, in one ASGI app."""

import os

import api.config  # noqa: E402, F401  (loads .env before Django reads its settings)

# -------- Django setup: must run before Django's ASGI app is created --------
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "web.settings")

from contextlib import asynccontextmanager  # noqa: E402
from pathlib import Path  # noqa: E402

from django.core.asgi import get_asgi_application  # noqa: E402
from fastapi import FastAPI  # noqa: E402
from fastapi.staticfiles import StaticFiles  # noqa: E402

from api.routes import open_store, router  # noqa: E402

django_app = get_asgi_application()


# -------- Startup: recover jobs a crash left running (TTL + priority rules) --------
@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        with open_store() as store:
            interrupted = store.recover_after_crash()
        print(f"Recovered {len(interrupted)} interrupted job(s); they can be resumed.")
    except RuntimeError:  # no database configured (e.g. a fresh checkout): nothing to recover
        pass
    yield


# -------- API routes: everything under /api --------
app = FastAPI(title="Shorthand API", lifespan=lifespan)
app.include_router(router)


@app.get("/api/health")
def health():
    return {"status": "ok"}


# -------- Pages: the built website's files, then every other path goes to Django --------
# Mounted last, so the /api routes above take priority.
DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"
for folder in ("assets", "gallery"):  # built files, and the gallery's ready-made skills
    if (DIST / folder).exists():
        app.mount(f"/{folder}", StaticFiles(directory=DIST / folder), name=folder)
app.mount("/", django_app)
