"""Expectations: the delivered workflow must do what the approved plan promised (EX1-EX3)."""

from pydantic import BaseModel, Field

from api.validate.issues import Issue


# -------- Plan: what the user approved in step 2 of the flow --------
class PlannedStep(BaseModel):
    skill: str = Field(description="kebab-case skill name, e.g. 'notes-cleaner'")
    purpose: str = Field("", description="one plain sentence: what this step does")
    external: bool = Field(
        False, description="true if it sends, posts, publishes or changes anything outside"
    )
    existing: bool = Field(
        False, description="true if the user already has this skill (they paste it)"
    )


class Plan(BaseModel):
    steps: list[PlannedStep]
    final_output: str = Field(description="snake_case name of the final result")


# -------- Entry point: compare the approved plan with the workflow's YAML plan --------
def check_expectations(approved: Plan, plan: dict) -> list[Issue]:
    steps = plan.get("steps") or []
    skills = [s.get("skill") for s in steps]
    issues = []

    # EX1: planned skills appear in the planned order (extra steps are allowed but flagged).
    position = 0
    for planned in approved.steps:
        try:
            position = skills.index(planned.skill, position) + 1
        except ValueError:
            issues.append(
                Issue("EX1", f"planned step '{planned.skill}' is missing or out of order")
            )
    extra = set(skills) - {p.skill for p in approved.steps}
    for skill in sorted(str(s) for s in extra):
        issues.append(
            Issue("EX1", f"step '{skill}' was not in the approved plan", severity="warning")
        )

    # EX2: the final output promised in the plan exists.
    if approved.final_output not in (plan.get("outputs") or {}):
        issues.append(
            Issue("EX2", f"final output '{approved.final_output}' is missing from outputs")
        )

    # EX3: every step the plan marked as external is external and asks for approval.
    for planned in (p for p in approved.steps if p.external):
        for step in (s for s in steps if s.get("skill") == planned.skill):
            if step.get("effect") != "external" or step.get("approval") is not True:
                issues.append(
                    Issue(
                        "EX3",
                        f"'{planned.skill}' acts on the outside world: it needs "
                        "effect: external and approval: true",
                        where=f"step {step.get('id')}",
                    )
                )
    return issues
