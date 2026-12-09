"""The result type every check returns: a list of issues."""

from dataclasses import dataclass


# -------- Issue: one problem found by a check --------
@dataclass(frozen=True)
class Issue:
    rule: str  # rule id, e.g. "SK03" (header) or "WF3" (workflow plan)
    message: str  # plain-language explanation the agent can act on
    severity: str = "error"  # "error" fails validation, "warning" does not
    where: str = ""  # which file or step it is about


def errors(issues: list[Issue]) -> list[Issue]:
    return [i for i in issues if i.severity == "error"]
