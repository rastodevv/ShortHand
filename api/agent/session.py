"""One generation job: what was asked, what was decided, and the draft files so far."""

import re
from dataclasses import dataclass, field

from api.validate import Issue, Plan, validate_single, validate_workflow
from api.validate.frontmatter import check_skill

MAX_FIX_ROUNDS = 2  # decided rule: after the first validation, at most 2 rounds of fixes
SUBSKILL_PATH_RE = re.compile(r"^skills/([a-z0-9]+(?:-[a-z0-9]+)*)/SKILL\.md$")


# -------- Session: state of one job, kept in code (not decided by the model) --------
@dataclass
class Session:
    request: str
    kind: str  # "single" or "workflow": chosen by the user's button
    plan: Plan | None = None  # the plan the user approved (workflows)
    pasted: dict[str, str] = field(default_factory=dict)  # skills the user already has
    files: dict[str, str] = field(default_factory=dict)  # draft files: path -> text
    validations: int = 0
    finished: bool = False

    # -------- Draft folder: only these paths can be written --------
    def allowed_path(self, path: str) -> bool:
        if path == "SKILL.md":
            return True
        return self.kind == "workflow" and SUBSKILL_PATH_RE.match(path) is not None

    def created(self) -> dict[str, str]:
        """Sub-skills the agent wrote, by name."""
        return {
            m.group(1): text for p, text in self.files.items() if (m := SUBSKILL_PATH_RE.match(p))
        }

    # -------- Validation: the same rules for the agent's checks and the final check --------
    def issues(self) -> list[Issue]:
        main = self.files.get("SKILL.md")
        if main is None:
            return [Issue("RUN", "SKILL.md has not been written yet")]
        if self.kind == "single":
            return validate_single(main)
        return validate_workflow(main, self.created(), self.pasted, self.plan)

    @property
    def fix_rounds_left(self) -> int:
        return max(0, MAX_FIX_ROUNDS + 1 - self.validations)


# -------- Up-front check: skills the user pasted must be what they claim to be --------
def check_pasted(pasted: dict[str, str]) -> list[Issue]:
    issues = []
    for name, text in pasted.items():
        issues += [i for i in check_skill(text, folder=name, strict=False) if i.severity == "error"]
    return issues
