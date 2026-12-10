"""The job API. Long steps stream Server-Sent Events: task ticks, live tokens, then the result.

Flow (SPEC.md): POST /api/jobs (safety + plan) -> POST /api/jobs/{id}/run (the user's choice)
-> GET /api/jobs/{id}/download. If a run is interrupted, POST /api/jobs/{id}/resume.
"""

import asyncio
import base64
import json
from contextlib import contextmanager
from dataclasses import dataclass
from functools import cache, partial
from typing import Literal

import psycopg
from fastapi import APIRouter, Depends, Header, HTTPException, Response
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from api.agent.planner import DraftPlan, draft_plan
from api.agent.session import Session
from api.auth import user_id_from_token
from api.config import supabase_db_url
from api.flow.stream import stream_job
from api.flow.tasks import before_plan, list_event, task_event
from api.guard import check_input
from api.jobs.store import JobStore

router = APIRouter(prefix="/api")
MAX_REQUEST = 200_000


# -------- Inputs --------
class NewJob(BaseModel):
    request: str = Field(min_length=1, max_length=MAX_REQUEST)
    pasted: dict[str, str] = Field(default_factory=dict)  # skill name -> SKILL.md text


class RunChoice(BaseModel):
    kind: Literal["single", "workflow"]  # the user's button
    pasted: dict[str, str] = Field(default_factory=dict)  # skills pasted after the plan


# -------- Dependencies (tests replace these) --------
def get_user(authorization: str = Header("")) -> str:
    token = authorization.removeprefix("Bearer ").strip()
    user_id = user_id_from_token(token) if token else None
    if not user_id:
        raise HTTPException(401, "Sign in first.")
    return user_id


@contextmanager
def open_store():
    conn = psycopg.connect(supabase_db_url(), autocommit=True)
    try:
        yield JobStore(conn)
    finally:
        conn.close()


def get_store_opener():
    # A function, not an open store: the stream outlives the request handler.
    return open_store


@dataclass
class Services:
    model: object  # main agent and planner (main key)
    moderation: object  # OpenAI client (safety key)
    guard_model: object  # guard agent (safety key)
    search: object  # knowledge search with reranker, or None


@cache
def get_services() -> Services:
    from api.agent.cli import build_guard, build_model  # built once, on first use
    from api.rag.cli import build_search

    model = build_model()
    moderation, guard_model = build_guard()
    return Services(model, moderation, guard_model, build_search(reranker=model))


def sse(event: dict) -> str:
    return f"event: {event['type']}\ndata: {json.dumps(event, default=str)}\n\n"


def stream(events) -> StreamingResponse:
    return StreamingResponse(events, media_type="text/event-stream")


# -------- Step 1: safety check, then the plan --------
@router.post("/jobs")
async def new_job(
    body: NewJob,
    user: str = Depends(get_user),
    opener=Depends(get_store_opener),
    svc: Services = Depends(get_services),
):
    async def events():
        yield sse(list_event(before_plan()))
        yield sse(task_event("safety", "running"))
        with opener() as store:
            log = partial(store.log_flagged, user)
            safety = await asyncio.to_thread(
                check_input, body.request, body.pasted, svc.moderation, svc.guard_model, log
            )
        if not safety.allowed:
            yield sse(task_event("safety", "failed"))
            yield sse({"type": "blocked", "layer": safety.layer, "reasons": safety.reasons})
            return
        yield sse(task_event("safety", "done"))
        yield sse(task_event("plan", "running"))
        plan = await asyncio.to_thread(draft_plan, svc.model, body.request)
        with opener() as store:
            job = store.create(
                user, body.request, plan.recommended, plan.model_dump(), {"pasted": body.pasted}
            )
        yield sse(task_event("plan", "done"))
        yield sse(
            {
                "type": "plan",
                "job_id": str(job["id"]),
                "plan": plan.model_dump(),
                "recommended": plan.recommended,
            }
        )

    return stream(events())


# -------- Step 2: the user's choice, then the agent (also used to resume) --------
async def _run(job_id: str, user: str, kind: str, pasted: dict, opener, svc: Services):
    with opener() as store:
        job = store.get(job_id, user)
        if job is None:
            raise HTTPException(404, "Job not found.")
        known = job["state"].get("pasted", {})
        new = {name: text for name, text in pasted.items() if known.get(name) != text}
        if new:  # skills pasted after the plan haven't been safety-checked yet
            log = partial(store.log_flagged, user)
            safety = await asyncio.to_thread(
                check_input,
                "(skills pasted for an approved plan)",
                new,
                svc.moderation,
                svc.guard_model,
                log,
            )
            if not safety.allowed:
                raise HTTPException(403, {"layer": safety.layer, "reasons": safety.reasons})
        all_pasted = known | pasted
        job = store.claim(job_id, user, kind, {"kind": kind, "pasted": all_pasted})
    if job is None:
        raise HTTPException(
            409, "This job can't run now: it's running, finished, expired or out of attempts."
        )

    plan = DraftPlan(**job["plan"])
    session = Session(job["request"], kind, plan=plan, pasted=all_pasted)

    async def events():
        result = {"type": "result", "ok": False}
        try:
            async for event in stream_job(session, svc.model, svc.search):
                if event["type"] == "result":
                    result = event
                yield sse(event)
        except ValueError as exc:  # a pasted skill must be fixed first (our own message)
            yield sse({"type": "error", "message": str(exc)})
        except Exception as exc:  # never show raw errors: they can contain request details
            yield sse(
                {"type": "error", "message": f"The job stopped ({type(exc).__name__}). Resume it."}
            )
        finally:
            # shortcut: the package is kept in jobs.state (base64, a few KB); Phase 7 moves
            # delivered files to Supabase Storage with a generations row.
            with opener() as store:
                store.finish(job_id, result["ok"], result)

    return stream(events())


@router.post("/jobs/{job_id}/run")
async def run_job(
    job_id: str,
    body: RunChoice,
    user: str = Depends(get_user),
    opener=Depends(get_store_opener),
    svc: Services = Depends(get_services),
):
    return await _run(job_id, user, body.kind, body.pasted, opener, svc)


@router.post("/jobs/{job_id}/resume")
async def resume_job(
    job_id: str,
    user: str = Depends(get_user),
    opener=Depends(get_store_opener),
    svc: Services = Depends(get_services),
):
    with opener() as store:
        job = store.get(job_id, user)
    if job is None or "kind" not in job["state"]:
        raise HTTPException(404, "No run to resume for this job.")
    return await _run(job_id, user, job["state"]["kind"], {}, opener, svc)


# -------- Status and download --------
@router.get("/jobs/{job_id}")
def job_status(job_id: str, user: str = Depends(get_user), opener=Depends(get_store_opener)):
    with opener() as store:
        job = store.get(job_id, user)
    if job is None:
        raise HTTPException(404, "Job not found.")
    result = job["state"].get("result", {})
    return {
        "id": str(job["id"]),
        "status": job["status"],
        "step": job["step"],
        "kind": job["kind"],
        "attempts": job["attempts"],
        "expires_at": str(job["expires_at"]),
        "filename": result.get("filename"),
        "issues": result.get("issues", []),
    }


@router.get("/jobs/{job_id}/download")
def download(job_id: str, user: str = Depends(get_user), opener=Depends(get_store_opener)):
    with opener() as store:
        job = store.get(job_id, user)
    result = (job or {}).get("state", {}).get("result", {})
    if not result.get("ok"):
        raise HTTPException(404, "Nothing to download for this job.")
    kind = "application/zip" if result["filename"].endswith(".zip") else "text/markdown"
    return Response(
        base64.b64decode(result["package_b64"]),
        media_type=kind,
        headers={"Content-Disposition": f'attachment; filename="{result["filename"]}"'},
    )
