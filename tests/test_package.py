"""Delivery: one .md for a single skill, a .zip for a workflow."""

import io
import zipfile

import pytest

from api.package import package_single, package_workflow
from tests.builders import skill, subskills, workflow


def test_single_skill_is_one_md_file():
    name, data = package_single(skill(name="weekly-report"))
    assert name == "weekly-report.md"
    assert data.decode("utf-8").startswith("---\nname: weekly-report")


def test_workflow_zip_holds_workflow_and_created_skills_only():
    name, data = package_workflow(workflow(), subskills())
    files = sorted(zipfile.ZipFile(io.BytesIO(data)).namelist())
    assert name == "demo-flow.zip"
    assert files == [
        "demo-flow/SKILL.md",
        "demo-flow/skills/cleaner/SKILL.md",
        "demo-flow/skills/sender/SKILL.md",
    ]


@pytest.mark.parametrize("bad", ["../escape", "a/b", "C:\\x", "", "UPPER"])
def test_unsafe_sub_skill_names_are_refused(bad):
    with pytest.raises(ValueError):
        package_workflow(workflow(), {bad: skill()})


def test_unsafe_workflow_name_is_refused():
    with pytest.raises(ValueError):
        package_single(skill(name="../../etc"))


# -------- Phase 7: only .md and .zip are ever stored --------
@pytest.mark.parametrize("name", ["x.exe", "x.md.exe", "x", "x.html"])
def test_storage_refuses_other_file_types(name):
    from api.storage import content_type

    with pytest.raises(ValueError):
        content_type(name)


def test_storage_types_for_our_files():
    from api.storage import content_type

    assert content_type("a.md") == "text/markdown" and content_type("a.zip") == "application/zip"
