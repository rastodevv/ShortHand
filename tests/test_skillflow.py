"""Workflow plan rules (WF1-WF7): one passing and at least one failing case per rule."""

import copy

import pytest

from api.validate.frontmatter import parse_skill
from api.validate.skillflow import check_plan
from tests.builders import plan, workflow


def rules(plan_dict):
    body = parse_skill(workflow(plan_dict))[1]
    return {(i.rule, i.severity) for i in check_plan(body)[1]}


# -------- Valid plan passes cleanly --------
def test_valid_plan_has_no_issues():
    assert rules(plan()) == set()


# -------- WF1: exactly one parseable plan in the right format --------
@pytest.mark.parametrize(
    "body", ["# no plan", "```yaml\na: 1\n```\n```yaml\nb: 2\n```", "```yaml\n[x\n```"]
)
def test_wf1_zero_two_or_broken_blocks(body):
    assert ("WF1", "error") in {(i.rule, i.severity) for i in check_plan(body)[1]}


def test_wf1_unknown_key_and_wrong_schema():
    p = plan()
    p["extra"] = 1
    p["schema_version"] = "v2"
    assert ("WF1", "error") in rules(p)


def test_wf1_comma_in_flow_map_gets_a_hint():
    body = (
        "```yaml\nschema_version: skillflow/v1\nid: x\n"
        "inputs:\n  url: {type: string, required: true, description: A site, e.g. https://a.com}\n"
        "steps: []\noutputs: {}\n```"
    )
    messages = [i.message for i in check_plan(body)[1]]
    assert any("comma inside" in m for m in messages)


def test_wf1_bad_input_type_and_required():
    p = plan()
    p["inputs"]["notes"] = {"type": "text", "required": "yes"}
    assert ("WF1", "error") in rules(p)


def test_wf1_ref_binding_must_be_alone():
    p = plan()
    p["steps"][0]["with"]["notes"] = {"$ref": "inputs#/notes", "default": "x"}
    assert ("WF1", "error") in rules(p)


def test_wf1_when_grammar():
    p = plan()
    p["steps"][1]["when"] = {"gt": [1, 2]}
    assert ("WF1", "error") in rules(p)


# -------- WF2: step ids are valid and unique --------
def test_wf2_duplicate_id():
    p = plan()
    p["steps"][1]["id"] = "clean"
    assert ("WF2", "error") in rules(p)


# -------- WF3: needs and $refs point to inputs or earlier steps --------
@pytest.mark.parametrize(
    "ref", ["inputs#/missing", "steps/later/output#/x", "steps/send/output#/x", "http://x"]
)
def test_wf3_bad_references(ref):
    p = plan()
    p["steps"][0]["with"]["notes"] = {"$ref": ref}
    assert ("WF3", "error") in rules(p)


def test_wf3_needs_must_be_earlier():
    p = plan()
    p["steps"][0]["needs"] = ["send"]
    assert ("WF3", "error") in rules(p)


# -------- WF4: external steps ask first and never retry --------
def test_wf4_external_without_approval():
    p = plan()
    del p["steps"][1]["approval"]
    assert ("WF4", "error") in rules(p)


def test_wf4_external_retry():
    p = plan()
    p["steps"][1]["on_error"] = "retry"
    assert ("WF4", "error") in rules(p)


# -------- WF5: bounded retries --------
def test_wf5_retry_on_read_step_is_fine():
    p = plan()
    p["steps"][0].update(on_error="retry", max_attempts=3)
    assert rules(p) == set()


@pytest.mark.parametrize("change", [{"max_attempts": 2}, {"on_error": "retry", "max_attempts": 9}])
def test_wf5_bad_max_attempts(change):
    p = plan()
    p["steps"][0].update(change)
    assert ("WF5", "error") in rules(p)


# -------- WF6: nothing reads a step that may be skipped --------
def conditional_plan():
    p = plan()
    p["steps"][0]["when"] = {"eq": [{"$ref": "inputs#/notes"}, "go"]}
    return p


def test_wf6_unconditional_reader_of_skippable_step():
    assert ("WF6", "error") in rules(conditional_plan())


def same_condition_plan():
    p = conditional_plan()
    # deepcopy: a shared object would be dumped as a YAML alias, which the loader refuses
    p["steps"][1]["when"] = copy.deepcopy(p["steps"][0]["when"])
    return p


def test_wf6_reader_with_same_condition_is_fine():
    body = parse_skill(workflow(same_condition_plan()))[1]
    step_issues = [i for i in check_plan(body)[1] if i.where == "step send"]
    assert step_issues == []


def test_wf6_output_reading_skippable_step():
    # outputs always run, so they may never read a step that can be skipped
    assert ("WF6", "error") in rules(same_condition_plan())


# -------- WF7: every step has a goal and a checkable done_when --------
def test_wf7_empty_done_when():
    p = plan()
    p["steps"][0]["done_when"] = "  "
    assert ("WF7", "error") in rules(p)


# -------- Review fixes (2026-12-10) --------
def test_b1_needs_as_text_gives_one_clear_error():
    p = plan()
    p["steps"][1]["needs"] = "clean"
    body = parse_skill(workflow(p))[1]
    issues = check_plan(body)[1]
    assert [i.rule for i in issues] == ["WF1"] and "list" in issues[0].message


def test_b2_max_attempts_true_is_rejected():
    p = plan()
    p["steps"][0].update(on_error="retry", max_attempts=True)
    assert ("WF5", "error") in rules(p)
