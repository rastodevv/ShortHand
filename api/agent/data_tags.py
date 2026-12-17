"""Mark user and retrieved text as data: our wrapper tags inside it are neutralised."""

import re

# Tags we wrap text in for the agent and the guard; text inside them may never contain them.
DATA_TAG_RE = re.compile(
    r"<(/?)(request|pasted_skill|user_request|document|knowledge|latest_job|reference)",
    re.IGNORECASE,
)


def as_data(text: str) -> str:
    """Neutralise our data tags inside text, so it can't close the block it sits in."""
    return DATA_TAG_RE.sub(r"&lt;\1\2", text)
