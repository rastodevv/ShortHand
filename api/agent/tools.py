"""The agent's tools. Each one acts on a single Session; limits are enforced here, in code."""

from langchain_core.tools import tool

from api.agent.data_tags import as_data
from api.agent.guides import guide_for
from api.agent.session import MAX_FIX_ROUNDS, MAX_SEARCHES, Session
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


# -------- Knowledge: search results, marked as data --------
def _format_results(results: list[dict]) -> str:
    if not results:
        return "No relevant knowledge found. Continue with the guide."
    return "\n\n".join(
        f'<knowledge source="{as_data(r["source"])}" score="{r["score"]}">\n'
        f"{as_data(r['content'])}\n</knowledge>"
        for r in results
    )


# -------- Tools: built per session so they can't touch another job --------
def make_tools(session: Session, search=None) -> list:
    """`search(query) -> [{source, content, score}]` adds search_knowledge; None leaves it out."""

    @tool
    def get_guide() -> str:
        """Return the writing rules and templates for this job. Read it before writing."""
        return guide_for(session.kind)

    @tool
    def write_file(path: str, content: str) -> str:
        """Save a file to the draft. Paths: 'SKILL.md' (the main skill or workflow); for
        workflows, 'skills/<name>/SKILL.md' for each sub-skill you create; and bundled files a
        skill uses: 'scripts/<file>' (.py, .sh, .js) or 'references/<file>' (.md, .json, .csv,
        .txt), inside 'skills/<name>/' for a sub-skill's own files."""
        if session.finished:
            return "Refused: the job is finished."
        if not session.allowed_path(path):
            return (
                "Refused: use 'SKILL.md', 'skills/<name>/SKILL.md' (workflows), or a bundled "
                "file such as 'scripts/report.py' or 'references/units.md'."
            )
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

    @tool
    def search_knowledge(query: str) -> str:
        """Search the knowledge base (research, rules, approved example skills) for examples
        and rules relevant to the skill you're writing. Limited uses per job."""
        if session.searches >= MAX_SEARCHES:
            return f"Refused: the {MAX_SEARCHES} searches for this job are used up."
        session.searches += 1
        try:
            results = search(query)
        except Exception:  # search is an extra: never let it end the job (review B1)
            return "Knowledge search is unavailable right now. Continue with the guide."
        return _format_results(results)

    tools = [get_guide, write_file, validate, finish]
    return tools + [search_knowledge] if search else tools
