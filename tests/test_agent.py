"""The agent loop with a fake model: real tools, real limits, real validation, no cost."""

import io
import zipfile

import pytest

from api.agent.planner import DraftPlan, draft_plan
from api.agent.run import STEP_LIMIT, run_job, user_message
from api.agent.session import Session
from api.agent.tools import make_tools
from api.validate import Plan
from api.validate.expectations import PlannedStep
from tests.builders import skill, subskills, workflow
from tests.fakes import FakeModel, call, script

PLAN = Plan(
    steps=[PlannedStep(skill="cleaner"), PlannedStep(skill="sender", external=True)],
    final_output="message_id",
)


def write_all():
    """Replies that write a valid workflow and its two sub-skills."""
    files = {"SKILL.md": workflow()} | {f"skills/{n}/SKILL.md": t for n, t in subskills().items()}
    return [call("write_file", path=p, content=c) for p, c in files.items()]


# -------- Happy paths: valid output is packaged --------
def test_single_skill_is_delivered_as_md():
    session = Session("Turn notes into a report", "single")
    model = script(
        call("get_guide"),
        call("write_file", path="SKILL.md", content=skill()),
        call("validate"),
        call("finish", summary="ok"),
    )
    result = run_job(session, model)
    assert result.ok and result.filename == "demo-skill.md"


def test_workflow_is_delivered_as_zip_with_created_skills():
    session = Session("Clean and send notes", "workflow", plan=PLAN)
    result = run_job(session, script(*write_all(), call("validate"), call("finish", summary="ok")))
    names = zipfile.ZipFile(io.BytesIO(result.package)).namelist()
    assert result.filename == "demo-flow.zip" and len(names) == 3


# -------- Fix loop: errors are reported, fixes are accepted, rounds are limited --------
def test_agent_can_fix_after_a_failed_validation():
    session = Session("x", "single")
    bad = skill(description="No trigger words.")
    model = script(
        call("write_file", path="SKILL.md", content=bad),
        call("validate"),
        call("write_file", path="SKILL.md", content=skill()),
        call("validate"),
        call("finish", summary="fixed"),
    )
    assert run_job(session, model).ok and session.validations == 2


def test_fix_rounds_are_capped_in_code():
    session = Session("x", "single", files={"SKILL.md": skill(description="No trigger.")})
    validate = {t.name: t for t in make_tools(session)}["validate"]
    replies = [validate.invoke({}) for _ in range(5)]
    assert session.validations == 3  # first check + 2 fix rounds
    assert replies[3].startswith("Refused")


def test_invalid_result_is_not_packaged():
    session = Session("x", "single")
    model = script(
        call("write_file", path="SKILL.md", content="no header"), call("finish", summary="gave up")
    )
    result = run_job(session, model)
    assert not result.ok and result.issues


# -------- Limits and boundaries --------
@pytest.mark.parametrize(
    "path", ["../evil.md", "skills/../SKILL.md", "README.md", "skills/A/SKILL.md"]
)
def test_write_file_refuses_other_paths(path):
    session = Session("x", "workflow")
    write = {t.name: t for t in make_tools(session)}["write_file"]
    assert write.invoke({"path": path, "content": "x"}).startswith("Refused")
    assert session.files == {}


def test_single_jobs_cannot_write_sub_skills():
    session = Session("x", "single")
    write = {t.name: t for t in make_tools(session)}["write_file"]
    assert write.invoke({"path": "skills/a/SKILL.md", "content": "x"}).startswith("Refused")


def test_looping_model_is_stopped_by_the_step_limit():
    looping = FakeModel(messages=iter([call("get_guide") for _ in range(STEP_LIMIT)]))
    result = run_job(Session("x", "single"), looping)
    assert "step limit" in result.stopped and not result.ok


def test_invalid_pasted_skill_stops_before_any_model_call():
    session = Session("x", "workflow", pasted={"sender": skill(name="someone-else")})
    with pytest.raises(ValueError, match="sender"):
        run_job(session, script())  # the fake model has no replies: it must never be called


# -------- Prompt: user text is marked as data, pasted skills are not re-created --------
def test_user_message_marks_data_and_lists_skills_to_create():
    pasted = {"sender": subskills()["sender"]}
    text = user_message(Session("do it", "workflow", plan=PLAN, pasted=pasted))
    assert "<request>\ndo it\n</request>" in text
    assert '<pasted_skill name="sender">' in text
    assert "Skills to create: cleaner" in text


# -------- Planner: one step means a single skill is recommended --------
def test_planner_recommends_single_for_one_step():
    one = {"steps": [{"skill": "report"}], "final_output": "report", "summary": "Makes a report."}
    model = FakeModel(messages=iter([]), plan=DraftPlan(**one))
    assert draft_plan(model, "make a report").recommended == "single"


# -------- Guides: built from the tested workflow-creator files --------
def test_guides_load_from_the_skill_files():
    from api.agent.guides import guide_for

    assert "skillflow/v1" in guide_for("workflow") and "## Output" in guide_for("single")
