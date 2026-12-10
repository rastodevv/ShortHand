"""Split Markdown into chunks at its headings, so each chunk is one self-contained section."""

import re

MAX_CHARS = 3_200  # about 800 tokens
HEADING_RE = re.compile(r"^(#{1,3})\s+(.+?)\s*#*\s*$")


# -------- Packing: split a long section at blank lines, never inside a code block --------
def _paragraphs(text: str) -> list[str]:
    parts, current, in_code = [], [], False
    for line in text.split("\n"):
        if line.lstrip().startswith("```"):
            in_code = not in_code
        if not line.strip() and not in_code and current:
            parts.append("\n".join(current))
            current = []
        elif line.strip() or in_code:
            current.append(line)
    if current:
        parts.append("\n".join(current))
    return parts


def _pack(text: str) -> list[str]:
    """Group paragraphs into pieces of at most MAX_CHARS (a longer paragraph stays whole)."""
    pieces, current = [], ""
    for para in _paragraphs(text):
        if current and len(current) + len(para) + 2 > MAX_CHARS:
            pieces.append(current)
            current = para
        else:
            current = f"{current}\n\n{para}" if current else para
    return pieces + ([current] if current else [])


# -------- Tables: one chunk per row, each with the header, so every rule is findable alone --------
# A table of 11 rules in one chunk blurred its meaning: "max description length" was never
# retrieved (RAGAS baseline, question 1).
def _is_table(paragraph: str) -> bool:
    lines = paragraph.strip().split("\n")
    return len(lines) >= 3 and all(line.lstrip().startswith("|") for line in lines)


def _split_tables(body: str) -> tuple[str, list[str]]:
    """Return (text without tables, one piece per table row with the header on top)."""
    text, rows = [], []
    for para in _paragraphs(body):
        if not _is_table(para):
            text.append(para)
            continue
        header, separator, *data = para.strip().split("\n")
        rows += [f"{header}\n{separator}\n{row}" for row in data]
    return "\n\n".join(text), rows


# -------- Entry point --------
def chunk_markdown(text: str, source: str) -> list[str]:
    """Each chunk starts with its location, e.g. "Research report > Rules > Descriptions"."""
    chunks, path, lines, in_code = [], [], [], False

    def flush():
        text, rows = _split_tables("\n".join(lines).strip())
        location = " > ".join([source, *path])
        pieces = [p for p in _pack(text) if p.strip()] + rows
        chunks.extend(f"{location}\n\n{piece}" for piece in pieces)
        lines.clear()

    for line in text.replace("\r\n", "\n").split("\n"):
        if line.lstrip().startswith("```"):
            in_code = not in_code
        heading = None if in_code else HEADING_RE.match(line)
        if heading:
            flush()
            level = len(heading.group(1))
            path[:] = path[: level - 1] + [heading.group(2)]
        lines.append(line)
    flush()
    return chunks
