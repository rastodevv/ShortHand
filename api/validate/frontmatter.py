"""Header rules for any SKILL.md (Agent Skills standard, plus our own rules).

Rule ids follow the research report's validation table (docs/research/Research_Report.md, §9).
"""

import re

import yaml

from api.validate.issues import Issue
from api.validate.yaml_safe import load_yaml

# -------- Limits: from the Agent Skills specification unless noted --------
NAME_RE = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")  # lowercase, digits, single hyphens
NAME_MAX = 64
DESCRIPTION_MAX = 1024
COMPATIBILITY_MAX = 500
BODY_LINES_WARN = 500
MAX_BYTES = 100_000  # ours: refuse oversized input before parsing it
KNOWN_FIELDS = {"name", "description", "license", "compatibility", "metadata", "allowed-tools"}
FRONTMATTER_RE = re.compile(r"\A---\n(.*?)\n---[ \t]*(?:\n|\Z)", re.DOTALL)
XML_TAG_RE = re.compile(r"<[^>]+>")
# "Use when", "use this whenever", "use it when"...: natural wordings all count (Phase 5 found the
# literal check rejecting Claude's "Use this whenever the user pastes...").
USE_WHEN_RE = re.compile(r"\buse\b[^.]{0,30}?\bwhen(ever)?\b", re.IGNORECASE)
# A " #" inside a plain YAML value starts a comment and silently cuts the rest of the text.
COMMENT_CUT_RE = re.compile(r"^description:[^\n'\">|]*\s#", re.MULTILINE)


# -------- Parsing: split a SKILL.md into its header and body --------
class SkillParseError(ValueError):
    def __init__(self, rule: str, message: str):
        super().__init__(message)
        self.rule = rule


def parse_skill(text: str) -> tuple[dict, str]:
    """Return (header, body). Raises SkillParseError with a rule id and readable reason."""
    if len(text.encode("utf-8")) > MAX_BYTES:
        raise SkillParseError("SK11", f"file is larger than {MAX_BYTES // 1000} KB")
    text = text.lstrip("﻿").replace("\r\n", "\n")
    match = FRONTMATTER_RE.match(text)
    if not match:
        raise SkillParseError("SK01", "file must start with a YAML header between two '---' lines")
    try:
        header = load_yaml(match.group(1))
    except yaml.YAMLError as exc:
        raise SkillParseError("SK09", f"header is not valid YAML: {exc}") from None
    if not isinstance(header, dict):
        raise SkillParseError("SK01", "header must be a set of 'key: value' fields")
    return header, text[match.end() :]


# -------- Header checks: one function per rule group --------
def _check_name(header: dict, folder: str | None) -> list[Issue]:
    name = header.get("name")
    if not isinstance(name, str) or not name:
        return [Issue("SK02", "'name' is missing or not text")]
    issues = []
    if len(name) > NAME_MAX or not NAME_RE.match(name):
        issues.append(
            Issue(
                "SK03",
                f"name '{name}' must be 1-{NAME_MAX} lowercase letters, digits and single "
                "hyphens, not starting or ending with a hyphen",
            )
        )
    if folder is not None and name != folder:
        issues.append(Issue("SK03", f"name '{name}' must match its folder name '{folder}'"))
    return issues


def _check_description(header: dict, strict: bool) -> list[Issue]:
    description = header.get("description")
    if not isinstance(description, str) or not description.strip():
        return [Issue("SK02", "'description' is missing or not text")]
    issues = []
    if len(description) > DESCRIPTION_MAX:
        issues.append(Issue("SK04", f"description is over {DESCRIPTION_MAX} characters"))
    # Ours: the description is the trigger, so it must say when to use the skill.
    if not USE_WHEN_RE.search(description):
        severity = "error" if strict else "warning"
        message = "description should say when to use the skill ('Use when ...')"
        issues.append(Issue("SK10", message, severity=severity))
    return issues


def _check_optional_fields(header: dict) -> list[Issue]:
    issues = []
    compatibility = header.get("compatibility")
    if compatibility is not None and (
        not isinstance(compatibility, str) or not 1 <= len(compatibility) <= COMPATIBILITY_MAX
    ):
        issues.append(Issue("SK05", f"'compatibility' must be text of 1-{COMPATIBILITY_MAX} chars"))
    metadata = header.get("metadata")
    if metadata is not None and not (
        isinstance(metadata, dict)
        and all(isinstance(k, str) and isinstance(v, str) for k, v in metadata.items())
    ):
        issues.append(Issue("SK05", "'metadata' must map text keys to text values (quote numbers)"))
    for field in ("license", "allowed-tools"):
        if field in header and not isinstance(header[field], str):
            issues.append(Issue("SK06", f"'{field}' must be text"))
    for field in sorted(set(header) - KNOWN_FIELDS):
        issues.append(Issue("SK05", f"unknown header field '{field}'", severity="warning"))
    return issues


def _check_claude_profile(header: dict) -> list[Issue]:
    # Optional extra rules from Anthropic's authoring guide; not part of the open standard.
    issues = []
    name = str(header.get("name", ""))
    if "anthropic" in name or "claude" in name:
        issues.append(Issue("SK07", "Claude reserves the words 'anthropic' and 'claude' in names"))
    for field in ("name", "description"):
        if XML_TAG_RE.search(str(header.get(field, ""))):
            issues.append(Issue("SK07", f"Claude does not allow XML tags in '{field}'"))
    return issues


# -------- Entry point: all header rules for one SKILL.md --------
def check_skill(
    text: str, folder: str | None = None, claude_profile: bool = False, strict: bool = True
) -> list[Issue]:
    """Check one SKILL.md. `folder` is the folder it will live in (name must match).

    strict=False is for skills the user pasted: our own style rules only warn, because
    the open standard doesn't require them and the user's skill shouldn't block delivery.
    """
    try:
        header, body = parse_skill(text)
    except SkillParseError as exc:
        return [Issue(exc.rule, str(exc), where=folder or "")]

    issues = _check_name(header, folder) + _check_description(header, strict)
    raw_header = FRONTMATTER_RE.match(text.lstrip("\ufeff").replace("\r\n", "\n")).group(1)
    if COMMENT_CUT_RE.search(raw_header):
        hint = (
            " (a ' #' in the description starts a YAML comment and cut the text short:"
            " put the description in quotes or use 'description: >-')"
        )
        issues = [
            Issue(i.rule, i.message + hint, i.severity) if i.rule == "SK10" else i for i in issues
        ]
    issues += _check_optional_fields(header)
    if claude_profile:
        issues += _check_claude_profile(header)
    if body.count("\n") + 1 > BODY_LINES_WARN:
        issues.append(Issue("SK08", f"body is over {BODY_LINES_WARN} lines", severity="warning"))
    where = folder or str(header.get("name", ""))
    return [Issue(i.rule, i.message, i.severity, i.where or where) for i in issues]
