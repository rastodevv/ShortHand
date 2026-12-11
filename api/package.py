"""Delivery: a single skill as one .md file (a .zip if it bundles files), a workflow as a .zip."""

import io
import zipfile

from api.validate.bundle import is_bundled
from api.validate.frontmatter import NAME_RE, parse_skill


# -------- Names: only safe, validated names become file paths --------
def _safe_name(name: str) -> str:
    # Blocks path tricks like "../x" or "a/b" before they reach a file name.
    if not isinstance(name, str) or not NAME_RE.match(name):
        raise ValueError(f"unsafe skill name: {name!r}")
    return name


def skill_name(text: str) -> str:
    return _safe_name(parse_skill(text)[0].get("name"))


def _safe_bundled(path: str) -> str:
    if not is_bundled(path):  # the same pattern the write tool enforces
        raise ValueError(f"unsafe bundled path: {path!r}")
    return path


# -------- Single skill: '<name>.md', or '<name>.zip' when it bundles scripts or references --------
def package_single(text: str, bundled: dict[str, str] | None = None) -> tuple[str, bytes]:
    name = skill_name(text)
    if not bundled:
        return f"{name}.md", text.encode("utf-8")
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as archive:
        archive.writestr(f"{name}/SKILL.md", text)
        for path, content in sorted(bundled.items()):
            archive.writestr(f"{name}/{_safe_bundled(path)}", content)
    return f"{name}.zip", buffer.getvalue()


# -------- Workflow: '<name>.zip' with the workflow and the skills the AI created --------
def package_workflow(
    workflow_text: str, created: dict[str, str], bundled: dict[str, str] | None = None
) -> tuple[str, bytes]:
    """Skills the user pasted are not included: they already have them."""
    name = skill_name(workflow_text)
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as archive:
        archive.writestr(f"{name}/SKILL.md", workflow_text)
        for sub_name, text in sorted(created.items()):
            archive.writestr(f"{name}/skills/{_safe_name(sub_name)}/SKILL.md", text)
        for path, content in sorted((bundled or {}).items()):
            archive.writestr(f"{name}/{_safe_bundled(path)}", content)
    return f"{name}.zip", buffer.getvalue()
