"""Run a job as a stream of events for the UI: task ticks, live tokens, then the result."""

import base64
import re
import time

from langchain_core.callbacks import get_usage_metadata_callback
from langgraph.errors import GraphRecursionError

from api.agent.run import STEP_LIMIT, finish, prepare
from api.agent.session import Session
from api.flow.tasks import for_run, list_event, task_event


# -------- Tokens: text the model is writing right now --------
def _token_events(message) -> list[dict]:
    events = []
    if isinstance(message.content, str) and message.content:
        events.append({"type": "token", "channel": "text", "text": message.content})
    for chunk in getattr(message, "tool_call_chunks", None) or []:
        if chunk.get("args"):  # the file being written, as it streams in
            events.append({"type": "token", "channel": "draft", "text": chunk["args"]})
    return events


# -------- Tasks: tick them off from the tools' results --------
PATH_RE = re.compile(r'"path"\s*:\s*"([^"]+)"')


class _Progress:
    def __init__(self):
        self.validations = 0
        self.drafts = {}  # tool-call index -> [name, arguments so far]
        self.announced = set()  # files already marked as being written

    def _writing(self, path: str) -> list[dict]:
        if path in self.announced:
            return []
        self.announced.add(path)
        return [task_event(f"write:{path}", "running")]

    def drafting(self, chunk: dict) -> list[dict]:
        """Tick "Write …" as soon as the file starts streaming, not when it's finished
        (the real streamed run showed the tick arriving only after 30 s of writing)."""
        draft = self.drafts.setdefault(chunk.get("index"), [None, ""])
        draft[0] = chunk.get("name") or draft[0]
        draft[1] += chunk.get("args") or ""
        found = PATH_RE.search(draft[1]) if draft[0] == "write_file" else None
        return self._writing(found.group(1)) if found else []

    def started(self, call: dict) -> list[dict]:
        if call["name"] == "write_file":
            self.drafts.clear()  # the next model turn numbers its tool calls from 0 again
            return self._writing(call["args"].get("path", ""))
        return []

    def finished(self, name: str, content: str) -> list[dict]:
        if name == "write_file" and content.startswith("Saved "):
            path = content.removeprefix("Saved ").rstrip(".")
            self.announced.discard(path)  # a later fix may rewrite it: tick "running" again
            return [task_event(f"write:{path}", "done")]
        if name != "validate" or not content.startswith(("PASSED", "FAILED")):
            return []
        self.validations += 1
        passed = content.startswith("PASSED")
        if self.validations == 1:
            if passed:
                return [task_event("validate", "done"), task_event("fix", "skipped")]
            return [task_event("validate", "failed"), task_event("fix", "running")]
        return [task_event("fix", "done" if passed else "running")]


# -------- Entry point --------
async def stream_job(session: Session, model, search=None):
    """Yield event dicts. Raises ValueError first if a pasted skill must be fixed."""
    agent, start_input = prepare(session, model, search)
    yield list_event(for_run(session.kind, session.plan, session.pasted))
    if session.pasted:
        yield task_event("read", "done")

    progress, stopped, start = _Progress(), "", time.monotonic()
    with get_usage_metadata_callback() as usage:
        try:
            async for mode, chunk in agent.astream(
                start_input, {"recursion_limit": STEP_LIMIT}, stream_mode=["messages", "updates"]
            ):
                if mode == "messages" and chunk[1].get("langgraph_node") == "model":
                    for event in _token_events(chunk[0]):
                        yield event
                    for call_chunk in getattr(chunk[0], "tool_call_chunks", None) or []:
                        for event in progress.drafting(call_chunk):
                            yield event
                elif mode == "updates":
                    for message in (chunk.get("model") or {}).get("messages", []):
                        for call in getattr(message, "tool_calls", None) or []:
                            for event in progress.started(call):
                                yield event
                    for message in (chunk.get("tools") or {}).get("messages", []):
                        for event in progress.finished(message.name, str(message.content)):
                            yield event
        except GraphRecursionError:
            stopped = f"step limit ({STEP_LIMIT}) reached"

    result = finish(session, time.monotonic() - start, dict(usage.usage_metadata), stopped)
    yield task_event("ready", "done" if result.ok else "failed")
    yield {
        "type": "result",
        "ok": result.ok,
        "filename": result.filename,
        "package_b64": base64.b64encode(result.package).decode() if result.ok else None,
        "issues": [vars(i) for i in result.issues],
        "seconds": round(result.seconds, 1),
        "usage": result.usage,
        "stopped": result.stopped,
    }
