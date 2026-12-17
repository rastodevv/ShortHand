"""The job API. Long steps stream Server-Sent Events: task ticks, live tokens, then the result.

Flow (SPEC.md): POST /api/jobs (safety + plan) -> POST /api/jobs/{id}/run (the user's choice)
-> GET /api/jobs/{id}/download. If a run is interrupted, POST /api/jobs/{id}/resume.
"""

import asyncio
import base64
import json
import logging
import uuid
from contextlib import contextmanager
from dataclasses import dataclass
from functools import cache, partial
from typing import Literal

from fastapi import APIRouter, Depends, Header, HTTPException, Response
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from api import storage
from api.agent.chat import (
    MAX_MESSAGES,
    MAX_TOTAL,
    ChatMessage,
    chat_reply,
    history_text,
    job_facts,
    reference_notes,
)
from api.agent.planner import DraftPlan, draft_plan
from api.agent.session import Session
from api.auth import user_id_from_token
from api.config import db_connect
from api.flow.stream import stream_job
from api.flow.tasks import before_plan, list_event, task_event
from api.guard import check_input
from api.jobs.quota import BLOCKED_KIND, quota, quotas
from api.jobs.store import JobStore

router = APIRouter(prefix="/api")
MAX_REQUEST = 200_000
# Errors go to the server log (Vercel keeps it) by type only: messages can hold request text.
logger = logging.getLogger("shorthand")
OUTAGE = "The writing model isn't answering right now. Try again in a few minutes."


# -------- Inputs --------
class NewJob(BaseModel):
    request: str = Field(min_length=1, max_length=MAX_REQUEST)
    pasted: dict[str, str] = Field(default_factory=dict)  # skill name -> SKILL.md text


class ChatTurn(BaseModel):
    messages: list[ChatMessage] = Field(min_length=1, max_length=MAX_MESSAGES)
    job_id: uuid.UUID | None = None  # the latest job: the chat may answer questions about it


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
    conn = db_connect()
    try:
        yield JobStore(conn)
    finally:
        conn.close()


def get_store_opener():
    # A function, not an open store: the stream outlives the request handler.
    return open_store


def get_storage():
    return storage  # upload(path, data) and download(path): tests swap in a fake


# -------- Quotas: checked before any model call, admins exempt --------
def require_quota(store, user: str, kinds: list[str]) -> None:
    """429 unless at least one of `kinds` has a request left."""
    if store.is_admin(user):
        return
    limits = [quota(store, user, kind) for kind in kinds]
    if all(q.left == 0 for q in limits):
        next_at = min(q.next_at for q in limits)
        raise HTTPException(
            429,
            {"message": "You've used your requests for now.", "next_at": next_at.isoformat()},
        )


@dataclass
class Services:
    model: object  # main agent and planner (main key)
    moderation: object  # OpenAI client (safety key)
    guard_model: object  # guard agent (safety key)
    search: object  # knowledge search with reranker, or None
    find: object = None  # the same search without the reranker (cheaper): for the chat


@cache
def get_services() -> Services:
    from api.agent.cli import build_guard, build_model  # built once, on first use
    from api.rag.cli import build_search

    model = build_model()
    moderation, guard_model = build_guard()
    return Services(model, moderation, guard_model, build_search(reranker=model), build_search())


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
    with opener() as store:
        require_quota(store, user, ["single", "workflow"])

    async def events():
        try:
            async for event in plan_events():
                yield event
        except Exception as exc:  # a model outage: a clear message, never the raw error
            logger.error("plan stopped: %s", type(exc).__name__)
            yield sse({"type": "error", "message": OUTAGE})

    async def plan_events():
        yield sse(list_event(before_plan()))
        yield sse(task_event("safety", "running"))
        with opener() as store:
            log = partial(store.log_flagged, user)
            safety = await asyncio.to_thread(
                check_input, body.request, body.pasted, svc.moderation, svc.guard_model, log
            )
        if not safety.allowed:
            with opener() as store:  # blocked requests count, so the guard can't be probed free
                store.record_usage(user, BLOCKED_KIND, "blocked")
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


# -------- Chat: talk until the task is clear (one model call per message) --------
@router.post("/chat")
async def chat(
    body: ChatTurn,
    user: str = Depends(get_user),
    opener=Depends(get_store_opener),
    svc: Services = Depends(get_services),
):
    messages = body.messages
    if messages[-1].role != "user":
        raise HTTPException(422, "The last message must be yours.")
    if sum(len(m.content) for m in messages) > MAX_TOTAL:
        raise HTTPException(422, "The conversation is too long. Start a new one.")
    with opener() as store:
        require_quota(store, user, ["chat"])

    def log(*args):  # a connection only while writing, not during the guard call
        with opener() as store:
            store.log_flagged(user, *args)

    # The whole history is checked: the website sends it, so any line could have been edited.
    safety = await asyncio.to_thread(
        check_input, history_text(messages), {}, svc.moderation, svc.guard_model, log
    )
    if not safety.allowed:
        with opener() as store:
            store.record_usage(user, "chat", "blocked")  # so the guard can't be probed free
        return {"type": "blocked", "layer": safety.layer, "reasons": safety.reasons}
    # Facts for the reply: the job is read from our database for this user only, never taken
    # from the request; the search is an extra and may fail without stopping the chat.
    facts = []
    if body.job_id:
        with opener() as store:
            job = store.get(str(body.job_id), user)
        if job:
            facts.append(job_facts(job))
    if svc.find:
        try:
            found = await asyncio.to_thread(svc.find, messages[-1].content)
            facts.append(reference_notes(found))
        except Exception as exc:
            logger.error("chat search skipped: %s", type(exc).__name__)
    try:
        reply = await asyncio.to_thread(chat_reply, svc.model, messages, "\n".join(facts))
        answer = reply.model_dump()
    except Exception as exc:  # an outage or an empty answer: a clear message, never the raw error
        logger.error("chat stopped: %s", type(exc).__name__)
        raise HTTPException(503, OUTAGE) from None
    try:
        with opener() as store:
            store.record_usage(user, "chat", "sent")
    except Exception as exc:  # the reply is already paid for: give it, and log the miss
        logger.error("chat not counted: %s", type(exc).__name__)
    return {"type": "reply", **answer}


# -------- Step 2: the user's choice, then the agent (also used to resume) --------
def _save(store, files, user: str, job_id: str, kind: str, result: dict) -> dict:
    """Upload the delivered file to Storage, record it and count it. Returns the result to
    keep on the job: without the file itself, unless the upload failed (then it's the backup)."""
    store.record_usage(user, kind, "delivered")
    generation_id = str(uuid.uuid4())
    path = f"{user}/{generation_id}/{result['filename']}"
    try:
        files.upload(path, base64.b64decode(result["package_b64"]))
    except Exception:  # keep the file on the job so the user can still download it
        return result
    store.save_generation(user, job_id, kind, result["filename"].rsplit(".", 1)[0], path)
    return {k: v for k, v in result.items() if k != "package_b64"} | {"storage_path": path}


async def _run(job_id: str, user: str, kind: str, pasted: dict, opener, svc: Services, files):
    with opener() as store:
        job = store.get(job_id, user)
        if job is None:
            raise HTTPException(404, "Job not found.")
        if job["status"] not in ("planned", "failed"):  # before the quota: say why it can't run
            raise HTTPException(409, f"This job is {job['status']} and can't run again.")
        require_quota(store, user, [kind])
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
                    if event["ok"]:
                        with opener() as store:
                            result = await asyncio.to_thread(
                                _save, store, files, user, job_id, kind, event
                            )
                    event = {k: v for k, v in result.items() if k != "package_b64"}
                yield sse(event)
        except ValueError as exc:  # a pasted skill must be fixed first (our own message)
            yield sse({"type": "error", "message": str(exc)})
        except Exception as exc:  # never show raw errors: they can contain request details
            logger.error("job %s stopped: %s", job_id, type(exc).__name__)
            yield sse(
                {"type": "error", "message": f"The job stopped ({type(exc).__name__}). Resume it."}
            )
        finally:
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
    files=Depends(get_storage),
):
    return await _run(job_id, user, body.kind, body.pasted, opener, svc, files)


@router.post("/jobs/{job_id}/resume")
async def resume_job(
    job_id: str,
    user: str = Depends(get_user),
    opener=Depends(get_store_opener),
    svc: Services = Depends(get_services),
    files=Depends(get_storage),
):
    with opener() as store:
        job = store.get(job_id, user)
    if job is None or "kind" not in job["state"]:
        raise HTTPException(404, "No run to resume for this job.")
    return await _run(job_id, user, job["state"]["kind"], {}, opener, svc, files)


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


def _file_response(filename: str, data: bytes) -> Response:
    return Response(
        data,
        media_type=storage.content_type(filename),
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/jobs/{job_id}/download")
def download(
    job_id: str,
    user: str = Depends(get_user),
    opener=Depends(get_store_opener),
    files=Depends(get_storage),
):
    with opener() as store:
        job = store.get(job_id, user)
    result = (job or {}).get("state", {}).get("result", {})
    if not result.get("ok"):
        raise HTTPException(404, "Nothing to download for this job.")
    if "storage_path" in result:
        return _file_response(result["filename"], files.download(result["storage_path"]))
    return _file_response(result["filename"], base64.b64decode(result["package_b64"]))


# -------- Accounts: who am I, and what have I made? --------
@router.get("/me")
def me(user: str = Depends(get_user), opener=Depends(get_store_opener)):
    with opener() as store:
        admin = store.is_admin(user)
        limits = quotas(store, user)
    return {
        "user_id": user,
        "role": "admin" if admin else "user",
        "quota": {
            kind: {
                "used": q.used,
                "limit": q.limit,
                "left": None if admin else q.left,
                "next_at": q.next_at.isoformat() if q.next_at and not admin else None,
            }
            for kind, q in limits.items()
        },
    }


def _generation_json(row: dict) -> dict:
    return {
        "id": str(row["id"]),
        "kind": row["kind"],
        "name": row["name"],
        "created_at": row["created_at"].isoformat(),
        "user_id": str(row["user_id"]),
    }


@router.get("/generations")
def my_generations(user: str = Depends(get_user), opener=Depends(get_store_opener)):
    with opener() as store:
        return [_generation_json(row) for row in store.list_generations(user)]


@router.get("/generations/{generation_id}/download")
def download_generation(
    generation_id: str,
    user: str = Depends(get_user),
    opener=Depends(get_store_opener),
    files=Depends(get_storage),
):
    with opener() as store:
        row = store.get_generation(generation_id)
        allowed = row is not None and (str(row["user_id"]) == user or store.is_admin(user))
    if not allowed:
        raise HTTPException(404, "File not found.")
    filename = row["storage_path"].rsplit("/", 1)[-1]
    return _file_response(filename, files.download(row["storage_path"]))


# -------- Admin review: everyone's saved work and the blocked requests --------
def require_admin(store, user: str) -> None:
    if not store.is_admin(user):
        raise HTTPException(403, "Admins only.")


@router.get("/admin/generations")
def all_generations(user: str = Depends(get_user), opener=Depends(get_store_opener)):
    with opener() as store:
        require_admin(store, user)
        return [_generation_json(row) for row in store.list_generations(None)]


@router.get("/admin/flagged")
def flagged_requests(user: str = Depends(get_user), opener=Depends(get_store_opener)):
    with opener() as store:
        require_admin(store, user)
        rows = store.list_flagged()
    return [
        row
        | {
            "id": row["id"],
            "user_id": str(row["user_id"]) if row["user_id"] else None,
            "created_at": row["created_at"].isoformat(),
        }
        for row in rows
    ]
