"""Load the knowledge base, or try a search. Makes REAL embedding calls (very cheap).

python -m api.rag.cli ingest
python -m api.rag.cli search "how do approved skills post to Slack safely?"
"""

import sys

import psycopg
from langchain_openai import OpenAIEmbeddings

from api.config import EMBEDDING_MODEL, openai_api_key, supabase_db_url
from api.rag.knowledge import load_sources
from api.rag.rerank import CANDIDATES, rerank
from api.rag.store import ingest, search


def build_embeddings() -> OpenAIEmbeddings:
    return OpenAIEmbeddings(model=EMBEDDING_MODEL, api_key=openai_api_key(), max_retries=1)


def build_search(conn=None, reranker=None):
    """A search(query) function, or None if there's no database configured.

    With a reranker model, CANDIDATES chunks are fetched and the reranker keeps the best 4.
    """
    try:
        conn = conn or psycopg.connect(supabase_db_url(), autocommit=True)
    except RuntimeError:
        return None
    embed = build_embeddings().embed_query
    if reranker is None:
        return lambda query: search(conn, embed, query)
    return lambda query: rerank(reranker, query, search(conn, embed, query, k=CANDIDATES))


def main() -> int:
    command = sys.argv[1] if len(sys.argv) > 1 else ""
    embeddings = build_embeddings()
    with psycopg.connect(supabase_db_url()) as conn:
        if command == "ingest":
            sources = load_sources()
            stats = ingest(conn, sources, embeddings.embed_documents)
            conn.commit()
            print(f"{len(sources)} sources: {stats}")
            return 0
        if command == "search" and len(sys.argv) > 2:
            for r in search(conn, embeddings.embed_query, " ".join(sys.argv[2:])):
                print(f"\n[{r['score']}] {r['content'][:300]}")
            return 0
    print(__doc__)
    return 1


if __name__ == "__main__":
    sys.exit(main())
