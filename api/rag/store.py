"""Load chunks into pgvector and search them. Server-side only (the table is server-only)."""

import hashlib
import re

from api.rag.chunk import chunk_markdown

MIN_SCORE = 0.25  # cosine similarity; weaker matches are dropped instead of returned


def _vector(values: list[float]) -> str:
    return "[" + ",".join(f"{v:.6f}" for v in values) + "]"


def _fingerprint(chunks: list[str]) -> str:
    # chr(31) "unit separator": Postgres text cannot hold the null character
    return hashlib.sha256("\x1f".join(chunks).encode("utf-8")).hexdigest()


# -------- Ingest: replace a source's chunks only when its text changed --------
def ingest(conn, sources: list[tuple[str, str]], embed_documents) -> dict:
    """`embed_documents(texts) -> vectors`. Returns counts of what changed."""
    stats = {"unchanged": 0, "updated": 0, "removed": 0, "chunks_embedded": 0}
    stored = {
        source: fingerprint
        for source, fingerprint in conn.execute(
            # convert_to, not ::bytea: a cast would read backslashes in the text as escapes
            "select source, encode(sha256(convert_to(string_agg(content, chr(31)"
            " order by chunk_index), 'UTF8')), 'hex') from public.knowledge_chunks group by source"
        )
    }
    for source, text in sources:
        chunks = chunk_markdown(text, source)
        if stored.get(source) == _fingerprint(chunks):
            stats["unchanged"] += 1
            continue
        vectors = embed_documents(chunks)
        with conn.transaction():
            conn.execute("delete from public.knowledge_chunks where source = %s", (source,))
            for index, (chunk, vector) in enumerate(zip(chunks, vectors, strict=True)):
                conn.execute(
                    "insert into public.knowledge_chunks (source, chunk_index, content, embedding)"
                    " values (%s, %s, %s, %s::extensions.vector)",
                    (source, index, chunk, _vector(vector)),
                )
        stats["updated"] += 1
        stats["chunks_embedded"] += len(chunks)
    gone = set(stored) - {source for source, _ in sources}
    for source in gone:
        conn.execute("delete from public.knowledge_chunks where source = %s", (source,))
    stats["removed"] = len(gone)
    return stats  # the caller commits, so tests can roll everything back


# -------- Search: meaning (vector) and keywords, merged by rank (hybrid) --------
# Each list gives up to CANDIDATES chunks; Reciprocal Rank Fusion adds 1 / (RRF_K + rank) per
# list, so a chunk ranked well by both wins. A keyword match is kept even if its vector
# similarity is low, because exact terms are what vector search tends to miss.
CANDIDATES = 10
RRF_K = 60
HYBRID_SQL = """
with q as (
  select %(vector)s::extensions.vector as v, to_tsquery('english', %(words)s) as t
),
by_meaning as (
  select c.id, row_number() over (order by c.embedding operator(extensions.<=>) q.v) as rank
  from public.knowledge_chunks c, q
  order by c.embedding operator(extensions.<=>) q.v
  limit %(candidates)s
),
by_keywords as (
  select c.id, row_number() over (
    order by ts_rank(to_tsvector('english', c.content), q.t) desc) as rank
  from public.knowledge_chunks c, q
  where %(use_keywords)s and to_tsvector('english', c.content) @@ q.t
  order by ts_rank(to_tsvector('english', c.content), q.t) desc
  limit %(candidates)s
),
fused as (
  select id, sum(1.0 / (%(rrf_k)s + rank)) as fused_score, bool_or(from_keywords) as keyword
  from (select id, rank, false as from_keywords from by_meaning
        union all select id, rank, true from by_keywords) ranked
  group by id
)
select c.source, c.content, 1 - (c.embedding operator(extensions.<=>) q.v), f.keyword
from fused f join public.knowledge_chunks c using (id), q
order by f.fused_score desc
limit %(k)s
"""


def _keywords(query: str) -> str:
    """Exact terms only (with a digit, an underscore or 2+ capitals: "1024", "on_error", "SK04"),
    joined with OR for to_tsquery; "" when there are none. Common words are left to vector
    search: matching them by keyword pulled in long, wordy chunks (RAGAS run 2).
    """
    words = re.findall(r"[A-Za-z0-9_]{2,}", query.replace(",", ""))
    exact = [w for w in words if re.search(r"\d|_|[A-Z].*[A-Z]", w)]
    return " | ".join(dict.fromkeys(exact))


def search(conn, embed_query, query: str, k: int = 4) -> list[dict]:
    """`embed_query(text) -> vector`. Returns [{source, content, score}], best first."""
    words = _keywords(query)
    params = {
        "vector": _vector(embed_query(query)),
        # A real switch, not a placeholder word: "nothing" once matched chunks containing it.
        "use_keywords": bool(words),
        "words": words or "unused",
        "candidates": CANDIDATES,
        "rrf_k": RRF_K,
        "k": k,
    }
    rows = conn.execute(HYBRID_SQL, params).fetchall()
    return [
        {"source": source, "content": content, "score": round(score, 3)}
        for source, content, score, keyword in rows
        if keyword or score >= MIN_SCORE
    ]
