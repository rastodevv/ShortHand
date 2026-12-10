"""A scripted stand-in for the real model: tests run the real agent loop at no cost."""

import itertools
from types import SimpleNamespace

from langchain_core.language_models.fake_chat_models import GenericFakeChatModel
from langchain_core.messages import AIMessage
from langchain_core.runnables import RunnableLambda


# -------- Fake model: replays scripted replies, including tool calls --------
class FakeModel(GenericFakeChatModel):
    disable_streaming: bool = True  # streamed runs get whole messages (keeps tool calls intact)
    structured: object = None  # returned by with_structured_output (planner, guard)

    def bind_tools(self, tools, **kwargs):
        return self

    def with_structured_output(self, schema, **kwargs):
        return RunnableLambda(lambda _: self.structured)


_ids = itertools.count()


def call(name, **args):
    """One AI reply that calls one tool."""
    return AIMessage(content="", tool_calls=[{"name": name, "args": args, "id": f"c{next(_ids)}"}])


def script(*replies):
    """A fake model that answers with these replies in order, then says 'done'."""
    return FakeModel(messages=iter([*replies, AIMessage(content="done")]))


# -------- Fakes: a moderation client and a guard model that record whether they ran --------
class FakeModeration:
    def __init__(self, flagged=(), fail=False):
        self.flagged, self.fail, self.calls = set(flagged), fail, 0
        self.moderations = self

    def create(self, model, input):
        self.calls += 1
        if self.fail:
            raise ConnectionError("Bearer sk-secret leaked in message")
        categories = SimpleNamespace(model_dump=lambda by_alias: {c: True for c in self.flagged})
        result = SimpleNamespace(flagged=bool(self.flagged), categories=categories)
        return SimpleNamespace(results=[result])


class FakeGuard(FakeModel):
    calls: int = 0
    fail: bool = False
    seen: str = ""  # the last user message the guard read

    def with_structured_output(self, schema, **kwargs):
        def answer(messages):
            self.calls += 1
            if self.fail:
                raise TimeoutError("guard down")
            self.seen = messages[1][1]  # the user message the guard read
            return self.structured

        return RunnableLambda(answer)


def fake_guard(verdict=None, fail=False):
    from api.guard.injection import GuardVerdict

    verdict = verdict or GuardVerdict(verdict="allow", reason="Normal request.")
    return FakeGuard(messages=iter([]), structured=verdict, fail=fail)
