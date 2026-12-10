"""Ingest and search on the real pgvector table, with fake embeddings (no OpenAI cost).

Opt-in like the RLS tests (RUN_DB_TESTS=1); everything is rolled back.
"""

import os

import pytest

from api.rag.store import ingest, search

psycopg = pytest.importorskip("psycopg")
DB_URL = os.environ.get("SUPABASE_DB_URL", "").strip()
pytestmark = pytest.mark.skipif(
    os.environ.get("RUN_DB_TESTS") != "1" or not DB_URL,
    reason="database tests are opt-in: set RUN_DB_TESTS=1 and SUPABASE_DB_URL",
)


# -------- Fake embeddings: a direction per topic, so "nearest" is predictable --------
TOPICS = ["slack", "names", "budget"]


def embed(text: str) -> list[float]:
    if (
        "decoy" in text.lower()
    ):  # unrelated in meaning to every question: only a keyword bug finds it
        return [0.0] * 1535 + [1.0]
    vector = [0.01] * 1536
    for i, topic in enumerate(TOPICS):
        if topic in text.lower():
            vector[i] = 1.0
    return vector


def embed_documents(texts):
    return [embed(t) for t in texts]


@pytest.fixture
def conn():
    with psycopg.connect(DB_URL) as connection:
        with connection.transaction(force_rollback=True):
            connection.execute("delete from public.knowledge_chunks")  # rolled back afterwards
            yield connection


SOURCES = [
    ("Test posting", "## Posting\n\nCheck Slack for the marker before posting."),
    ("Test naming", "## Names\n\nNames use lowercase letters and hyphens, not C:\\paths."),
]


def test_search_returns_the_nearest_chunk_first(conn):
    ingest(conn, SOURCES, embed_documents)
    results = search(conn, embed, "how do I post to slack safely")
    assert results[0]["source"] == "Test posting" and results[0]["score"] > 0.9


def test_unrelated_chunks_below_the_threshold_are_dropped(conn):
    ingest(conn, SOURCES, embed_documents)
    assert all(r["score"] >= 0.25 for r in search(conn, embed, "budget question"))


def test_reingest_skips_unchanged_sources_and_removes_deleted_ones(conn):
    ingest(conn, SOURCES, embed_documents)
    stats = ingest(conn, SOURCES[:1], embed_documents)
    assert stats == {"unchanged": 1, "updated": 0, "removed": 1, "chunks_embedded": 0}


def test_exact_keywords_are_found_even_when_meaning_misses(conn):
    # The fake embedding knows nothing about "SK04", so only the keyword side can find it.
    ingest(
        conn,
        SOURCES + [("Test rule ids", "## Ids\n\nRule SK04 limits descriptions.")],
        embed_documents,
    )
    results = search(conn, embed, "what does SK04 say")
    assert any(r["source"] == "Test rule ids" for r in results)


def test_plain_questions_never_pull_in_keyword_matches(conn):
    # Run 3 bug: a placeholder word "nothing" matched chunks that contain the word "nothing".
    sources = SOURCES + [("Test decoy", "## Decoy\n\nThis step changes nothing at all.")]
    ingest(conn, sources, embed_documents)
    results = search(conn, embed, "how do I post to slack safely")
    assert all(r["source"] != "Test decoy" for r in results)
