"""One score per side, from a similarity study's results file. No paid calls.

    python -m api.eval.scorecard [results.json | results-v2.json ...]

Four measures, each 0-100%, weighted equally:
  rules         share of skills with no Agent Skills standard (SK) errors
  claude_judge  blind Claude Opus 5.5 judge: a win counts 1, a tie 0.5
  gpt_judge     blind GPT-6 Luna judge, counted the same way
  coverage      share of the OTHER side's instructions this side also covers
Equal weights are a choice, not a law: each measure is shown on its own too.
"""

import json
import statistics
import sys

from api.eval.similarity import STUDY

SIDES = ("shorthand", "claude")
OTHER = {"shorthand": "claude", "claude": "shorthand"}


def scorecard(results: dict) -> dict[str, dict[str, float]]:
    tasks = results["tasks"]

    def judged(key: str, side: str) -> float:
        points = {side: 1.0, "tie": 0.5}
        return sum(points.get(t[key]["winner"], 0.0) for t in tasks) / len(tasks)

    card = {}
    for side in SIDES:
        measures = {
            "rules": sum(not t["rule_errors"][side]["standard"] for t in tasks) / len(tasks),
            "claude_judge": judged("claude_judge", side),
            "gpt_judge": judged("judge", side),
            "coverage": statistics.mean(
                t[f"{OTHER[side]}_covered_by_{side}"]["share"] for t in tasks
            ),
        }
        measures["overall"] = statistics.mean(measures.values())
        card[side] = {k: round(v * 100, 1) for k, v in measures.items()}
    return card


def main():
    for name in sys.argv[1:] or sorted(p.name for p in STUDY.glob("results*.json")):
        results = json.loads((STUDY / name).read_text("utf-8"))
        results["scorecard"] = scorecard(results)
        (STUDY / name).write_text(json.dumps(results, indent=2), "utf-8")
        print(name, json.dumps(results["scorecard"]))


if __name__ == "__main__":
    main()
