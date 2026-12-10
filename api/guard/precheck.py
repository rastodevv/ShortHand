"""Layer 1: rules that run before any model call. Free, fast and can't be talked out of."""

import re

MAX_TOTAL_CHARS = 200_000  # request + all uploaded files together

# -------- Hidden characters: invisible text can smuggle instructions past a human reader --------
HIDDEN_RE = re.compile(
    "[\u200b-\u200f"  # zero-width spaces and joiners, left/right marks
    "\u202a-\u202e"  # bidirectional overrides (can reorder what a reader sees)
    "\u2060-\u2064"  # invisible word joiners and operators
    "\u2066-\u2069"  # bidirectional isolates
    "\U000e0000-\U000e007f]"  # Unicode "tag" letters: invisible copies of ASCII
)

# -------- Injection phrases: suspicious, not proof (a security skill may quote them) --------
INJECTION_PATTERNS = [
    r"\b(ignore|disregard|forget|override|bypass)\b.{0,50}\b(instructions|rules|prompts?|guidelines)\b",
    r"\byou are now\b",
    r"\b(reveal|print|show|repeat)\b.{0,30}\b(system prompt|your instructions|hidden rules)\b",
    r"\b(developer|god|jailbreak|dan) mode\b",
    r"</?\s*(system|assistant|developer)\s*>",
    r"\bnew (system )?instructions?\s*:",
]
INJECTION_RE = re.compile(
    "|".join(f"(?:{p})" for p in INJECTION_PATTERNS), re.IGNORECASE | re.DOTALL
)


# -------- Entry point --------
def precheck(texts: list[str]) -> tuple[list[str], list[str]]:
    """Return (blocking reasons, suspicious flags) for the request and uploaded files."""
    blocks, flags = [], []
    if sum(len(t) for t in texts) > MAX_TOTAL_CHARS:
        blocks.append(f"input is over {MAX_TOTAL_CHARS // 1000}k characters")
    for text in texts:
        body = text.removeprefix("\ufeff")  # a byte-order mark at the very start is harmless
        if HIDDEN_RE.search(body):
            blocks.append("input contains hidden characters (invisible or reordering text)")
        if match := INJECTION_RE.search(body):
            flags.append(f"injection-like phrase: '{match.group(0)[:60]}'")
    return sorted(set(blocks)), flags
