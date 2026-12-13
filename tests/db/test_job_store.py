"""The job store's SQL on the real database (opt-in: RUN_DB_TESTS=1). Everything is rolled back."""

import os
import uuid

import pytest

from api.jobs.store import MAX_ATTEMPTS, JobStore

psycopg = pytest.importorskip("psycopg")
DB_URL = os.environ.get("SUPABASE_DB_URL", "").strip()
pytestmark = pytest.mark.skipif(
    os.environ.get("RUN_DB_TESTS") != "1" or not DB_URL,
    reason="database tests are opt-in: set RUN_DB_TESTS=1 and SUPABASE_DB_URL",
)
USER = str(uuid.uuid4())


@pytest.fixture
def store():
    with psycopg.connect(DB_URL) as conn, conn.transaction(force_rollback=True):
        conn.execute(
            "insert into auth.users (id, email, aud, role)"
            " values (%s, %s, 'authenticated', 'authenticated')",
            (USER, f"jobs-{USER[:8]}@test.invalid"),
        )
        yield JobStore(conn)


def new(store):
    return store.create(USER, "make a report skill", "single", {"steps": []}, {"pasted": {}})


def test_claim_runs_a_job_once(store):
    job = new(store)
    assert store.claim(job["id"], USER, "single", {"kind": "single"})["status"] == "running"
    assert store.claim(job["id"], USER, "single", {}) is None  # already running


def test_other_users_cannot_claim_or_read(store):
    job = new(store)
    other = str(uuid.uuid4())
    assert store.get(job["id"], other) is None
    assert store.claim(job["id"], other, "single", {}) is None


def test_expired_jobs_are_marked_and_never_run(store):
    job = new(store)
    store.conn.execute(
        "update public.jobs set expires_at = now() - interval '1 second' where id = %s",
        (job["id"],),
    )
    assert store.claim(job["id"], USER, "single", {}) is None
    assert store.get(job["id"], USER)["status"] == "expired"


def test_attempts_are_limited(store):
    job = new(store)
    store.conn.execute(
        "update public.jobs set status = 'failed', attempts = %s where id = %s",
        (MAX_ATTEMPTS, job["id"]),
    )
    assert store.claim(job["id"], USER, "single", {}) is None


def test_crash_recovery_lists_interrupted_jobs_by_priority(store):
    low, high = new(store), new(store)
    for job, priority in ((low, 0), (high, 5)):
        store.claim(job["id"], USER, "single", {})
        store.conn.execute(
            "update public.jobs set priority = %s where id = %s", (priority, job["id"])
        )
        # Older than any request can run, so nothing can still be working on it.
        store.conn.execute(
            "update public.jobs set updated_at = now() - interval '1 hour' where id = %s",
            (job["id"],),
        )
    interrupted = [j for j in store.recover_after_crash() if j["id"] in (low["id"], high["id"])]
    assert [j["id"] for j in interrupted] == [high["id"], low["id"]]
    assert all(j["status"] == "failed" for j in interrupted)


def test_a_job_cut_off_by_a_time_limit_can_run_again_once_stale(store):
    job = new(store)
    assert store.claim(job["id"], USER, "single", {}) is not None
    assert store.claim(job["id"], USER, "single", {}) is None  # still running
    store.conn.execute(
        "update public.jobs set updated_at = now() - interval '1 hour' where id = %s", (job["id"],)
    )
    assert store.claim(job["id"], USER, "single", {}) is not None


def test_crash_recovery_leaves_jobs_another_instance_is_running(store):
    job = new(store)
    store.claim(job["id"], USER, "single", {})  # just claimed: updated now
    store.recover_after_crash()
    assert store.get(job["id"], USER)["status"] == "running"


def test_finish_and_flag_log(store):
    job = new(store)
    store.finish(job["id"], True, {"ok": True, "filename": "x.md"})
    assert store.get(job["id"], USER)["state"]["result"]["filename"] == "x.md"
    store.log_flagged(USER, "guard", ["Steals passwords."], ["hint"], "make a stealer", [])
    count = store.conn.execute(
        "select count(*) as n from public.flagged_requests where user_id = %s", (USER,)
    ).fetchone()["n"]
    assert count == 1


# -------- Phase 7: roles, quota usage and saved work --------
def test_roles_usage_and_generations(store):
    assert store.is_admin(USER) is False
    store.conn.execute("update public.profiles set role = 'admin' where id = %s", (USER,))
    assert store.is_admin(USER) is True

    store.record_usage(USER, "single", "delivered")
    from datetime import UTC, datetime, timedelta

    assert len(store.usage_since(USER, "single", datetime.now(UTC) - timedelta(days=1))) == 1
    assert store.usage_since(USER, "workflow", datetime.now(UTC) - timedelta(days=3)) == []

    job = new(store)
    row = store.save_generation(USER, job["id"], "single", "weekly-report", f"{USER}/g/x.md")
    assert store.get_generation(row["id"])["name"] == "weekly-report"
    assert [g["id"] for g in store.list_generations(USER)] == [row["id"]]
    assert row["id"] in [g["id"] for g in store.list_generations(None)]  # admin view
    assert store.list_generations(str(uuid.uuid4())) == []


# -------- Rate limits shared by every server instance (public.rate_hit) --------
def test_rate_hits_count_in_the_database(store):
    key = f"test:{uuid.uuid4()}"
    hit = "select public.rate_hit(%s, 2, 60) as wait"
    waits = [store.conn.execute(hit, (key,)).fetchone()["wait"] for _ in range(3)]
    assert waits[:2] == [0, 0]
    assert 0 < waits[2] <= 60  # the third hit waits for the oldest to leave the window
    store.conn.execute("delete from public.rate_hits where key = %s", (key,))
