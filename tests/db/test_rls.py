"""Row-level security on the real Supabase database (opt-in: RUN_DB_TESTS=1).

Every test runs inside a transaction that is rolled back, so nothing is left behind.
Run: set RUN_DB_TESTS=1, then  .venv\\Scripts\\python -m pytest tests/db
"""

import json
import os
import uuid

import pytest

psycopg = pytest.importorskip("psycopg")

DB_URL = os.environ.get("SUPABASE_DB_URL", "").strip()
pytestmark = pytest.mark.skipif(
    os.environ.get("RUN_DB_TESTS") != "1" or not DB_URL,
    reason="database tests are opt-in: set RUN_DB_TESTS=1 and SUPABASE_DB_URL",
)

A, B, ADMIN = (str(uuid.uuid4()) for _ in range(3))


# -------- Setup: three users and one row of everything, inside a rolled-back transaction --------
@pytest.fixture(scope="module")
def conn():
    # One connection for all tests: opening one per test took ~8 s each over the network.
    with psycopg.connect(DB_URL) as connection:
        yield connection


@pytest.fixture
def cur(conn):
    with conn.transaction(force_rollback=True):
        with conn.cursor() as c:
            for uid, email in ((A, "a"), (B, "b"), (ADMIN, "admin")):
                c.execute(
                    "insert into auth.users (id, email, aud, role)"
                    " values (%s, %s, 'authenticated', 'authenticated')",
                    (uid, f"{email}-{uid[:8]}@test.invalid"),
                )
            c.execute("update public.profiles set role = 'admin' where id = %s", (ADMIN,))
            for uid in (A, B):
                c.execute(
                    "insert into public.jobs (user_id, kind, request) values (%s, 'single', 'x')",
                    (uid,),
                )
                c.execute(
                    "insert into public.generations (user_id, kind, name, storage_path)"
                    " values (%s, 'single', 'demo', %s)",
                    (uid, f"{uid}/g1/demo.md"),
                )
                c.execute(
                    "insert into storage.objects (bucket_id, name) values ('generations', %s)",
                    (f"{uid}/g1/demo.md",),
                )
                c.execute(
                    "insert into public.quota_usage (user_id, kind, outcome)"
                    " values (%s, 'single', 'delivered')",
                    (uid,),
                )
            c.execute(
                "insert into public.flagged_requests (user_id, layer, reasons, request_start)"
                " values (%s, 'guard', '{test}', 'x')",
                (B,),
            )
            yield c


def as_user(c, uid):
    """Act as a signed-in user, the way Supabase sets it up for each API request."""
    c.execute("reset role")
    claims = json.dumps({"sub": uid, "role": "authenticated"})
    c.execute("select set_config('request.jwt.claims', %s, true)", (claims,))
    c.execute("set local role authenticated")


def as_anon(c):
    c.execute("reset role")
    c.execute("set local role anon")


def count(c, sql, params=()):
    c.execute(sql, params)
    return c.fetchone()[0]


def denied(c, sql, params=()):
    """True if the statement is refused (run in a savepoint so the test can continue)."""
    try:
        with c.connection.transaction():
            c.execute(sql, params)
    except psycopg.errors.InsufficientPrivilege:
        return True
    return False


# -------- Users see only their own rows --------
def test_user_sees_only_own_jobs_and_generations(cur):
    as_user(cur, A)
    assert count(cur, "select count(*) from public.jobs where user_id in (%s, %s)", (A, B)) == 1
    assert count(cur, "select count(*) from public.generations where user_id = %s", (B,)) == 0


def test_user_sees_only_own_profile(cur):
    as_user(cur, A)
    assert (
        count(cur, "select count(*) from public.profiles where id in (%s, %s, %s)", (A, B, ADMIN))
        == 1
    )


def test_profiles_are_created_automatically_at_sign_up(cur):
    assert count(cur, "select count(*) from public.profiles where id in (%s, %s)", (A, B)) == 2


# -------- Admins see everything --------
def test_admin_sees_all_jobs_and_flagged_requests(cur):
    as_user(cur, ADMIN)
    assert count(cur, "select count(*) from public.jobs where user_id in (%s, %s)", (A, B)) == 2
    assert count(cur, "select count(*) from public.flagged_requests where user_id = %s", (B,)) == 1


def test_is_admin_reflects_the_role(cur):
    as_user(cur, A)
    assert count(cur, "select public.is_admin()::int") == 0
    as_user(cur, ADMIN)
    assert count(cur, "select public.is_admin()::int") == 1


# -------- Server-only tables stay hidden from users --------
@pytest.mark.parametrize("table", ["quota_usage", "knowledge_chunks"])
def test_server_only_tables_return_nothing_to_users(cur, table):
    as_user(cur, A)
    assert count(cur, f"select count(*) from public.{table}") == 0


def test_users_cannot_see_flagged_requests(cur):
    as_user(cur, B)  # even the user whose request was flagged
    assert count(cur, "select count(*) from public.flagged_requests") == 0


# -------- Users can't write: everything goes through the server --------
@pytest.mark.parametrize(
    "sql",
    [
        "insert into public.jobs (user_id, kind, request) values (auth.uid(), 'single', 'x')",
        "update public.profiles set role = 'admin' where id = auth.uid()",
        "delete from public.generations where user_id = auth.uid()",
        "insert into public.quota_usage (user_id, kind, outcome)"
        " values (auth.uid(), 'single', 'blocked')",
    ],
)
def test_users_cannot_write(cur, sql):
    as_user(cur, A)
    assert denied(cur, sql)


# -------- Signed-out visitors get nothing --------
@pytest.mark.parametrize("table", ["profiles", "jobs", "generations", "flagged_requests"])
def test_anon_has_no_table_access(cur, table):
    as_anon(cur)
    assert denied(cur, f"select * from public.{table}")


# -------- Storage: own folder only, admins everything --------
def test_user_can_only_list_own_files(cur):
    as_user(cur, A)
    names = (
        "select count(*) from storage.objects where bucket_id = 'generations' and name in (%s, %s)"
    )
    assert count(cur, names, (f"{A}/g1/demo.md", f"{B}/g1/demo.md")) == 1
    as_user(cur, ADMIN)
    assert count(cur, names, (f"{A}/g1/demo.md", f"{B}/g1/demo.md")) == 2


# -------- Data rules in the schema itself --------
def test_unsafe_skill_names_are_rejected_by_the_database(cur):
    with pytest.raises(psycopg.errors.CheckViolation):
        cur.execute(
            "insert into public.generations (user_id, kind, name, storage_path)"
            " values (%s, 'single', '../etc', 'x')",
            (A,),
        )


# -------- Review I1: every table in public must have RLS on --------
def test_every_public_table_has_rls(cur):
    # New tables get full access for anon and authenticated by default; RLS is what blocks it.
    cur.execute(
        "select relname from pg_class"
        " where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity"
    )
    assert cur.fetchall() == []


# -------- Review I2: old blocked requests are deleted, recent ones kept --------
def test_old_flagged_requests_are_deleted(cur):
    cur.execute(
        "insert into public.flagged_requests (user_id, layer, reasons, request_start, created_at)"
        " values (%s, 'guard', '{old}', 'x', now() - interval '100 days')",
        (A,),
    )
    cur.execute("select public.delete_old_flagged_requests(90)")
    assert cur.fetchone()[0] >= 1
    assert count(cur, "select count(*) from public.flagged_requests where user_id = %s", (B,)) == 1


def test_users_cannot_run_the_retention_function(cur):
    as_user(cur, A)
    assert denied(cur, "select public.delete_old_flagged_requests(0)")
