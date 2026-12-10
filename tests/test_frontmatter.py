"""Header rules (SK01-SK11): one passing and at least one failing case per rule."""

import pytest

from api.validate.frontmatter import check_skill
from tests.builders import skill


def rules(text, **kwargs):
    return {(i.rule, i.severity) for i in check_skill(text, **kwargs)}


# -------- Valid input passes cleanly --------
def test_valid_skill_has_no_issues():
    assert check_skill(skill(), folder="demo-skill") == []


def test_windows_line_endings_and_bom_are_accepted():
    assert check_skill("﻿" + skill().replace("\n", "\r\n")) == []


# -------- SK01: header delimiters and shape --------
@pytest.mark.parametrize("text", ["# no header\n", "---\nname: x\n", "---\n- a\n- b\n---\nbody"])
def test_sk01_missing_or_malformed_header(text):
    assert ("SK01", "error") in rules(text)


# -------- SK02: name and description exist --------
def test_sk02_missing_name():
    assert ("SK02", "error") in rules("---\ndescription: Use when x.\n---\n")


def test_sk02_missing_description():
    assert ("SK02", "error") in rules("---\nname: a\n---\n")


# -------- SK03: name format and folder match --------
@pytest.mark.parametrize("name", ["Bad-Name", "-lead", "trail-", "two--hyphens", "a" * 65, "yes"])
def test_sk03_bad_names(name):
    found = rules(skill(name=name))
    assert ("SK03", "error") in found or ("SK02", "error") in found  # "yes" parses as true


def test_sk03_name_must_match_folder():
    assert ("SK03", "error") in rules(skill(name="one"), folder="two")


# -------- SK04: description length --------
def test_sk04_description_too_long():
    assert ("SK04", "error") in rules(skill(description="Use when " + "x" * 1100))


# -------- SK05 / SK06: optional field types --------
def test_sk05_metadata_values_must_be_text():
    assert ("SK05", "error") in rules(skill(header_extra="metadata:\n  version: 1.0"))


def test_sk05_quoted_metadata_passes():
    assert rules(skill(header_extra='metadata:\n  version: "1.0"')) == set()


def test_sk05_unknown_field_only_warns():
    assert ("SK05", "warning") in rules(skill(header_extra="color: red"))


def test_sk06_license_must_be_text():
    assert ("SK06", "error") in rules(skill(header_extra="license: [MIT]"))


# -------- SK07: optional Claude profile --------
def test_sk07_reserved_word_only_with_claude_profile():
    text = skill(name="claude-helper")
    assert ("SK07", "error") in rules(text, claude_profile=True)
    assert rules(text) == set()


# -------- SK08: long body warns --------
def test_sk08_long_body_warns():
    assert ("SK08", "warning") in rules(skill(body_extra="line\n" * 600))


# -------- SK09: unsafe or invalid YAML --------
@pytest.mark.parametrize(
    "header",
    [
        "name: a\nname: b\ndescription: Use when x.",  # duplicate key
        "name: a\ndescription: [unclosed",  # broken YAML
        "name: !!python/object:os.system x\ndescription: Use when x.",  # code tag
    ],
)
def test_sk09_unsafe_yaml(header):
    assert ("SK09", "error") in rules(f"---\n{header}\n---\n")


# -------- SK10: says when to use the skill --------
def test_sk10_missing_use_when_is_error_for_created_skills():
    assert ("SK10", "error") in rules(skill(description="Does a thing."))


def test_sk10_only_warns_for_pasted_skills():
    assert rules(skill(description="Does a thing."), strict=False) == {("SK10", "warning")}


# -------- SK11: size limit --------
def test_sk11_oversized_file():
    assert rules(skill(body_extra="x" * 120_000)) == {("SK11", "error")}


# -------- Phase 5 fixes: natural "use when" wordings, and the YAML comment trap --------
@pytest.mark.parametrize(
    "description",
    [
        "Does X. Use this whenever the user pastes notes.",
        "Does X. Use it when asked.",
        "Does X. Use this skill when reports are due.",
    ],
)
def test_sk10_accepts_natural_wordings(description):
    assert rules(skill(description=description)) == set()


def test_sk10_explains_when_a_hash_cut_the_description():
    text = skill(description="Posts to the #sales channel. Use when asked.")
    messages = [i.message for i in check_skill(text)]
    assert any("YAML comment" in m for m in messages)
