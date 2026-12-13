"""Per-IP rate limits for the API, on top of the per-account quotas.

Three windows: every /api call, the calls that start model work (new job, run, resume),
and chat messages; the last two cost money. Over a limit, the API answers 429 with the
time to try again.
"""

import os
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


# shortcut: counts live in this server's memory, so each instance counts on its own;
# move them to Supabase (or Redis) if the API runs on several instances at once.
class Limiter:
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


limiter = Limiter()


def client_ip(request: Request) -> str:
    # Behind Vercel's proxy the visitor's address is the first X-Forwarded-For entry; anywhere
    # else that header could be forged, so it's only trusted when TRUST_PROXY is set.
    forwarded = request.headers.get("x-forwarded-for", "")
    if os.getenv("TRUST_PROXY") and forwarded:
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
    if wait := limiter.wait(f"any:{ip}", *ANY_CALL):
        return _too_many(wait)
    starts = request.method == "POST" and (path == "/api/jobs" or path.endswith(STARTS_WORK[1:]))
    if starts and (wait := limiter.wait(f"work:{ip}", *MODEL_WORK)):
        return _too_many(wait)
    talks = request.method == "POST" and path == "/api/chat"
    if talks and (wait := limiter.wait(f"chat:{ip}", *CHAT)):
        return _too_many(wait)
    return await call_next(request)
