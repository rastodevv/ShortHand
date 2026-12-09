"""Real packages from our round-2 evaluation (tests/fixtures/README.md)."""

from pathlib import Path

from api.validate import errors, validate_workflow

FIXTURES = Path(__file__).parent / "fixtures"


def load(package):
    root = FIXTURES / package
    created = {p.parent.name: p.read_text("utf-8") for p in root.glob("skills/*/SKILL.md")}
    return (root / "SKILL.md").read_text("utf-8"), created


def test_good_package_passes_every_rule():
    assert validate_workflow(*load("shopify-good")) == []


def test_real_generator_mistakes_are_caught():
    issues = errors(validate_workflow(*load("blog-comma-bug")))
    messages = " ".join(i.message for i in issues)
    assert "comma inside" in messages  # description split into a bogus key
    assert "'deep-research' was not provided" in messages  # installed skill, not pasted


def test_pasting_the_installed_skills_clears_the_missing_skill_errors():
    workflow_text, created = load("blog-comma-bug")
    stub = "---\nname: {0}\ndescription: Use when needed.\n---\n"
    pasted = {n: stub.format(n) for n in ("deep-research", "seo-content-writer", "seo-audit")}
    issues = errors(validate_workflow(workflow_text, created, pasted))
    assert not any("was not provided" in i.message for i in issues)
