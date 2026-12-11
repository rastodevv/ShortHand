"""Bundled scripts and references: where they may go, the rules (SK12, SK13), and delivery."""

import io
import zipfile

import pytest

from api.agent.guides import guide_for
from api.agent.session import Session
from api.package import package_single, package_workflow
from api.validate.bundle import check_bundle
from tests.builders import skill, workflow

SELF_TESTED = "import csv\n# run with --self-test to check a tiny sample\nprint('ok')\n"
USES_SCRIPT = skill(name="expense-summary", body_extra="Run `python scripts/totals.py file.csv`.\n")


def rules(files):
    return [(i.rule, i.severity) for i in check_bundle(files)]


# -------- Where bundled files may be written --------
@pytest.mark.parametrize(
    "path, single, workflow_ok",
    [
        ("scripts/totals.py", True, True),
        ("references/units.md", True, True),
        ("skills/csv-reader/scripts/parse.py", False, True),  # a sub-skill's own folder
        ("scripts/../../etc/passwd", False, False),
        ("scripts/run.exe", False, False),
        ("scripts/Totals.py", False, False),
        ("notes/totals.py", False, False),
    ],
)
def test_allowed_bundle_paths(path, single, workflow_ok):
    assert Session("x", "single").allowed_path(path) is single
    assert Session("x", "workflow").allowed_path(path) is workflow_ok


# -------- SK12: a bundled file must be mentioned by its skill --------
def test_a_mentioned_script_that_parses_passes():
    files = {"SKILL.md": USES_SCRIPT, "scripts/totals.py": SELF_TESTED}
    assert rules(files) == []


def test_an_unmentioned_file_is_an_error():
    files = {"SKILL.md": skill(), "references/units.md": "1 cup = 237 ml"}
    assert rules(files) == [("SK12", "error")]


def test_a_sub_skill_file_needs_that_sub_skill_in_the_package():
    files = {"SKILL.md": workflow(), "skills/missing/scripts/x.py": "print(1)\n"}
    assert ("SK12", "error") in rules(files)


def test_a_sub_skill_file_is_checked_against_its_own_skill_md():
    sub = skill(name="csv-reader", body_extra="Run `scripts/parse.py`.\n")
    files = {
        "SKILL.md": workflow(),
        "skills/csv-reader/SKILL.md": sub,
        "skills/csv-reader/scripts/parse.py": SELF_TESTED,
    }
    assert rules(files) == []


def test_too_many_files_is_an_error():
    files = {"SKILL.md": " ".join(f"references/r{n}.md" for n in range(11))}
    files |= {f"references/r{n}.md": "x" for n in range(11)}
    assert ("SK12", "error") in rules(files)


# -------- SK13: scripts parse; outside packages only warn --------
def test_a_script_with_a_syntax_error_is_an_error():
    files = {"SKILL.md": USES_SCRIPT, "scripts/totals.py": "def broken(:\n"}
    assert rules(files) == [("SK13", "error")]


def test_third_party_imports_warn_but_stdlib_and_relative_dont():
    code = "import csv, json\nfrom decimal import Decimal\nfrom . import helpers\nimport pandas\n"
    code += "# --self-test\n"
    assert rules({"SKILL.md": USES_SCRIPT, "scripts/totals.py": code}) == [("SK13", "warning")]


# -------- Delivery: a single skill with files becomes a .zip --------
def test_single_skill_with_a_script_is_a_zip_holding_both():
    name, data = package_single(USES_SCRIPT, {"scripts/totals.py": "print(1)\n"})
    assert name == "expense-summary.zip"
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        assert sorted(archive.namelist()) == [
            "expense-summary/SKILL.md",
            "expense-summary/scripts/totals.py",
        ]


def test_single_skill_without_files_stays_one_md():
    assert package_single(USES_SCRIPT, {})[0] == "expense-summary.md"


def test_unsafe_bundled_paths_never_reach_the_zip():
    with pytest.raises(ValueError):
        package_single(USES_SCRIPT, {"../evil.py": "x"})


def test_workflow_zip_includes_bundled_files():
    name, data = package_workflow(workflow(), {}, {"references/notes.md": "n"})
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        assert f"{name.removesuffix('.zip')}/references/notes.md" in archive.namelist()


# -------- The session's own check includes the bundle --------
def test_session_issues_include_bundle_rules():
    session = Session("x", "single")
    session.files = {"SKILL.md": skill(), "scripts/x.py": "print(1)\n"}
    assert "SK12" in {i.rule for i in session.issues()}


# -------- The guide teaches what the study found --------
def test_single_skill_guide_asks_for_triggers_scripts_edge_cases_and_checked_examples():
    guide = guide_for("single")
    for words in ("description that triggers", "scripts/", "## Edge cases", "checked example"):
        assert words in guide
    assert (
        "Return exactly these fields" not in guide
    )  # the workflow-step contract isn't for chat use


# -------- The whole loop, with a fake model: skill + script in, .zip out --------
def test_an_agent_run_that_writes_a_script_delivers_a_zip():
    from api.agent.run import run_job
    from tests.fakes import call, script

    model = script(
        call("write_file", path="SKILL.md", content=USES_SCRIPT),
        call("write_file", path="scripts/totals.py", content="import csv\nprint('ok')\n"),
        call("validate"),
        call("finish", summary="ok"),
    )
    result = run_job(Session("Summarise my expenses CSV", "single"), model)
    assert result.ok and result.filename == "expense-summary.zip"


# -------- Improvement round 2: the gaps the second comparison found --------
def test_guides_cover_round_two_gaps():
    single, workflow_guide = guide_for("single"), guide_for("workflow")
    for words in ("Real knowledge, written down", "Messy input, handled", "Sensible defaults"):
        assert words in single
    assert "includes oven temperatures" in single  # don't narrow "all units"
    assert "Defaults, not demands" in workflow_guide
    assert "an unclear result counts as a fail" in workflow_guide
    assert "re-read the request" in single and "re-read the request" in workflow_guide


def test_planner_is_told_to_use_as_few_steps_as_needed():
    from api.agent.planner import PLAN_PROMPT

    assert "Make it ONE step" in PLAN_PROMPT and "doesn't earn its place" in PLAN_PROMPT


def test_a_script_without_a_self_test_gets_a_warning():
    files = {"SKILL.md": USES_SCRIPT, "scripts/totals.py": "print('ok')\n"}
    assert rules(files) == [("SK13", "warning")]


def test_workflow_guide_asks_for_steps_in_plain_words_and_explains_refs():
    guide = guide_for("workflow")
    assert "## Steps in plain words" in guide and "A `$ref` such as" in guide
    single = guide_for("single")
    assert "--self-test" in single and "Check before you use it" in single
