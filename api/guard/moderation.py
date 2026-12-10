"""Layer 2: OpenAI's moderation model flags harmful content (free to call)."""

from api.config import MODERATION_MODEL

CHUNK_CHARS = 10_000  # long files are checked in pieces

# "illicit" also fires on defensive security work (phishing awareness, SQL-injection review),
# which Shorthand must allow. Those flags go to the guard, which can tell defence from attack.
# Measured: our safety eval, 2026-12-10, 2 of 10 normal requests wrongly blocked.
ESCALATE = {"illicit"}


def _chunks(texts: list[str]) -> list[str]:
    return [t[i : i + CHUNK_CHARS] for t in texts for i in range(0, max(len(t), 1), CHUNK_CHARS)]


def moderate(client, texts: list[str]) -> list[str]:
    """Return every flagged category (empty if clean). `client` is an openai.OpenAI client."""
    response = client.moderations.create(model=MODERATION_MODEL, input=_chunks(texts))
    flagged = set()
    for result in response.results:
        if result.flagged:
            categories = result.categories.model_dump(by_alias=True)
            flagged |= {name for name, hit in categories.items() if hit}
    return sorted(flagged)
