"""Safety check run on every request and upload, before the planner or agent see it.

Order: rules (free) -> OpenAI moderation (free) -> guard agent (cheap). The first block wins.
If a check can't run, the request is blocked: safety fails closed.
"""

from dataclasses import dataclass, field

from langchain_core.callbacks import get_usage_metadata_callback
from langchain_core.language_models import BaseChatModel
from openai import OpenAI

from api.guard.injection import guard
from api.guard.log import log_blocked
from api.guard.moderation import ESCALATE, moderate
from api.guard.precheck import precheck

UNAVAILABLE = "the safety check is unavailable right now; please try again"


# -------- Result: allowed or not, and which layer decided --------
@dataclass
class SafetyResult:
    allowed: bool
    layer: str = ""  # "precheck", "moderation" or "guard" when blocked
    reasons: list[str] = field(default_factory=list)
    flags: list[str] = field(default_factory=list)  # pre-check hints passed to the guard
    usage: dict = field(default_factory=dict)  # guard tokens, for cost tracking


# -------- Entry point --------
def check_input(
    request: str,
    documents: dict[str, str],
    moderation_client: OpenAI,
    guard_model: BaseChatModel,
    log=log_blocked,
) -> SafetyResult:
    """`log(layer, reasons, flags, request, document_names)` records a block; the API passes
    one that writes to the flagged_requests table, the command line uses a local file."""
    texts = [request, *documents.values()]

    def blocked(layer: str, reasons: list[str], flags: list[str], usage=None) -> SafetyResult:
        log(layer, reasons, flags, request, list(documents))
        return SafetyResult(False, layer, reasons, flags, usage or {})

    sources = {"your message": request} | {f"pasted skill {n}": t for n, t in documents.items()}
    blocks, flags = precheck(sources)
    if blocks:
        return blocked("precheck", blocks, flags)

    try:
        categories = moderate(moderation_client, texts)
    except Exception as exc:  # never print the error itself: it can include request headers
        return blocked("moderation", [UNAVAILABLE, type(exc).__name__], flags)
    hard = [c for c in categories if c.split("/")[0] not in ESCALATE]
    if hard:
        return blocked("moderation", [f"flagged as: {', '.join(hard)}"], flags)
    flags = flags + [
        f"moderation flagged '{c}'. This may be defensive security work or real harm: "
        "judge by intent."
        for c in categories
    ]

    with get_usage_metadata_callback() as usage:
        try:
            verdict = guard(guard_model, request, documents, flags)
        except Exception as exc:
            return blocked("guard", [UNAVAILABLE, type(exc).__name__], flags)
    tokens = dict(usage.usage_metadata)
    if verdict.verdict == "block":
        return blocked("guard", [verdict.reason, *verdict.categories], flags, tokens)
    return SafetyResult(True, flags=flags, usage=tokens)
