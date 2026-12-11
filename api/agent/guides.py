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
  Don't assume a pasted skill returns fields its SKILL.md doesn't list. When a decision depends
  on its result (did the audit pass?), write the rule in the workflow: what counts as a pass,
  and that an unclear result counts as a fail.
- The workflow's final output is what the user asked for, not a middle step's result.
- Start the workflow with "Steps in plain words" that an agent with no runner can follow
  alone; the YAML plan must say exactly the same.
- Before you call validate, re-read the request and check that every thing it asks for (each
  item, format, channel and condition) is covered. Don't narrow it.
"""

SINGLE_NOTES = """\
You are writing ONE standalone skill as 'SKILL.md' (no workflow, no sub-skills). The plan is
already approved: don't ask questions. If the skill needs exact work, also write its script as
'scripts/<file>.py' and any long table as 'references/<file>.md', then call validate.
Before you call validate, re-read the request and check that every thing it asks for is covered.
"""


# -------- Guides: read once from disk --------
def _read(relative: str) -> str:
    return (SKILL_DIR / relative).read_text("utf-8")


@cache
def guide_for(kind: str) -> str:
    if kind == "single":
        return f"{SINGLE_NOTES}\n{_read('references/standalone-skill.md')}"
    subskill = _read("references/subskill.md")
    workflow_body = parse_skill(_read("SKILL.md"))[1]
    spec = _read("references/skillflow-v1.md")
    return f"{WORKFLOW_NOTES}\n{workflow_body}\n\n{spec}\n\n{subskill}"
