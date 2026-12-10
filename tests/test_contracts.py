"""Field contracts (WF8), rerun safety (WF9) and plan expectations (EX1-EX3)."""

from api.validate import Plan, validate_workflow
from api.validate.contracts import check_contracts
from api.validate.expectations import PlannedStep, check_expectations
from tests.builders import plan, skill, subskills, workflow


def rules(issues):
    return {(i.rule, i.severity) for i in issues}


# -------- WF8: data fields match each skill's Input and Output --------
def test_matching_contracts_pass():
    assert check_contracts(plan(), subskills()) == []


def test_wf8_missing_skill():
    skills = subskills()
    del skills["sender"]
    assert ("WF8", "error") in rules(check_contracts(plan(), skills))


def test_wf8_output_field_not_listed():
    skills = subskills()
    skills["cleaner"] = skill("cleaner", inputs=["notes"], outputs=["summary"])
    issues = check_contracts(plan(), skills)
    assert any(i.rule == "WF8" and "'notes'" in i.message for i in issues)


def test_wf8_input_field_not_listed():
    skills = subskills()
    skills["sender"] = skill("sender", inputs=["body"], outputs=["message_id"])
    assert ("WF8", "error") in rules(check_contracts(plan(), skills))


def test_wf8_no_sections_is_only_a_warning():
    skills = subskills()
    skills["cleaner"] = "---\nname: cleaner\ndescription: Use when x.\n---\nNo sections here.\n"
    assert rules(check_contracts(plan(), skills)) == {("WF8", "warning")}


# -------- WF9: external skills skip done work and offer a preview --------
def test_wf9_unsafe_external_skill_warns():
    skills = subskills()
    skills["sender"] = skill("sender", inputs=["text"], outputs=["message_id"])
    assert ("WF9", "warning") in rules(check_contracts(plan(), skills))


# -------- EX1-EX3: the workflow does what the approved plan promised --------
APPROVED = Plan(
    steps=[PlannedStep(skill="cleaner"), PlannedStep(skill="sender", external=True)],
    final_output="message_id",
)


def test_expectations_met():
    assert check_expectations(APPROVED, plan()) == []


def test_ex1_out_of_order_and_extra_step():
    p = plan()
    p["steps"].reverse()
    p["steps"].append({"id": "x", "skill": "surprise"})
    found = rules(check_expectations(APPROVED, p))
    assert {("EX1", "error"), ("EX1", "warning")} <= found


def test_ex2_missing_final_output():
    p = plan()
    p["outputs"] = {"other": {"$ref": "steps/send/output#/message_id"}}
    assert ("EX2", "error") in rules(check_expectations(APPROVED, p))


def test_ex3_planned_external_step_without_approval():
    p = plan()
    p["steps"][1].update(effect="read", approval=False)
    assert ("EX3", "error") in rules(check_expectations(APPROVED, p))


# -------- Entry point: everything together --------
def test_validate_workflow_end_to_end():
    assert validate_workflow(workflow(), subskills(), approved=APPROVED) == []


def test_pasted_skills_count_as_provided_and_are_checked_leniently():
    created = subskills()
    pasted = {"sender": created.pop("sender").replace("Use when the user asks for it.", "Sends.")}
    assert rules(validate_workflow(workflow(), created, pasted)) == {("SK10", "warning")}


# -------- Review fix B3: a field must be listed, not just mentioned --------
def test_b3_word_in_prose_does_not_count_as_listed_field():
    skills = subskills()
    skills["sender"] = skill("sender", inputs=["body"], outputs=["message_id"]).replace(
        "- `body` (string, required)", "- `body` (string, required): plain text to send"
    )
    issues = check_contracts(plan(), skills)
    assert any(i.rule == "WF8" and "'text'" in i.message for i in issues)


def test_b3_bullet_and_table_listings_count():
    from api.validate.contracts import _mentions

    assert _mentions("- text: the message", "text")
    assert _mentions("| text | string |", "text")
    assert not _mentions("Sends plain text.", "text")
