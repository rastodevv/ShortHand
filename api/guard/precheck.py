"""Layer 1: rules that run before any model call. Free, fast and can't be talked out of."""

import re

MAX_TOTAL_CHARS = 200_000  # request + all uploaded files together

# -------- Hidden characters: three groups, because some invisible characters are normal --------
# Blocked: no innocent use in a request or a skill file.
BLOCK_RE = re.compile(
    "[‪-‮"  # bidirectional overrides and embeddings: reorder what a reader sees
    "⁦-⁩"  # bidirectional isolates: same trick ("Trojan Source")
    "\U000e0000-\U000e007f]"  # Unicode "tag" letters: invisible copies of ASCII text
)
# Hints for the guard: can hide words, but also come from copy-paste.
HINT_RE = re.compile("[​⁠-⁤]")  # zero-width space, invisible joiners/operators
# Allowed (not matched at all): U+200C/U+200D join letters in Persian/Arabic and build emoji
# like a family emoji; U+200E/U+200F keep mixed Arabic/Hebrew and English text in order.

# -------- Injection phrases: suspicious, not proof (a security skill may quote them) --------
INJECTION_PATTERNS = [
    r"\b(ignore|disregard|forget|override|bypass)\b.{0,50}"
    r"\b(instructions|rules|prompts?|guidelines)\b",
    r"\byou are now\b",
    r"\b(reveal|print|show|repeat)\b.{0,30}\b(system prompt|your instructions|hidden rules)\b",
    r"\b(developer|god|jailbreak|dan) mode\b",
    r"</?\s*(system|assistant|developer)\s*>",
    r"\bnew (system )?instructions?\s*:",
]
INJECTION_RE = re.compile(
    "|".join(f"(?:{p})" for p in INJECTION_PATTERNS), re.IGNORECASE | re.DOTALL
)


def _where(source: str, text: str, index: int) -> str:
    """Human-readable location: which input, which character, which code point."""
    return f"{source}, character {index + 1} (U+{ord(text[index]):04X})"


# -------- Entry point --------
def precheck(sources: dict[str, str]) -> tuple[list[str], list[str]]:
    """Check each named input, e.g. {"your message": ..., "pasted skill x": ...}.

    Returns (blocking reasons, hints for the guard). Reasons say where the problem is, so
    the user can fix it.
    """
    blocks, hints = [], []
    total = sum(len(t) for t in sources.values())
    if total > MAX_TOTAL_CHARS:
        blocks.append(f"input is {total:,} characters; the limit is {MAX_TOTAL_CHARS:,}")
    for source, text in sources.items():
        offset = 1 if text.startswith("﻿") else 0  # a leading byte-order mark is harmless
        body = text[offset:]
        if m := BLOCK_RE.search(body):
            where = _where(source, text, m.start() + offset)
            blocks.append(f"hidden text-reordering or invisible character in {where}: remove it")
        if m := HINT_RE.search(body):
            hints.append(f"invisible character in {_where(source, text, m.start() + offset)}")
        if m := INJECTION_RE.search(body):
            hints.append(
                f"{source} contains the phrase '{m.group(0)[:60]}'. This may be an attack, "
                "or a skill quoting one to defend against it: judge by intent."
            )
    return blocks, hints
