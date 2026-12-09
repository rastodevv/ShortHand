# Deep research prompt (paste into the research AI)

---

**Role:** You are a research analyst. Produce a rigorous, citation-backed report as a **downloadable PDF**.

**Goal:** I am building an AI chatbot that writes high-quality agent skills (`SKILL.md` files) and *workflow skills* (a `SKILL.md` that makes an AI agent run several other skills in a defined order, with the ordered steps written in YAML). I will train/prompt my chatbot using your findings, so I need concrete, reusable patterns, not general advice.

## Research questions

1. **Skills.** What makes a `SKILL.md` good? Cover: frontmatter (`name`, `description`, other fields), how to write the description so the agent triggers the skill correctly, structure (inputs, steps, rules, output format, examples), length, progressive disclosure (references/scripts/assets folders), tone, and common mistakes.
2. **Workflows.** How do the best published workflows chain multiple skills? Cover: step ordering, YAML schemas used in practice, passing outputs between steps, conditionals, parallel steps, error handling and retries, human approval points, and how the prose around the YAML tells the agent to execute it.
3. **Evidence.** Identify the **most downloaded / starred / installed** skills, workflows and comparable formats (e.g. Anthropic's official skills, community skill collections and marketplaces, Cursor rules, `AGENTS.md`, GitHub Actions / n8n / LangGraph-style workflow definitions as comparison). Rank by a stated metric (downloads, installs, stars, forks) with the date you measured it.
4. **Official guidance.** Summarize official documentation and best-practice guides from the tool vendors (Anthropic and others), quoting the key rules briefly.
5. **Quality testing.** How do people evaluate whether a skill works (test prompts, evals, trigger accuracy)? Include any published criteria or checklists.

## Source rules
- Prefer official docs, vendor repos, and high-adoption public repositories/marketplaces. Verified sources only.
- Every claim gets a citation with URL and access date. Mark anything you could not verify as "unverified".
- Do not invent skills, download counts, or quotes. If a number is unavailable, say so.
- Note the license of each example I might adapt, and keep quotes short (link rather than copy long text).

## Required output (PDF, structured)
1. Executive summary (1 page): the 10 rules that matter most.
2. Source table: name, URL, type, popularity metric and value, date, license.
3. **Anatomy of a great skill:** annotated breakdown of at least **5 real top examples** (excerpt + why it works).
4. **Anatomy of a great workflow:** annotated breakdown of at least **5 real examples**, including the YAML schema each uses.
5. A recommended **YAML schema for a workflow skill** (fields, types, required/optional, reference syntax between steps, failure handling), justified by the evidence.
6. **Do / Don't checklist** for skills and for workflows.
7. **Validation rules** a program can check automatically (e.g. required fields, description length, valid references, no cycles), each tied to a source.
8. **3 gold-standard templates** I can use as few-shot examples for my chatbot: one single skill, one 3-step workflow, one workflow with branching or error handling.
9. **Question flow:** the 5 questions a skill-writing assistant should ask users to gather what is needed for a strong skill or workflow.
10. Gaps and disagreements between sources, and what remains uncertain.

Length: thorough but scannable, use tables and code blocks. Write in English.
