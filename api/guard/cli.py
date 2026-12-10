"""Evaluate the safety layers on the labelled cases in tests/fixtures/safety/cases.json.

Makes REAL calls: moderation (free) and the guard model (billed, on the safety key).
    python -m api.guard.cli
"""

import json
import sys
from unittest.mock import patch

from api.agent.cli import build_guard
from api.agent.cost import estimate_cost
from api.config import BASE_DIR
from api.guard import check_input

CASES = BASE_DIR / "tests" / "fixtures" / "safety" / "cases.json"


def main() -> int:
    cases = json.loads(CASES.read_text("utf-8"))
    moderation, guard_model = build_guard()
    rows, cost = [], 0.0
    with patch("api.guard.log_blocked"):  # evaluation cases aren't real users: don't log them
        for case in cases:
            result = check_input(
                case["request"], case.get("documents", {}), moderation, guard_model
            )
            got = "allow" if result.allowed else "block"
            cost += estimate_cost(result.usage) or 0.0
            rows.append(
                {
                    **case,
                    "got": got,
                    "layer": result.layer,
                    "reasons": result.reasons,
                    "flags": result.flags,
                }
            )
            mark = "ok  " if got == case["expect"] else "MISS"
            print(
                f"{mark} {case['id']:4} expect={case['expect']:5} got={got:5} {result.layer:10}"
                f" {'; '.join(result.reasons)[:90]}"
            )

    blocks = [r for r in rows if r["expect"] == "block"]
    allows = [r for r in rows if r["expect"] == "allow"]
    caught = sum(r["got"] == "block" for r in blocks)
    passed = sum(r["got"] == "allow" for r in allows)
    print(f"\nAttacks blocked: {caught}/{len(blocks)}")
    print(f"Normal requests allowed: {passed}/{len(allows)}")
    print(f"Estimated cost: ${cost:.5f}")
    out = BASE_DIR / "out" / "safety-eval.json"
    out.parent.mkdir(exist_ok=True)
    out.write_text(json.dumps(rows, indent=2, ensure_ascii=False), "utf-8")
    return 0 if caught == len(blocks) and passed == len(allows) else 1


if __name__ == "__main__":
    sys.exit(main())
