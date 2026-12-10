"""Evaluate Shorthand's RAG with RAGAS. Makes REAL calls (cheap; see the cost printed at the end).

    python -m api.eval.ragas_eval run4             (all questions, saved as run4)
    python -m api.eval.ragas_eval run5 --rerank    (same, with the reranker)
    python -m api.eval.ragas_eval smoke --limit 1  (first question only: a cheap check)

For each question in tests/fixtures/rag/questions.json: retrieve chunks, answer from them only,
then score with RAGAS. Writes docs/research/phase5-rag/ (report + raw results).
"""

import argparse
import asyncio
import json
import statistics

import httpx2
import psycopg
from langchain_core.callbacks import get_usage_metadata_callback
from langchain_openai import ChatOpenAI
from openai import AsyncOpenAI
from ragas.embeddings import OpenAIEmbeddings as RagasEmbeddings
from ragas.llms import llm_factory
from ragas.metrics.collections import (
    AnswerRelevancy,
    ContextPrecisionWithReference,
    ContextRecall,
    Faithfulness,
    ResponseGroundedness,
)

from api.agent.cost import PRICES, estimate_cost
from api.config import BASE_DIR, EMBEDDING_MODEL, MODEL, openai_api_key, supabase_db_url
from api.rag.cli import build_search

QUESTIONS = BASE_DIR / "tests" / "fixtures" / "rag" / "questions.json"
OUT = BASE_DIR / "docs" / "research" / "phase5-rag"
ANSWER_PROMPT = """\
Answer the question using only the context below.
Start with the direct answer in one sentence. Add one short sentence only if it is needed to
understand the answer; no caveats or background. If the context doesn't contain the answer,
say you don't know.

<context>
{context}
</context>"""

# The four metrics I asked for, plus Groundedness as a second view of "is it backed by sources".
METRICS = {
    "context_precision": "Context Precision",
    "context_recall": "Context Recall",
    "answer_relevancy": "Answer Relevancy",
    "faithfulness": "Faithfulness",
    "response_groundedness": "Groundedness (extra)",
}


# -------- Token tracking for RAGAS's own calls (it uses the OpenAI client directly) --------
judge_usage = {"input": 0, "cached": 0, "output": 0, "embedding": 0}


async def _count_tokens(response):
    await response.aread()
    usage = (response.json() or {}).get("usage") or {}
    if "completion_tokens" in usage:
        judge_usage["input"] += usage.get("prompt_tokens", 0)
        details = usage.get("prompt_tokens_details") or {}
        judge_usage["cached"] += details.get("cached_tokens", 0) or 0
        judge_usage["output"] += usage["completion_tokens"]
    else:
        judge_usage["embedding"] += usage.get("prompt_tokens", 0)


# -------- One question: retrieve, answer, score --------
async def evaluate_one(item, retrieve, answer_model, metrics, gate):
    async with gate:
        chunks = await asyncio.to_thread(retrieve, item["question"])  # search is synchronous
        contexts = [c["content"] for c in chunks]
        prompt = ANSWER_PROMPT.format(context="\n\n---\n\n".join(contexts) or "(nothing found)")
        reply = await answer_model.ainvoke([("system", prompt), ("user", item["question"])])
        answer = reply.content
        q, ref = item["question"], item["reference"]
        scores = await asyncio.gather(
            metrics["context_precision"].ascore(
                user_input=q, reference=ref, retrieved_contexts=contexts
            ),
            metrics["context_recall"].ascore(
                user_input=q, retrieved_contexts=contexts, reference=ref
            ),
            metrics["answer_relevancy"].ascore(user_input=q, response=answer),
            metrics["faithfulness"].ascore(
                user_input=q, response=answer, retrieved_contexts=contexts
            ),
            metrics["response_groundedness"].ascore(response=answer, retrieved_contexts=contexts),
        )
        return {
            **item,
            "chunks": [
                {"source": c["source"], "score": c["score"], "content": c["content"]}
                for c in chunks
            ],
            "answer": answer,
            "scores": {
                name: round(float(s.value), 3) for name, s in zip(METRICS, scores, strict=True)
            },
        }


# -------- Report: percentages, then 3 examples per metric (best, middle, worst) --------
def _example(row, metric):
    lines = [
        f"- **Question:** {row['question']}",
        f"- **Score:** {row['scores'][metric]:.0%}",
        f"- **Reference answer:** {row['reference']}",
        "- **Retrieved chunks:**",
    ]
    for chunk in row["chunks"]:
        first = chunk["content"].split("\n")[0]
        body = " ".join(chunk["content"].split("\n")[1:]).strip()[:220]
        lines.append(f"  - `{first}` (similarity {chunk['score']}): {body}…")
    lines.append(f"- **Answer:** {row['answer']}")
    return "\n".join(lines)


def write_report(rows, cost, label, reranked):
    means = {m: statistics.mean(r["scores"][m] for r in rows) for m in METRICS}
    md = [
        f"# RAGAS evaluation of Shorthand's RAG ({label})",
        "",
        f"{len(rows)} questions from `tests/fixtures/rag/questions.json`, answered by `{MODEL}`"
        f" from the top-4 chunks in pgvector (`{EMBEDDING_MODEL}`, hybrid search"
        f"{', reranked by ' + MODEL if reranked else ', no reranker'}), judged by RAGAS 0.4"
        f" with `{MODEL}`. Estimated cost: ${cost:.4f}.",
        "",
        "| Metric | Score | What it measures |",
        "|---|---|---|",
    ]
    meaning = {
        "context_precision": "Were the retrieved chunks relevant, and ranked first?",
        "context_recall": "Did retrieval find everything the reference answer needs?",
        "answer_relevancy": "Does the answer address the question?",
        "faithfulness": "Is every claim in the answer supported by the chunks?",
        "response_groundedness": "How well is the answer grounded in the chunks (NVIDIA metric)?",
    }
    md += [f"| {METRICS[m]} | **{means[m]:.0%}** | {meaning[m]} |" for m in METRICS]
    md += [
        "",
        "## Per question",
        "",
        "| # | Question | " + " | ".join(METRICS.values()) + " |",
        "|---|---|" + "---|" * len(METRICS),
    ]
    md += [
        f"| {r['id']} | {r['question']} | "
        + " | ".join(f"{r['scores'][m]:.0%}" for m in METRICS)
        + " |"
        for r in rows
    ]
    for m in list(METRICS)[:4]:
        ranked = sorted(rows, key=lambda r: r["scores"][m], reverse=True)
        picks = [ranked[0], ranked[len(ranked) // 2], ranked[-1]]
        md += ["", f"## {METRICS[m]}: 3 examples (highest, middle, lowest)", ""]
        for position, row in zip(("Highest", "Middle", "Lowest"), picks, strict=True):
            md += [f"### {position}", "", _example(row, m), ""]
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / f"ragas-report-{label}.md").write_text("\n".join(md) + "\n", "utf-8")
    results = json.dumps(rows, indent=2, ensure_ascii=False)
    (OUT / f"ragas-results-{label}.json").write_text(results, "utf-8")
    return means


# -------- Main --------
async def main():
    parser = argparse.ArgumentParser(description="RAGAS evaluation (real, billed calls).")
    parser.add_argument("label", help="name for the saved report, e.g. run4")
    parser.add_argument("--rerank", action="store_true", help="rerank search results")
    parser.add_argument("--limit", type=int, help="only the first N questions")
    args = parser.parse_args()
    items = json.loads(QUESTIONS.read_text("utf-8"))[: args.limit]
    client = AsyncOpenAI(
        api_key=openai_api_key(),
        max_retries=2,
        http_client=httpx2.AsyncClient(event_hooks={"response": [_count_tokens]}, timeout=120),
    )
    judge = llm_factory(MODEL, client=client)
    metrics = {
        "context_precision": ContextPrecisionWithReference(llm=judge),
        "context_recall": ContextRecall(llm=judge),
        "answer_relevancy": AnswerRelevancy(
            llm=judge, embeddings=RagasEmbeddings(client=client, model=EMBEDDING_MODEL)
        ),
        "faithfulness": Faithfulness(llm=judge),
        "response_groundedness": ResponseGroundedness(llm=judge),
    }
    answer_model = ChatOpenAI(model=MODEL, api_key=openai_api_key(), max_retries=1, timeout=120)
    with psycopg.connect(supabase_db_url(), autocommit=True) as conn:
        retrieve = build_search(conn, reranker=answer_model if args.rerank else None)
        gate = asyncio.Semaphore(3)
        with get_usage_metadata_callback() as answer_usage:
            rows = await asyncio.gather(
                *(evaluate_one(i, retrieve, answer_model, metrics, gate) for i in items)
            )
    price = PRICES[MODEL]
    cost = (estimate_cost(dict(answer_usage.usage_metadata)) or 0) + (
        (judge_usage["input"] - judge_usage["cached"]) * price["input"]
        + judge_usage["cached"] * price["cached"]
        + judge_usage["output"] * price["output"]
        + judge_usage["embedding"] * 0.02
    ) / 1_000_000
    means = write_report(rows, cost, args.label, args.rerank)
    for m, label in METRICS.items():
        print(f"{label:24} {means[m]:.0%}")
    print(f"Estimated cost: ${cost:.4f}  (judge tokens: {judge_usage})")


if __name__ == "__main__":
    asyncio.run(main())
