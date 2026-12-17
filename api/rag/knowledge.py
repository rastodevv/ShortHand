"""What goes into the knowledge base. Every source has a clear licence (ours, Apache-2.0, MIT)."""

import zipfile

from api.config import BASE_DIR

# -------- Documents: our research, rules and guides, plus two openly licensed skills --------
DOCUMENTS = [
    ("docs/research/Research_Report.md", "Research report"),
    ("docs/RULES.md", "Shorthand rules"),
    ("docs/research/SKILL_WRITING_METHOD.md", "Skill writing method"),
    ("skills/workflow-creator/references/skillflow-v1.md", "skillflow/v1 spec"),
    ("skills/workflow-creator/references/subskill.md", "Sub-skill guide"),
    ("skills/workflow-creator/references/standalone-skill.md", "Standalone skill guide"),
    ("docs/PAPER.md", "Shorthand research paper"),
    ("docs/reference/skills/skill-creator/SKILL.md", "Anthropic skill-creator (Apache-2.0)"),
    ("docs/reference/skills/antigravity-workflows/SKILL.md", "antigravity-workflows (MIT)"),
]
# Approved examples: packages that passed all 29 round-2 checks (docs/research/phase2-runs/).
EXAMPLES = "docs/research/phase2-runs"
# Rejected by our review (scheduling and manual export aren't skills): never teach them.
# The Shopify workflow itself plans those steps, so only its good sub-skills are kept.
REJECTED = {
    "weekly-shopify-sales-report",
    "weekly-shopify-sales-report/skills/friday-schedule",
    "weekly-shopify-sales-report/skills/export-shopify-orders",
}


def load_sources() -> list[tuple[str, str]]:
    """Return (source label, Markdown text) pairs."""
    sources = [(label, (BASE_DIR / path).read_text("utf-8")) for path, label in DOCUMENTS]
    for package in sorted((BASE_DIR / EXAMPLES).glob("*/*.zip")):
        with zipfile.ZipFile(package) as archive:
            for member in sorted(archive.namelist()):
                name = member.removesuffix("/SKILL.md")
                if member.endswith("SKILL.md") and name not in REJECTED:
                    label = f"Approved example: {name}"
                    sources.append((label, archive.read(member).decode("utf-8")))
    for single in sorted((BASE_DIR / EXAMPLES).glob("*/*.md")):
        if single.name != "README.md":
            sources.append((f"Approved example: {single.stem}", single.read_text("utf-8")))
    return sources
