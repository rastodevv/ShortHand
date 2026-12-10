# Phase 5: RAG and its RAGAS evaluation (2026-12-10)

**The RAG:** the knowledge base holds 23 sources (the research report, our rules, the writing guides, two openly licensed skills, and the approved example skills), split into 356 chunks and stored in Supabase pgvector (`text-embedding-3-small`). Search is hybrid: meaning-based (vector) search, plus keyword search for exact terms only. In the final version, a GPT-6 Luna reranker then keeps the best 4 of 15 candidates.

**The evaluation:** 12 questions with reference answers (`tests/fixtures/rag/questions.json`). Each is answered by GPT-6 Luna from the retrieved chunks only, then scored by RAGAS 0.4, with GPT-6 Luna as the judge. Run it with `python -m api.eval.ragas_eval <label> [--rerank]`.

## Results across runs

| Run | What changed | Context Precision | Context Recall | Answer Relevancy | Faithfulness | Groundedness (extra) | Cost |
|---|---|---|---|---|---|---|---|
| 1 | Starting point: vector search, chunks by heading | 73% | 88% | 63% | 93% | 96% | $0.024 |
| 2 | Tables split per row + keywords on every word + direct answers | 70% | 79% | 60% | 96% | 92% | $0.022 |
| 3 | Keywords for exact terms only (contained a bug) | 58% | 79% | 68% | 100% | 100% | $0.019 |
| 4 | Bug fixed: the fair "before" for the reranker | 76% | 88% | 74% | 100% | 92% | $0.016 |
| **5** | **Run 4 + GPT-6 Luna reranker (15 candidates → best 4)** | **97%** | **92%** | **76%** | **94%** | **100%** | $0.023 |

Each run has a full report (`ragas-report-runN.md`: every question's scores, plus 3 examples per metric showing the question, the retrieved chunks and the answer) and its raw data (`ragas-results-runN.json`). The exception is run 4: a naming bug in the report code (since fixed) let run 5 overwrite its files, so only its totals, printed at the end of the run, survive.

## What each run taught us

1. **Big tables hide their rows.** The rules table held 11 rules in one chunk, so "maximum description length" (1,024 characters) was never retrieved. The answer correctly said "I don't know", so Faithfulness stayed at 100%.
2. **Keyword search on common words adds noise.** Words like "skill" and "description" pulled in long, wordy sections and pushed the right rows out. Splitting tables helped, but this hid the gain.
3. **A placeholder word became a real search term.** "nothing" matched chunks containing that word, adding 2 irrelevant rows to most answers. It's fixed with a real on/off switch, and a test reproduces it.
4. **With search fixed, every score rose together.** This is the honest baseline for the reranker.
5. **The reranker fixes ranking.** The right chunk was often found but sat at rank 2–3; reading the candidates against the question moves it to rank 1. That's why Context Precision rose from 76% to 97%. Faithfulness fell slightly, from 100% to 94%: q3 and q10 (67% each) added a detail beyond the retrieved text. Groundedness rose to 100%.

## Limits

- Only 12 questions, and the judge is the same model as the one answering, which may be generous. Scores also vary a few points between runs with no change at all.
- The reranker adds one GPT-6 Luna call per search (about $0.0003) and 1–2 s. The agent is limited to 3 searches per job, so that's about $0.001 per job. It's now on by default for the agent.

Total cost of all five RAGAS runs: about **$0.10**.
