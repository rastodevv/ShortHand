"""Writing guides for the agent, taken from our tested workflow-creator skill."""

from functools import cache

from api.config import BASE_DIR
from api.validate.frontmatter import parse_skill

SKILL_DIR = BASE_DIR / "skills" / "workflow-creator"

# -------- App notes: how the skill's process maps onto the app --------
WORKFLOW_NOTES = """\
You are running inside the Shorthand app, not a chat. Adapt the guide below:
- The plan is already approved by the user. Don't ask questions; don't redo the interview.
- Skip the dry-run test and packaging steps: the app tests and packages the files.
- Don't write evals. Write files only with the write_file tool, then call validate.
- Write the workflow as 'SKILL.md' and each skill to create as 'skills/<name>/SKILL.md'.
- Skills the user pasted already exist: use their exact names and fields; don't rewrite them.
"""

SINGLE_NOTES = """\
You are writing ONE standalone skill as 'SKILL.md' (no workflow, no sub-skills).
Use the template below. It was written for sub-skills: drop anything about being a step of a
workflow, and make the description say what the skill does and when to use it ("Use when ...").
"""


# -------- Guides: read once from disk --------
def _read(relative: str) -> str:
    return (SKILL_DIR / relative).read_text("utf-8")


@cache
def guide_for(kind: str) -> str:
    subskill = _read("references/subskill.md")
    if kind == "single":
        return f"{SINGLE_NOTES}\n{subskill}"
    workflow_body = parse_skill(_read("SKILL.md"))[1]
    spec = _read("references/skillflow-v1.md")
    return f"{WORKFLOW_NOTES}\n{workflow_body}\n\n{spec}\n\n{subskill}"
