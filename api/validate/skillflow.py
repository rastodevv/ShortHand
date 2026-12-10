"""Rules for a workflow's YAML plan (skillflow/v1).

The format and rule numbers WF1-WF7 are defined in
skills/workflow-creator/references/skillflow-v1.md.
"""

import re

import yaml

from api.validate.frontmatter import NAME_RE
from api.validate.issues import Issue
from api.validate.yaml_safe import load_yaml

# -------- Format: allowed keys and values --------
TOP_KEYS = {"schema_version", "id", "inputs", "steps", "outputs"}
STEP_KEYS = {
    "id", "skill", "goal", "with", "needs", "when",
    "effect", "approval", "done_when", "on_error", "max_attempts",
}  # fmt: skip
STEP_REQUIRED = {"id", "skill", "goal", "with", "effect", "done_when"}
INPUT_KEYS = {"type", "required", "description", "default"}
INPUT_TYPES = {"string", "number", "boolean", "array", "object"}
EFFECTS = {"read", "write", "external"}
ON_ERROR = {"stop", "pause", "retry"}
YAML_BLOCK_RE = re.compile(r"^```yaml[ \t]*\n(.*?)^```", re.DOTALL | re.MULTILINE)
REF_INPUT_RE = re.compile(r"^inputs#/([^/]+)(?:/.*)?$")
REF_STEP_RE = re.compile(r"^steps/([a-z0-9]+(?:-[a-z0-9]+)*)/output#(?:/.*)?$")


# -------- Extraction: find the one YAML plan in the workflow body (WF1) --------
def extract_plan(body: str) -> tuple[dict | None, list[Issue]]:
    blocks = YAML_BLOCK_RE.findall(body)
    if len(blocks) != 1:
        return None, [
            Issue("WF1", f"workflow must contain exactly 1 yaml block, found {len(blocks)}")
        ]
    try:
        plan = load_yaml(blocks[0])
    except yaml.YAMLError as exc:
        return None, [Issue("WF1", f"plan is not valid YAML: {exc}")]
    if not isinstance(plan, dict):
        return None, [Issue("WF1", "plan must be a set of 'key: value' fields")]
    return plan, []


# -------- Bindings: literal values or {$ref: ...}, collected recursively --------
def refs_in(value, where: str, issues: list[Issue]) -> list[str]:
    """Return every $ref inside a value; report malformed bindings."""
    if isinstance(value, dict):
        if "$ref" in value:
            if len(value) != 1 or not isinstance(value["$ref"], str):
                issues.append(
                    Issue("WF1", 'a $ref binding must be {$ref: "..."} alone', where=where)
                )
                return []
            return [value["$ref"]]
        return [r for v in value.values() for r in refs_in(v, where, issues)]
    if isinstance(value, list):
        return [r for v in value for r in refs_in(v, where, issues)]
    return []


def _check_condition(cond, where: str, issues: list[Issue]) -> None:
    # Only {eq: [a, b]} and {not: <condition>} exist.
    if isinstance(cond, dict) and set(cond) == {"eq"}:
        if not (isinstance(cond["eq"], list) and len(cond["eq"]) == 2):
            issues.append(Issue("WF1", "'eq' needs a list of exactly 2 values", where=where))
    elif isinstance(cond, dict) and set(cond) == {"not"}:
        _check_condition(cond["not"], where, issues)
    else:
        issues.append(
            Issue("WF1", "'when' must be {eq: [a, b]} or {not: <condition>}", where=where)
        )


# -------- Top level: schema, id, inputs (WF1) --------
def _check_top(plan: dict) -> list[Issue]:
    issues = []
    for key in sorted(set(plan) - TOP_KEYS):
        issues.append(Issue("WF1", f"unknown top-level key '{key}'"))
    for key in sorted(TOP_KEYS - set(plan)):
        issues.append(Issue("WF1", f"missing top-level key '{key}'"))
    if plan.get("schema_version") != "skillflow/v1":
        issues.append(Issue("WF1", "schema_version must be 'skillflow/v1'"))
    inputs = plan.get("inputs", {})
    if not isinstance(inputs, dict):
        return issues + [Issue("WF1", "'inputs' must be a map of input names")]
    for name, spec in inputs.items():
        if not isinstance(spec, dict):
            issues.append(Issue("WF1", "input must be a map with type/required", where=str(name)))
            continue
        for key in sorted(set(spec) - INPUT_KEYS):
            # Common generator mistake: a comma inside {...} silently starts a new key.
            hint = (
                " (a comma inside {...} starts a new key: quote the text)"
                if " " in str(key)
                else ""
            )
            issues.append(Issue("WF1", f"unknown input key '{key}'{hint}", where=str(name)))
        if spec.get("type") not in INPUT_TYPES:
            issues.append(
                Issue("WF1", f"type must be one of {sorted(INPUT_TYPES)}", where=str(name))
            )
        if not isinstance(spec.get("required"), bool):
            issues.append(Issue("WF1", "'required' must be true or false", where=str(name)))
    return issues


# -------- Steps: one step's own fields (WF1, WF4, WF5, WF7) --------
def _check_step_fields(step: dict, where: str) -> list[Issue]:
    issues = [
        Issue("WF1", f"unknown step key '{k}'", where=where) for k in sorted(set(step) - STEP_KEYS)
    ]
    issues += [
        Issue("WF1", f"missing step key '{k}'", where=where)
        for k in sorted(STEP_REQUIRED - set(step))
    ]
    if not isinstance(step.get("with", {}), dict):
        issues.append(Issue("WF1", "'with' must be a map of input names", where=where))
    needs = step.get("needs", [])
    if not (isinstance(needs, list) and all(isinstance(n, str) for n in needs)):
        issues.append(Issue("WF1", "'needs' must be a list of step ids, e.g. [clean]", where=where))
    if step.get("effect") is not None and step.get("effect") not in EFFECTS:
        issues.append(Issue("WF1", f"effect must be one of {sorted(EFFECTS)}", where=where))
    on_error = step.get("on_error", "stop")
    if on_error not in ON_ERROR:
        issues.append(Issue("WF1", f"on_error must be one of {sorted(ON_ERROR)}", where=where))
    if step.get("effect") == "external":
        if step.get("approval") is not True:
            issues.append(Issue("WF4", "external step needs approval: true", where=where))
        if on_error == "retry":
            issues.append(
                Issue("WF4", "external step must not retry (it could act twice)", where=where)
            )
    attempts = step.get("max_attempts")
    # type() check: in Python True == 1, so `max_attempts: true` would otherwise pass
    valid_attempts = type(attempts) is int and attempts in (1, 2, 3)
    if attempts is not None and (on_error != "retry" or not valid_attempts):
        issues.append(
            Issue("WF5", "max_attempts must be 1-3 and only with on_error: retry", where=where)
        )
    for field in ("goal", "done_when"):
        if not str(step.get(field) or "").strip():
            issues.append(Issue("WF7", f"step needs a non-empty '{field}'", where=where))
    return issues


# -------- Order: ids, needs and $refs point only backwards (WF2, WF3, WF6) --------
def _check_order(plan: dict) -> list[Issue]:
    issues = []
    inputs = plan.get("inputs") if isinstance(plan.get("inputs"), dict) else {}
    seen: dict[str, object] = {}  # earlier step id -> its 'when' (None if it always runs)

    def check_ref(ref: str, where: str, reader_when) -> None:
        if m := REF_INPUT_RE.match(ref):
            if m.group(1) not in inputs:
                issues.append(Issue("WF3", f"'{ref}' names an unknown input", where=where))
        elif m := REF_STEP_RE.match(ref):
            check_dependency(m.group(1), where, reader_when, f"'{ref}'")
        else:
            issues.append(
                Issue(
                    "WF3", f"'{ref}' is not 'inputs#/...' or 'steps/<id>/output#...'", where=where
                )
            )

    def check_dependency(step_id: str, where: str, reader_when, label: str) -> None:
        if step_id not in seen:
            issues.append(
                Issue(
                    "WF3",
                    f"{label} points to '{step_id}', which is not an earlier step",
                    where=where,
                )
            )
        elif seen[step_id] is not None and seen[step_id] != reader_when:
            issues.append(
                Issue("WF6", f"{label} reads '{step_id}', which may be skipped", where=where)
            )

    for step in plan["steps"]:
        step_id = step.get("id")
        where = f"step {step_id}"
        if not isinstance(step_id, str) or not NAME_RE.match(step_id):
            issues.append(
                Issue("WF2", "step id must be lowercase letters, digits and hyphens", where=where)
            )
        elif step_id in seen:
            issues.append(Issue("WF2", f"duplicate step id '{step_id}'", where=where))
        when = step.get("when")
        if when is not None:
            _check_condition(when, where, issues)
        needs = step.get("needs")
        for need in needs if isinstance(needs, list) else []:  # wrong types: reported as WF1
            check_dependency(str(need), where, when, f"needs '{need}'")
        for ref in refs_in(step.get("with", {}), where, issues) + refs_in(when, where, issues):
            check_ref(ref, where, when)
        if isinstance(step_id, str):
            seen[step_id] = when

    outputs = plan.get("outputs")
    if not isinstance(outputs, dict) or not outputs:
        issues.append(Issue("WF1", "'outputs' must name at least one final result"))
    else:
        for name, binding in outputs.items():
            for ref in refs_in(binding, f"output {name}", issues):
                check_ref(ref, f"output {name}", None)
    return issues


# -------- Entry point: all plan rules for a workflow body --------
def check_plan(body: str) -> tuple[dict | None, list[Issue]]:
    """Check the YAML plan in a workflow's body. Returns (plan, issues)."""
    plan, issues = extract_plan(body)
    if plan is None:
        return None, issues
    issues = _check_top(plan)
    steps = plan.get("steps")
    if not isinstance(steps, list) or not steps or not all(isinstance(s, dict) for s in steps):
        return plan, issues + [Issue("WF1", "'steps' must be a non-empty list of steps")]
    for step in steps:
        issues += _check_step_fields(step, f"step {step.get('id')}")
    return plan, issues + _check_order(plan)
