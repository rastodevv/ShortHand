"""The agent's tools. Each one acts on a single Session; limits are enforced here, in code."""

from langchain_core.tools import tool

from api.agent.guides import guide_for
from api.agent.session import MAX_FIX_ROUNDS, Session
from api.validate import errors

MAX_FILE_CHARS = 60_000  # a SKILL.md should be far smaller; stops runaway output


# -------- Formatting: turn issues into text the model can act on --------
def _report(session: Session) -> str:
    issues = session.issues()
    if not errors(issues):
        warnings = "\n".join(f"- [{i.rule}] {i.where}: {i.message}" for i in issues)
        return "PASSED. Call finish." + (
            f"\nWarnings (optional to fix):\n{warnings}" if warnings else ""
        )
    lines = [f"- [{i.rule}] ({i.severity}) {i.where}: {i.message}" for i in issues]
    return (
        f"FAILED with {len(errors(issues))} error(s). Fix rounds left: {session.fix_rounds_left}.\n"
        + "\n".join(lines)
    )


# -------- Tools: built per session so they can't touch another job --------
def make_tools(session: Session) -> list:
    @tool
    def get_guide() -> str:
        """Return the writing rules and templates for this job. Read it before writing."""
        return guide_for(session.kind)

    @tool
    def write_file(path: str, content: str) -> str:
        """Save a file to the draft. Paths: 'SKILL.md' (the main skill or workflow) and, for
        workflows, 'skills/<name>/SKILL.md' for each sub-skill you create."""
        if session.finished:
            return "Refused: the job is finished."
        if not session.allowed_path(path):
            return "Refused: path must be 'SKILL.md' or 'skills/<lowercase-name>/SKILL.md'."
        if len(content) > MAX_FILE_CHARS:
            return f"Refused: file is over {MAX_FILE_CHARS} characters. Make it shorter."
        session.files[path] = content
        return f"Saved {path}."

    @tool
    def validate() -> str:
        """Check every draft file against the rules. Call after writing, and after each fix."""
        if "SKILL.md" not in session.files:  # nothing to check: don't use up a round
            return "Nothing to validate yet: write SKILL.md first."
        if session.validations > MAX_FIX_ROUNDS:  # 1 first check + MAX_FIX_ROUNDS fixes
            return "Refused: no fix rounds left. Call finish now."
        session.validations += 1
        return _report(session)

    @tool
    def finish(summary: str) -> str:
        """Call once when validation passed or no fix rounds are left. One-line summary."""
        session.finished = True
        return "Finished. Stop now and reply with the summary."

    return [get_guide, write_file, validate, finish]
