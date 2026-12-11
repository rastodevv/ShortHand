"""Files a skill bundles next to its SKILL.md: small scripts and reference notes.

The Phase 9 study found Claude + skill-creator's skills more useful partly because they bundle a
script for exact work (CSV totals, unit conversion) instead of asking the model to do the maths.
"""

import ast
import re
import sys

from api.validate.issues import Issue

# scripts/ or references/, optionally inside a created sub-skill's folder; plain-text types only.
BUNDLE_RE = re.compile(
    r"^(?:skills/(?P<skill>[a-z0-9]+(?:-[a-z0-9]+)*)/)?(?P<folder>scripts|references)/"
    r"(?P<file>[a-z0-9][a-z0-9_-]*\.(?:py|sh|js|md|json|csv|txt))$"
)
MAX_BUNDLED = 10  # per package: a skill that needs more is probably several skills


def is_bundled(path: str) -> bool:
    return BUNDLE_RE.match(path) is not None


def owner(path: str) -> str:
    """The SKILL.md a bundled file belongs to."""
    skill = BUNDLE_RE.match(path).group("skill")
    return f"skills/{skill}/SKILL.md" if skill else "SKILL.md"


def _third_party_imports(tree: ast.AST) -> set[str]:
    names = set()
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            names |= {alias.name.split(".")[0] for alias in node.names}
        elif isinstance(node, ast.ImportFrom) and node.module and not node.level:
            names.add(node.module.split(".")[0])
    return names - set(sys.stdlib_module_names)


# -------- SK12: bundled files are used; SK13: Python scripts run as written --------
def check_bundle(files: dict[str, str]) -> list[Issue]:
    bundled = {p: t for p, t in files.items() if is_bundled(p)}
    issues = []
    if len(bundled) > MAX_BUNDLED:
        issues.append(Issue("SK12", f"{len(bundled)} bundled files: keep it to {MAX_BUNDLED}"))
    for path, text in sorted(bundled.items()):
        skill_file = owner(path)
        relative = path.removeprefix(skill_file.removesuffix("SKILL.md"))
        if skill_file not in files:
            issues.append(Issue("SK12", f"no {skill_file} in the package for it", where=path))
        elif relative not in files[skill_file]:
            issues.append(
                Issue(
                    "SK12",
                    f"{skill_file} never mentions '{relative}', so an agent would never use it: "
                    "say when to run or read it",
                    where=path,
                )
            )
        if path.endswith(".py"):
            try:
                tree = ast.parse(text)
            except SyntaxError as exc:
                issues.append(
                    Issue("SK13", f"Python syntax error on line {exc.lineno}", where=path)
                )
                continue
            if "--self-test" not in text:
                issues.append(
                    Issue(
                        "SK13",
                        "no --self-test: add a tiny built-in sample, with awkward cases, that "
                        "checks the results",
                        severity="warning",
                        where=path,
                    )
                )
            if extra := sorted(_third_party_imports(tree)):
                issues.append(
                    Issue(
                        "SK13",
                        f"needs packages outside Python's standard library ({', '.join(extra)}): "
                        "use the standard library, or say how to install them",
                        severity="warning",
                        where=path,
                    )
                )
    return issues
