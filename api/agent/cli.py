"""Run a job from the command line (Phase 2, before the UI exists).

Makes REAL, billed calls to the model in .env. Examples:
    python -m api.agent.cli --case shopify-sales-to-slack
    python -m api.agent.cli --request "..." --kind workflow --paste slack-post=path/SKILL.md
"""

import argparse
import json
import sys
from pathlib import Path

from langchain_core.callbacks import get_usage_metadata_callback
from langchain_openai import ChatOpenAI
from openai import OpenAI

from api.agent.cost import estimate_cost
from api.agent.planner import draft_plan
from api.agent.run import run_job
from api.agent.session import Session, missing_pasted
from api.config import BASE_DIR, MODEL, openai_api_key, openai_guard_api_key
from api.guard import check_input
from api.rag.cli import build_search

CASES_DIR = BASE_DIR / "skills" / "workflow-creator" / "evals"


# -------- Inputs: a test case or a typed request, plus pasted skills --------
def load_case(name: str) -> str:
    text = (CASES_DIR / name / "prompt.md").read_text("utf-8")
    return text.split("---", 2)[2].strip()  # drop the settings block at the top


def load_pasted(pairs: list[str]) -> dict[str, str]:
    pasted = {}
    for pair in pairs:
        name, _, path = pair.partition("=")
        pasted[name] = Path(path).read_text("utf-8")
    return pasted


def build_model() -> ChatOpenAI:
    return ChatOpenAI(model=MODEL, api_key=openai_api_key(), max_retries=1, timeout=120)


def build_guard() -> tuple[OpenAI, ChatOpenAI]:
    """Moderation client and guard model, both on the separate safety key."""
    key = openai_guard_api_key()
    model = ChatOpenAI(model=MODEL, api_key=key, max_retries=1, timeout=60)
    return OpenAI(api_key=key, max_retries=1, timeout=30), model


# -------- Main: plan, approve, run, save --------
def main() -> int:
    parser = argparse.ArgumentParser(description="Run one Shorthand job (real model calls).")
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument("--request", help="the task in plain words")
    source.add_argument("--case", help=f"a test case folder in {CASES_DIR.relative_to(BASE_DIR)}")
    parser.add_argument(
        "--kind", choices=["single", "workflow"], help="default: the recommendation"
    )
    parser.add_argument(
        "--paste", action="append", default=[], help="NAME=PATH of a skill you have"
    )
    parser.add_argument("--out", default="out", help="folder for the result (git-ignored)")
    parser.add_argument("--yes", action="store_true", help="approve the plan without asking")
    args = parser.parse_args()

    request = args.request or load_case(args.case)
    out = BASE_DIR / args.out
    out.mkdir(parents=True, exist_ok=True)  # before any paid call, so results are never lost
    pasted = load_pasted(args.paste)

    # Safety first: nothing reaches the planner or agent until it passes the checks.
    safety = check_input(request, pasted, *build_guard())
    if not safety.allowed:
        print(f"\nBLOCKED by {safety.layer}: {'; '.join(safety.reasons)}")
        return 4

    model = build_model()
    with get_usage_metadata_callback() as plan_usage:
        plan = draft_plan(model, request)
    kind = args.kind or plan.recommended
    print(f"\nPLAN ({kind}, recommended: {plan.recommended})\n{plan.summary}")
    for n, step in enumerate(plan.steps, 1):
        tags = "".join(f" [{t}]" for t in ("external", "existing") if getattr(step, t))
        print(f"  {n}. {step.skill}{tags}: {step.purpose}")
    if not args.yes and input("\nApprove and run? [y/N] ").strip().lower() != "y":
        return 1

    session = Session(request, kind, plan=plan, pasted=pasted)
    if missing := missing_pasted(session.plan, session.pasted):
        print(f"\nYou said you already have: {', '.join(missing)}. Add --paste NAME=PATH for each.")
        return 3
    # The reranker raised Context Precision from 76% to 97% (RAGAS runs 4 and 5).
    result = run_job(session, model, build_search(reranker=model))
    usage = {"guard": safety.usage, "plan": dict(plan_usage.usage_metadata), "agent": result.usage}
    costs = [estimate_cost(u) for u in usage.values()]
    cost = None if None in costs else round(sum(costs), 5)

    report = {
        "plan": plan.model_dump(),
        "kind": kind,
        "seconds": round(result.seconds, 1),
        "usage": usage,
        "estimated_cost_usd": cost,
        "stopped": result.stopped,
        "issues": [vars(i) for i in result.issues],
        "delivered": result.filename,
    }
    (out / "report.json").write_text(json.dumps(report, indent=2), "utf-8")
    print(f"\nTime: {result.seconds:.1f}s  Estimated cost: ${cost}  {result.stopped}")
    for issue in result.issues:
        print(f"  [{issue.rule}] ({issue.severity}) {issue.where}: {issue.message}")
    if result.ok:
        (out / result.filename).write_bytes(result.package)
        print(f"Delivered: {out / result.filename}")
        return 0
    draft = out / "failed-draft"  # keep the draft so the failure can be inspected
    for path, text in result.files.items():
        (draft / path).parent.mkdir(parents=True, exist_ok=True)
        (draft / path).write_text(text, "utf-8")
    print(f"Not delivered: validation failed. Draft saved in {draft}")
    return 2


if __name__ == "__main__":
    sys.exit(main())
