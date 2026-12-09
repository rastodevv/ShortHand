"""Validation entry points: one call per delivery type. Plain Python, no AI."""

from api.validate.contracts import check_contracts
from api.validate.expectations import Plan, check_expectations
from api.validate.frontmatter import SkillParseError, check_skill, parse_skill
from api.validate.issues import Issue, errors
from api.validate.skillflow import check_plan

__all__ = ["Issue", "Plan", "errors", "validate_single", "validate_workflow"]


# -------- Single skill: header rules only --------
def validate_single(text: str, claude_profile: bool = False) -> list[Issue]:
    return check_skill(text, claude_profile=claude_profile)


# -------- Workflow: headers, plan, field contracts and expectations --------
def validate_workflow(
    workflow_text: str,
    created: dict[str, str],
    pasted: dict[str, str] | None = None,
    approved: Plan | None = None,
    claude_profile: bool = False,
) -> list[Issue]:
    """`created`: sub-skills the AI wrote; `pasted`: skills the user already had.

    Both map the skill name to its SKILL.md text; each name must match the file's own name.
    """
    pasted = pasted or {}
    issues = check_skill(workflow_text, claude_profile=claude_profile)
    for name, text in created.items():
        issues += check_skill(text, folder=name, claude_profile=claude_profile)
    for name, text in pasted.items():
        issues += check_skill(text, folder=name, claude_profile=claude_profile, strict=False)

    try:
        body = parse_skill(workflow_text)[1]
    except SkillParseError:
        return issues  # already reported by check_skill above
    plan, plan_issues = check_plan(body)
    issues += plan_issues
    steps = (plan or {}).get("steps")
    if isinstance(steps, list) and steps and all(isinstance(s, dict) for s in steps):
        issues += check_contracts(plan, {**pasted, **created})
        if approved is not None:
            issues += check_expectations(approved, plan)
    return issues
