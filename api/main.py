"""Shorthand server: FastAPI serves the API, Django serves the pages, in one ASGI app."""

import os

import api.config  # noqa: E402, F401  (loads .env before Django reads its settings)

# -------- Django setup: must run before Django's ASGI app is created --------
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "web.settings")

from django.core.asgi import get_asgi_application  # noqa: E402
from fastapi import FastAPI  # noqa: E402

django_app = get_asgi_application()

# -------- API routes: everything under /api --------
app = FastAPI(title="Shorthand API")


@app.get("/api/health")
def health():
    return {"status": "ok"}


# -------- Pages: every other path goes to Django --------
# Mounted last, so the /api routes above take priority.
app.mount("/", django_app)
