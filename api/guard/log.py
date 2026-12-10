"""Record blocked requests so I can review them (the admin view comes in Phase 7)."""

import json
from datetime import UTC, datetime

from api.config import BASE_DIR

# Used by the command line. The API writes to the flagged_requests table instead
# (JobStore.log_flagged).
LOG_FILE = BASE_DIR / "logs" / "flagged.jsonl"


def log_blocked(layer: str, reasons: list[str], flags: list[str], request: str, docs: list[str]):
    LOG_FILE.parent.mkdir(exist_ok=True)
    entry = {
        "time": datetime.now(UTC).isoformat(timespec="seconds"),
        "layer": layer,
        "reasons": reasons,
        "flags": flags,
        "request_start": request[:300],  # enough to review, not the whole upload
        "documents": docs,
    }
    with LOG_FILE.open("a", encoding="utf-8") as f:
        f.write(json.dumps(entry, ensure_ascii=False) + "\n")
