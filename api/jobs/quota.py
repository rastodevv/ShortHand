"""Usage limits per account (MY_INSTRUCTIONS.md): 1 skill a day, 1 workflow every 3 days,
and 40 chat messages a day (each costs one small model call).

Counted: delivered results and requests the safety check blocked (so the guard can't be
probed for free). Not counted: jobs that failed. Admins have no limit (they test the app).
"""

from dataclasses import dataclass
from datetime import UTC, datetime, timedelta

# -------- Limits: (requests allowed, per this many days) --------
LIMITS = {"single": (1, 1), "workflow": (1, 3), "chat": (40, 1)}
BLOCKED_KIND = "single"  # a blocked request has no kind yet; it counts against the daily one


@dataclass
class Quota:
    kind: str
    used: int
    limit: int
    next_at: datetime | None  # when one becomes free again, if none is left now

    @property
    def left(self) -> int:
        return max(0, self.limit - self.used)


# -------- Entry point --------
def quota(store, user_id: str, kind: str, now: datetime | None = None) -> Quota:
    limit, days = LIMITS[kind]
    now = now or datetime.now(UTC)
    window = timedelta(days=days)
    times = store.usage_since(user_id, kind, now - window)
    next_at = times[len(times) - limit] + window if len(times) >= limit else None
    return Quota(kind, len(times), limit, next_at)


def quotas(store, user_id: str) -> dict[str, Quota]:
    return {kind: quota(store, user_id, kind) for kind in LIMITS}
