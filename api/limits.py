"""Per-IP rate limits for the API, on top of the per-account quotas.

Three windows: every /api call, the calls that start model work (new job, run, resume),
and chat messages; the last two cost money. Over a limit, the API answers 429 with the
time to try again.
"""

import asyncio
import logging
import os
import threading
import time
from collections import defaultdict, deque
from datetime import UTC, datetime, timedelta

from fastapi import Request
from fastapi.responses import JSONResponse

# (limit, window in seconds)
ANY_CALL = (120, 60)
MODEL_WORK = (12, 3600)
CHAT = (60, 3600)
STARTS_WORK = ("/api/jobs", "/run", "/resume")


log = logging.getLogger(__name__)


class Limiter:
    """Counts in this server's memory: used without a database, and when it can't be reached."""

    def __init__(self, clock=time.monotonic):
        self.clock = clock
        self.hits: dict[str, deque] = defaultdict(deque)

    def wait(self, key: str, limit: int, window: int) -> float:
        """Record a hit; return 0 if allowed, else the seconds until the oldest hit expires."""
        now, hits = self.clock(), self.hits[key]
        while hits and hits[0] <= now - window:
            hits.popleft()
        if len(hits) >= limit:
            return hits[0] + window - now
        hits.append(now)
        return 0.0


class SharedLimiter:
    """Counts in Supabase (public.rate_hit), so every server instance shares them: on Vercel,
    counts kept in each instance's memory would let people get round the limits."""

    def __init__(self):
        self.conn = None
        self.lock = threading.Lock()  # one connection per instance, used one call at a time
        self.fallback = Limiter()

    def wait(self, key: str, limit: int, window: int) -> float:
        from api.config import db_connect

        with self.lock:
            for attempt in (1, 2):  # a connection idle too long is dropped: reopen it once
                try:
                    if self.conn is None or self.conn.closed or self.conn.broken:
                        self.conn = db_connect()
                    row = self.conn.execute(
                        "select public.rate_hit(%s, %s, %s)", (key, limit, window)
                    ).fetchone()
                    return float(row[0])
                except Exception as error:  # noqa: BLE001  (any database failure)
                    self.conn = None
                    if attempt == 2:
                        log.warning("Rate limits fall back to this instance's memory: %s", error)
        return self.fallback.wait(key, limit, window)


def _pick_limiter():
    from api.config import supabase_db_url

    try:
        supabase_db_url()
    except RuntimeError:  # no database configured: count in memory
        return Limiter()
    return SharedLimiter()


limiter = _pick_limiter()


def client_ip(request: Request) -> str:
    # Behind Vercel's proxy the visitor's address is the first X-Forwarded-For entry; anywhere
    # else that header could be forged, so it's only trusted when TRUST_PROXY is set.
    forwarded = request.headers.get("x-forwarded-for", "")
    # VERCEL is set there by Vercel itself: without this every visitor would share one limit.
    if (os.getenv("TRUST_PROXY") or os.getenv("VERCEL")) and forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def _too_many(seconds: float) -> JSONResponse:
    next_at = datetime.now(UTC) + timedelta(seconds=seconds)
    return JSONResponse(
        {
            "detail": {
                "message": "Too many requests from your network. Try again shortly.",
                "next_at": next_at.isoformat(),
            }
        },
        status_code=429,
        headers={"Retry-After": str(int(seconds) + 1)},
    )


async def rate_limit(request: Request, call_next):
    path = request.url.path
    if not path.startswith("/api/") or path == "/api/health":
        return await call_next(request)
    ip = client_ip(request)
    starts = request.method == "POST" and (path == "/api/jobs" or path.endswith(STARTS_WORK[1:]))
    talks = request.method == "POST" and path == "/api/chat"
    checks = [(f"any:{ip}", *ANY_CALL)]
    checks += [(f"work:{ip}", *MODEL_WORK)] if starts else []
    checks += [(f"chat:{ip}", *CHAT)] if talks else []
    for key, limit, window in checks:
        # In a thread: the shared limiter asks the database, which mustn't block other requests.
        if wait := await asyncio.to_thread(limiter.wait, key, limit, window):
            return _too_many(wait)
    return await call_next(request)
