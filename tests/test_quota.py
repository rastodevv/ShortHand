"""Quota maths: how many are left, and when the next one frees up."""

from datetime import UTC, datetime, timedelta

from api.jobs.quota import LIMITS, quota

NOW = datetime(2026, 12, 10, 12, 0, tzinfo=UTC)


class Usage:
    def __init__(self, *hours_ago):
        self.times = sorted(NOW - timedelta(hours=h) for h in hours_ago)

    def usage_since(self, user_id, kind, since):
        return [t for t in self.times if t > since]


def test_fresh_account_has_everything_left():
    q = quota(Usage(), "u", "single", NOW)
    assert (q.left, q.next_at) == (1, None)


def test_used_skill_frees_up_a_day_after_it_was_used():
    q = quota(Usage(3), "u", "single", NOW)
    assert q.left == 0 and q.next_at == NOW - timedelta(hours=3) + timedelta(days=1)


def test_use_older_than_the_window_does_not_count():
    assert quota(Usage(25), "u", "single", NOW).left == 1


def test_workflow_window_is_three_days():
    q = quota(Usage(48), "u", "workflow", NOW)
    assert LIMITS["workflow"] == (1, 3) and q.left == 0
    assert q.next_at == NOW - timedelta(hours=48) + timedelta(days=3)
