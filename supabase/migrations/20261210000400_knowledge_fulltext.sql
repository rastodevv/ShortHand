-- -------- Keyword search for the knowledge base (PLAN.md Phase 5, hybrid search) --------
-- Exact terms ("1,024", "on_error", "SK04") are found by keywords even when meaning-based
-- search ranks them low. The expression must match the one used in api/rag/store.py.

create index knowledge_chunks_fulltext_idx
  on public.knowledge_chunks using gin (to_tsvector('english', content));
