"""Field contracts: the plan's data must match each skill's Input and Output sections (WF8).

Ported from docs/research/workflow-creator-evals/check_contracts.py, which found 19 mismatches
in round-1 test packages that a plain text search had missed.
"""

import re

from api.validate.frontmatter import SkillParseError, parse_skill
from api.validate.issues import Issue
from api.validate.skillflow import refs_in

STEP_FIELD_RE = re.compile(r"^steps/([a-z0-9-]+)/output#/([^/]+)")
RERUN_WORDS = re.compile(r"already|duplicate|marker|existing|idempot|skip", re.IGNORECASE)
PREVIEW_WORDS = re.compile(r"preview|dry[ -_]?run", re.IGNORECASE)


# -------- Sections: read a skill's '## Input' and '## Output' text --------
def section(body: str, name: str) -> str | None:
    """Text under the first '## <name>...' heading (e.g. Input, Inputs), or None."""
    match = re.search(rf"^##\s+{name}[^\n]*\n(.*?)(?=^##\s|\Z)", body, re.DOTALL | re.MULTILINE)
    return match.group(1) if match else None


def _mentions(text: str, field: str) -> bool:
    """True if the field is listed: `field` in backticks, or as a bullet or table cell.

    A plain word match isn't enough: a field called `text` would "pass" because the
    section says "plain text" somewhere.
    """
    f = re.escape(field)
    listed = rf"`{f}`|^\s*[-*]\s+\**{f}\b|^\s*\|\s*{f}\s*\|"
    return re.search(listed, text, re.MULTILINE) is not None


def _body(text: str) -> str:
    try:
        return parse_skill(text)[1]
    except SkillParseError:
        return ""  # header problems are reported by the header check


# -------- Entry point: check every step against the skill it runs --------
def check_contracts(plan: dict, skills: dict[str, str]) -> list[Issue]:
    """`skills` maps each skill name to its SKILL.md text (created or pasted by the user)."""
    issues = []
    skill_of = {s.get("id"): s.get("skill") for s in plan.get("steps", [])}
    bodies = {name: _body(text) for name, text in skills.items()}

    def check_field(skill: str, kind: str, field: str, where: str) -> None:
        text = section(bodies[skill], kind)
        if text is None:
            issues.append(
                Issue(
                    "WF8",
                    f"couldn't check '{field}': {skill} has no '## {kind}' section",
                    severity="warning",
                    where=where,
                )
            )
        elif not _mentions(text, field):
            issues.append(
                Issue("WF8", f"{skill}'s {kind} section doesn't list '{field}'", where=where)
            )

    for step in plan.get("steps", []):
        skill, where = step.get("skill"), f"step {step.get('id')}"
        if skill not in bodies:
            issues.append(
                Issue("WF8", f"skill '{skill}' was not provided (create or paste it)", where=where)
            )
            continue
        for key in step.get("with") or {}:
            check_field(skill, "Input", key, where)
        if step.get("effect") == "external":
            issues += _check_rerun_safety(bodies[skill], where)

    # Every field read from a step's output must be in that step's skill's Output section.
    readers = [(f"step {s.get('id')}", s.get("with")) for s in plan.get("steps", [])]
    readers += [(f"output {name}", b) for name, b in (plan.get("outputs") or {}).items()]
    for where, value in readers:
        for ref in refs_in(value, where, []):
            if (m := STEP_FIELD_RE.match(ref)) and skill_of.get(m.group(1)) in bodies:
                check_field(skill_of[m.group(1)], "Output", m.group(2), where)
    return issues


# -------- Rerun safety: external skills should skip done work and offer a preview --------
def _check_rerun_safety(body: str, where: str) -> list[Issue]:
    # shortcut: keyword check only; it can't prove the skill really does this, upgrade to an
    # LLM review if false passes show up in testing.
    issues = []
    if not RERUN_WORDS.search(body):
        issues.append(
            Issue(
                "WF9",
                "external skill should skip work already done on a rerun",
                severity="warning",
                where=where,
            )
        )
    if not PREVIEW_WORDS.search(body):
        issues.append(
            Issue(
                "WF9",
                "external skill should offer a preview or dry-run mode",
                severity="warning",
                where=where,
            )
        )
    return issues
