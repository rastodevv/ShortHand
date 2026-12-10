"""A scripted stand-in for the real model: tests run the real agent loop at no cost."""

import itertools

from langchain_core.language_models.fake_chat_models import GenericFakeChatModel
from langchain_core.messages import AIMessage
from langchain_core.runnables import RunnableLambda


# -------- Fake model: replays scripted replies, including tool calls --------
class FakeModel(GenericFakeChatModel):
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
