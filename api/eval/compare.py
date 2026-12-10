"""How close are Shorthand's skills to Claude's, for the same tasks? Makes REAL embedding calls
(about $0.0001).

    python -m api.eval.compare

Compares Shorthand's packages (GPT-6 Luna in the app, Phase 2) with two Claude versions of the
same tasks, saved in docs/research/phase5-compare/:
  - claude-default: Claude with no skill (round 1 baseline), or Claude's own single skill;
  - claude-with-method: Claude following our workflow-creator skill (round 2).
"""

import json
import re
import zipfile

from openai import OpenAI
from ragas.embeddings import OpenAIEmbeddings as RagasEmbeddings
from ragas.metrics.collections import SemanticSimilarity

from api.config import BASE_DIR, EMBEDDING_MODEL, openai_api_key
from api.validate import errors, validate_single, validate_workflow
from api.validate.frontmatter import SkillParseError, parse_skill

RUNS = BASE_DIR / "docs" / "research" / "phase2-runs"
CLAUDE = BASE_DIR / "docs" / "research" / "phase5-compare"
TASKS = {  # task -> where Shorthand's output lives in phase2-runs
    "shopify": "shopify",
    "blog": "blog-seo-branch",
    "github": "github-issue-triage-no-skills",
    "single": "single-skill",
}
SIDES = {"claude-default": "Claude, no method", "claude-with-method": "Claude + our method"}


# -------- Loading: a package is its main SKILL.md plus its sub-skills --------
def shorthand_package(task: str) -> tuple[str, dict[str, str]]:
    folder = RUNS / TASKS[task]
    if task == "single":
        return next(p for p in folder.glob("*.md") if p.name != "README.md").read_text("utf-8"), {}
    with zipfile.ZipFile(next(folder.glob("*.zip"))) as archive:
        files = {n: archive.read(n).decode("utf-8") for n in archive.namelist()}
    main = next(text for name, text in files.items() if name.count("/") == 1)
    subs = {name.split("/")[2]: text for name, text in files.items() if "/skills/" in name}
    return main, subs


def claude_package(side: str, task: str) -> tuple[str, dict[str, str]] | None:
    folder = CLAUDE / side / task
    if not (folder / "SKILL.md").exists():
        return None
    subs = {p.parent.name: p.read_text("utf-8") for p in folder.glob("skills/*/SKILL.md")}
    return (folder / "SKILL.md").read_text("utf-8"), subs


# -------- Structure: same sections and header fields? --------
def _sections(text: str) -> set[str]:
    return {h.strip().lower() for h in re.findall(r"^#{2,3}\s+(.+)$", text, re.MULTILINE)}


def _fields(text: str) -> set[str]:
    try:
        return set(parse_skill(text)[0])
    except SkillParseError:
        return set()


def _jaccard(a: set, b: set) -> float:
    return len(a & b) / len(a | b) if a | b else 1.0


# -------- Rules: does the package pass Shorthand's validator? --------
def rule_errors(task: str, main: str, subs: dict[str, str]) -> int:
    issues = validate_single(main) if task == "single" else validate_workflow(main, subs)
    return len(errors(issues))


# -------- Main --------
def main():
    # Synchronous on purpose: RAGAS's similarity metric runs its own event loop internally.
    client = OpenAI(api_key=openai_api_key(), max_retries=2)
    similarity = SemanticSimilarity(
        embeddings=RagasEmbeddings(client=client, model=EMBEDDING_MODEL)
    )
    rows = []
    for task in TASKS:
        ours, our_subs = shorthand_package(task)
        row = {
            "task": task,
            "shorthand_errors": rule_errors(task, ours, our_subs),
            "shorthand_subskills": len(our_subs),
        }
        for side in SIDES:
            theirs = claude_package(side, task)
            if theirs is None:
                continue
            text, subs = theirs
            score = similarity.score(reference=text, response=ours)
            row[side] = {
                "meaning": round(float(score.value), 3),
                "sections": round(_jaccard(_sections(ours), _sections(text)), 3),
                "fields": round(_jaccard(_fields(ours), _fields(text)), 3),
                "errors": rule_errors(task, text, subs),
                "subskills": len(subs),
            }
        rows.append(row)
    (CLAUDE / "results.json").write_text(json.dumps(rows, indent=2), "utf-8")
    for row in rows:
        print(json.dumps(row))


if __name__ == "__main__":
    main()
