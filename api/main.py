"""Shorthand server: FastAPI serves the API, Django serves the pages, in one ASGI app."""

import logging
import os

import api.config  # noqa: E402, F401  (loads .env before Django reads its settings)

# -------- Django setup: must run before Django's ASGI app is created --------
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "web.settings")

from contextlib import asynccontextmanager  # noqa: E402
from pathlib import Path  # noqa: E402

from django.core.asgi import get_asgi_application  # noqa: E402
from fastapi import FastAPI, Response  # noqa: E402
from fastapi.staticfiles import StaticFiles  # noqa: E402
from starlette.exceptions import HTTPException  # noqa: E402  (what StaticFiles raises)

from api.limits import rate_limit  # noqa: E402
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
    except Exception as error:  # noqa: BLE001  the database is away: still serve the pages
        logging.getLogger(__name__).error("crash recovery skipped: %s", type(error).__name__)
    yield


# -------- API routes: everything under /api --------
app = FastAPI(title="Shorthand API", lifespan=lifespan)
app.middleware("http")(rate_limit)
app.include_router(router)


@app.get("/api/health")
def health():
    return {"status": "ok"}


# -------- Pages: the built website's files, then every other path goes to Django --------
# Mounted last, so the /api routes above take priority.
DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"


class Cached(StaticFiles):
    """Static files with a cache time, so browsers and the CDN keep the site without us."""

    def __init__(self, seconds: int, pages: bool = False, **kwargs):
        super().__init__(**kwargs)
        self.cache = f"public, max-age={seconds}" + (", immutable" if seconds > 86400 else "")
        self.pages = pages

    async def get_response(self, path, scope):
        try:
            response = await super().get_response(path, scope)
        except HTTPException as error:
            # /gallery/<name> is also a page (that skill on the board):
            # a name that isn't a file gets the app, with the pages' security headers.
            if self.pages and error.status_code == 404 and "." not in Path(path).name:
                from web import urls

                if urls.INDEX.exists():
                    html = urls.INDEX.read_bytes()
                    kind = "text/html; charset=utf-8"
                    return Response(html, media_type=kind, headers=urls.page_headers())
            raise
        if response.status_code == 200:
            response.headers["Cache-Control"] = self.cache
        return response


# Built files have a content hash in their names, so they can be kept for a year.
for folder, seconds in (("assets", 31_536_000), ("gallery", 3600)):
    if (DIST / folder).exists():
        files = Cached(seconds, pages=folder == "gallery", directory=DIST / folder)
        app.mount(f"/{folder}", files, name=folder)
app.mount("/", django_app)
