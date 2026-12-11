"""One generation job: what was asked, what was decided, and the draft files so far."""

import re
from dataclasses import dataclass, field

from api.validate import Issue, Plan, validate_single, validate_workflow
from api.validate.bundle import check_bundle, is_bundled
from api.validate.frontmatter import check_skill

MAX_FIX_ROUNDS = 2  # decided rule: after the first validation, at most 2 rounds of fixes
MAX_SEARCHES = 3  # knowledge searches per job: keeps cost and prompt size small
SKILL_NAME_RE = re.compile(r"^name:\s*([\w-]+)\s*$", re.MULTILINE)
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
    searches: int = 0
    finished: bool = False

    def __post_init__(self):
        if self.kind not in ("single", "workflow"):
            raise ValueError(f"kind must be 'single' or 'workflow', not {self.kind!r}")

    # -------- Draft folder: only these paths can be written --------
    def allowed_path(self, path: str) -> bool:
        if path == "SKILL.md":
            return True
        if is_bundled(path):  # scripts/ and references/; inside skills/<name>/ only in workflows
            return self.kind == "workflow" or not path.startswith("skills/")
        return self.kind == "workflow" and SUBSKILL_PATH_RE.match(path) is not None

    def bundled(self) -> dict[str, str]:
        """Scripts and reference files, by path."""
        return {p: text for p, text in self.files.items() if is_bundled(p)}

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
        bundle = check_bundle(self.files)
        if self.kind == "single":
            return validate_single(main) + self._single_name_matches_plan(main) + bundle
        # A created skill may never replace one the user already has (same name).
        clashes = [
            Issue(
                "EX4",
                f"'{name}' is a skill you pasted: use it, don't write a new one",
                where=f"skills/{name}",
            )
            for name in self.created()
            if name in self.pasted
        ]
        return clashes + validate_workflow(main, self.created(), self.pasted, self.plan) + bundle

    def _single_name_matches_plan(self, main: str) -> list[Issue]:
        # The user approved a plan naming the skill; the delivered file should use that name.
        planned = self.plan.steps[0].skill if self.plan and self.plan.steps else None
        name = SKILL_NAME_RE.search(main)
        if planned and name and name.group(1) != planned:
            return [Issue("EX1", f"name should be '{planned}', as in the approved plan")]
        return []

    @property
    def fix_rounds_left(self) -> int:
        return max(0, MAX_FIX_ROUNDS + 1 - self.validations)


# -------- Up-front checks: skills the user has must be pasted, and be what they claim --------
def missing_pasted(plan: Plan | None, pasted: dict[str, str]) -> list[str]:
    """Planned steps the user said they already have, but haven't pasted yet."""
    if plan is None:
        return []
    return [s.skill for s in plan.steps if s.existing and s.skill not in pasted]


def check_pasted(pasted: dict[str, str]) -> list[Issue]:
    issues = []
    for name, text in pasted.items():
        issues += [i for i in check_skill(text, folder=name, strict=False) if i.severity == "error"]
    return issues
