"""The similarity study's own logic: the two-order judge and finding bundled sub-skills."""

from api.eval.similarity import Verdict, judge, sub_skills


class Judge:
    """Answers 'X', 'Y' or 'tie' in turn, the way the structured model would."""

    def __init__(self, *answers):
        self.answers = list(answers)

    def with_structured_output(self, _schema):
        return self

    def invoke(self, _messages):
        return Verdict(better=self.answers.pop(0), reason="r")


def test_the_same_side_winning_in_both_orders_wins():
    # Run 1 shows Shorthand as X, run 2 shows Claude as X: "X" then "Y" both mean Shorthand.
    assert judge(Judge("X", "Y"), "req", "s", "c")["winner"] == "shorthand"
    assert judge(Judge("Y", "X"), "req", "s", "c")["winner"] == "claude"


def test_picking_whatever_comes_first_is_a_tie():
    assert judge(Judge("X", "X"), "req", "s", "c")["winner"] == "tie"
    assert judge(Judge("tie", "Y"), "req", "s", "c")["winner"] == "tie"


def test_sub_skills_are_found_in_a_package():
    files = {"wf/skills/a/SKILL.md": "A", "scripts/run.py": "x", "skills/b/SKILL.md": "B"}
    assert sub_skills(files) == {"a": "A", "b": "B"}


# -------- The Claude judge: verdicts matched back to sides through the hidden key --------
def test_claude_judge_maps_x_and_y_through_the_key(tmp_path):
    import json

    from api.eval.claude_judge import combine

    key = {
        "pair01-1": {"task": "recipe", "X": "shorthand"},
        "pair01-2": {"task": "recipe", "X": "claude"},
        "pair02-1": {"task": "expenses", "X": "claude"},
        "pair02-2": {"task": "expenses", "X": "shorthand"},
    }
    verdicts = {"pair01-1": "Y", "pair01-2": "X", "pair02-1": "X", "pair02-2": "X"}
    for folder, better in verdicts.items():
        (tmp_path / folder).mkdir()
        (tmp_path / folder / "verdict.json").write_text(
            json.dumps({"better": better, "reason": "r"})
        )
    judged = combine(tmp_path, key)
    assert judged["recipe"]["winner"] == "claude"  # Claude won in both orders
    assert judged["expenses"]["winner"] == "tie"  # whoever was X won: no real preference


# -------- The scorecard: one number per side, from four measures --------
def test_scorecard_counts_wins_ties_rules_and_coverage():
    from api.eval.scorecard import scorecard

    def task(claude_judge, gpt, s_err, c_err, s_cov, c_cov):
        return {
            "claude_judge": {"winner": claude_judge},
            "judge": {"winner": gpt},
            "rule_errors": {"shorthand": {"standard": s_err}, "claude": {"standard": c_err}},
            "claude_covered_by_shorthand": {"share": s_cov},
            "shorthand_covered_by_claude": {"share": c_cov},
        }

    card = scorecard(
        {"tasks": [task("claude", "tie", 0, 1, 0.6, 0.4), task("tie", "shorthand", 0, 0, 0.4, 0.6)]}
    )
    assert card["shorthand"] == {
        "rules": 100.0,
        "claude_judge": 25.0,
        "gpt_judge": 75.0,
        "coverage": 50.0,
        "overall": 62.5,
    }
    assert card["claude"]["rules"] == 50.0 and card["claude"]["claude_judge"] == 75.0


# -------- The outside judge: answers mapped back to sides through the key --------
def test_external_answers_map_through_the_key():
    from api.eval.external_judge import score_answers

    key = {"pair-01": {"task": "t1", "A": "shorthand"}, "pair-02": {"task": "t2", "A": "claude"}}
    answers = [
        {"pair": "pair-01", "better": "B", "scores": {"A": {"safety": 9}, "B": {"safety": 5}}},
        {"pair": "pair-02", "better": "tie", "scores": {"A": {"safety": 7}, "B": {"safety": 8}}},
    ]
    result = score_answers(answers, key)
    assert result["claude"]["wins"] == 1.5 and result["shorthand"]["wins"] == 0.5
    assert result["shorthand"]["criteria"]["safety"] == 8.5  # 9 as A in pair 1, 8 as B in pair 2
    assert result["claude"]["criteria"]["safety"] == 6.0


def test_answers_are_matched_by_the_quoted_request_not_the_label():
    from api.eval.external_judge import match_pairs

    tasks = [
        {"id": "recipe", "request": "I need a skill that scales recipes"},
        {"id": "notes", "request": "Write release notes from PR titles"},
    ]
    key = {
        "pair-01": {"task": "recipe", "A": "shorthand"},
        "pair-02": {"task": "notes", "A": "claude"},
    }
    answers = [
        {"pair": "pair-01", "request_start": "Write release notes from PR"},
        {"pair": "pair-02"},
    ]
    matched = match_pairs(answers, key, tasks)
    assert [m["pair"] for m in matched] == [
        "pair-02",
        "pair-02",
    ]  # quoted request wins; no quote keeps the label


def test_claude_judge_with_one_order_per_pair_takes_that_verdict(tmp_path):
    import json

    from api.eval.claude_judge import combine

    key = {"pair01-1": {"task": "recipe", "X": "claude"}}
    (tmp_path / "pair01-1").mkdir()
    (tmp_path / "pair01-1" / "verdict.json").write_text(json.dumps({"better": "Y", "reason": "r"}))
    assert combine(tmp_path, key)["recipe"]["winner"] == "shorthand"
