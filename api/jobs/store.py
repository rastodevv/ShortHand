"""Jobs in Supabase: create, read, run and resume, with expiry (TTL) and a retry limit.

Server-side only (service connection). Every read and write checks the job's owner.
"""

import json

from psycopg.rows import dict_row

TTL = "15 minutes"  # a job not finished by then expires instead of running forever
MAX_ATTEMPTS = 3  # first run + 2 resumes: stops a crashing job from looping
COLUMNS = "id, status, step, kind, request, priority, attempts, plan, state, expires_at, created_at"


# A running job not updated for this long can't still be running: the longest request a
# function may serve is 800 s (Vercel Pro); Hobby stops at 300 s.
STALE_AFTER = 15 * 60


class JobStore:
    def __init__(self, conn):
        self.conn = conn  # autocommit connection
        self.conn.row_factory = dict_row

    # -------- Create and read --------
    def create(self, user_id: str, request: str, kind: str, plan: dict, state: dict) -> dict:
        return self.conn.execute(
            f"insert into public.jobs (user_id, kind, request, plan, state, step, expires_at)"
            f" values (%s, %s, %s, %s, %s, 'choice', now() + interval '{TTL}')"
            f" returning {COLUMNS}",
            (user_id, kind, request, json.dumps(plan), json.dumps(state)),
        ).fetchone()

    def get(self, job_id: str, user_id: str) -> dict | None:
        return self.conn.execute(
            f"select {COLUMNS} from public.jobs where id = %s and user_id = %s",
            (job_id, user_id),
        ).fetchone()

    # -------- Run: claim the job atomically, so two tabs can't run it twice --------
    def claim(self, job_id: str, user_id: str, kind: str, state: dict) -> dict | None:
        """Mark the job running if it may run now; None if it's expired, busy, done or used up.

        A job still "running" but untouched for longer than any request can run was cut off
        (a function time limit), so it may run again.
        """
        self.expire_old()
        return self.conn.execute(
            f"update public.jobs set status = 'running', step = 'agent', kind = %s,"
            f" state = state || %s, attempts = attempts + 1, updated_at = now()"
            f" where id = %s and user_id = %s and (status in ('planned', 'failed')"
            f" or (status = 'running' and updated_at < now() - %s * interval '1 second'))"
            f" and expires_at > now() and attempts < %s returning {COLUMNS}",
            (kind, json.dumps(state), job_id, user_id, STALE_AFTER, MAX_ATTEMPTS),
        ).fetchone()

    def finish(self, job_id: str, ok: bool, result: dict) -> None:
        self.conn.execute(
            "update public.jobs set status = %s, step = %s, state = state || %s,"
            " updated_at = now() where id = %s",
            ("succeeded" if ok else "failed", "done", json.dumps({"result": result}), job_id),
        )

    # -------- Safety log: blocked requests, for admin review --------
    def log_flagged(self, user_id, layer, reasons, flags, request, documents) -> None:
        self.conn.execute(
            "insert into public.flagged_requests"
            " (user_id, layer, reasons, hints, request_start, documents)"
            " values (%s, %s, %s, %s, %s, %s)",
            (user_id, layer, reasons, flags, request[:300], documents),
        )

    def list_flagged(self, limit: int = 100) -> list[dict]:
        """For the admin review page: newest first."""
        return self.conn.execute(
            "select id, user_id, layer, reasons, hints, request_start, documents, created_at"
            " from public.flagged_requests order by created_at desc limit %s",
            (limit,),
        ).fetchall()

    # -------- Accounts: role and quota usage --------
    def is_admin(self, user_id: str) -> bool:
        row = self.conn.execute(
            "select role from public.profiles where id = %s", (user_id,)
        ).fetchone()
        return bool(row) and row["role"] == "admin"

    def usage_since(self, user_id: str, kind: str, since) -> list:
        """Times of counted requests (delivered or blocked) of this kind since `since`."""
        rows = self.conn.execute(
            "select created_at from public.quota_usage"
            " where user_id = %s and kind = %s and created_at > %s order by created_at",
            (user_id, kind, since),
        ).fetchall()
        return [row["created_at"] for row in rows]

    def record_usage(self, user_id: str, kind: str, outcome: str) -> None:
        self.conn.execute(
            "insert into public.quota_usage (user_id, kind, outcome) values (%s, %s, %s)",
            (user_id, kind, outcome),
        )

    # -------- Saved work: one row per delivered skill or workflow --------
    def save_generation(self, user_id, job_id, kind, name, storage_path) -> dict:
        return self.conn.execute(
            "insert into public.generations (user_id, job_id, kind, name, storage_path)"
            " values (%s, %s, %s, %s, %s) returning id, kind, name, storage_path, created_at",
            (user_id, job_id, kind, name, storage_path),
        ).fetchone()

    def list_generations(self, user_id: str | None) -> list[dict]:
        """A user's own work, newest first; None lists everyone's (admin review)."""
        return self.conn.execute(
            "select id, user_id, kind, name, storage_path, created_at from public.generations"
            " where %s::uuid is null or user_id = %s::uuid order by created_at desc limit 200",
            (user_id, user_id),
        ).fetchall()

    def get_generation(self, generation_id: str) -> dict | None:
        return self.conn.execute(
            "select id, user_id, kind, name, storage_path, created_at from public.generations"
            " where id = %s",
            (generation_id,),
        ).fetchone()

    # -------- TTL and crash recovery --------
    def expire_old(self) -> int:
        """Unfinished jobs past their TTL become 'expired' and are never retried."""
        rows = self.conn.execute(
            "update public.jobs set status = 'expired', updated_at = now()"
            " where status in ('planned', 'running', 'failed') and expires_at <= now()"
            " returning id"
        ).fetchall()
        return len(rows)

    def recover_after_crash(self) -> list[dict]:
        """At startup: jobs left 'running' by a crash become 'failed' (resumable), and are
        listed by priority, then age, so the most important ones are resumed first.

        Only jobs untouched for longer than any request can run: on Vercel every new instance
        starts up, while other instances may still be running their own jobs.
        """
        self.expire_old()
        self.conn.execute(
            "update public.jobs set status = 'failed', step = 'interrupted', updated_at = now()"
            " where status = 'running' and updated_at < now() - %s * interval '1 second'",
            (STALE_AFTER,),
        )
        return self.conn.execute(
            f"select {COLUMNS} from public.jobs where status = 'failed' and step = 'interrupted'"
            f" order by priority desc, created_at"
        ).fetchall()
