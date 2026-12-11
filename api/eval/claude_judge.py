"""The second, independent judge: fresh Claude Opus 5.5 subagents, blind, both orders.

    python -m api.eval.claude_judge <blind folder> <key.json> [results-v2.json]

Each pair was copied as X.md / Y.md into its own folder (once in each order), and a subagent
that could read only that folder wrote verdict.json. The key saying which side is X was kept
outside those folders. This script matches verdicts to sides, applies the same rule as the
GPT-6 Luna judge (a side wins only if it wins in both orders), and adds the result to
docs/research/phase9-similarity/results.json. Makes no paid calls.
"""

import json
import sys
from pathlib import Path

from api.eval.similarity import STUDY


def side_of(verdict: str, x_side: str) -> str:
    if verdict == "tie":
        return "tie"
    other = "claude" if x_side == "shorthand" else "shorthand"
    return x_side if verdict == "X" else other


def combine(blind: Path, key: dict) -> dict[str, dict]:
    by_task: dict[str, dict] = {}
    for folder, entry in sorted(key.items()):
        verdict = json.loads((blind / folder / "verdict.json").read_text("utf-8"))
        winner = side_of(verdict["better"], entry["X"])
        runs = by_task.setdefault(entry["task"], {"runs": []})["runs"]
        runs.append({"order": f"{entry['X']} first", "winner": winner, "reason": verdict["reason"]})
    for result in by_task.values():
        # Both orders: a side wins only if it wins both. One order (v4, balanced across pairs so
        # each side is shown first in half of them): that order's verdict.
        winners = {r["winner"] for r in result["runs"]}
        result["winner"] = winners.pop() if len(winners) == 1 else "tie"
    return by_task


def main():
    blind, key_file = Path(sys.argv[1]), Path(sys.argv[2])
    key = json.loads(key_file.read_text("utf-8"))
    judged = combine(blind, key)
    name = sys.argv[3] if len(sys.argv) > 3 else "results.json"  # or results-v2.json
    results = json.loads((STUDY / name).read_text("utf-8"))
    for row in results["tasks"]:
        row["claude_judge"] = judged[row["task"]]
    results["summary"]["claude_judge"] = {
        w: sum(r["claude_judge"]["winner"] == w for r in results["tasks"])
        for w in ("shorthand", "claude", "tie")
    }
    (STUDY / name).write_text(json.dumps(results, indent=2), "utf-8")
    suffix = name.removeprefix("results").removesuffix(".json")  # "", "-v2", "-v3"
    key_name = f"claude-judge-key{suffix}.json"
    (STUDY / key_name).write_text(json.dumps(key, indent=2), "utf-8")
    print(json.dumps(results["summary"], indent=2))


if __name__ == "__main__":
    main()
