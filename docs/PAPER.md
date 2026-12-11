# Shorthand: writing Agent Skills that follow the standard, checked by rules and judged against Claude

*Research paper, December 2026. Every number links to the file that produced it, in the project's `docs/research/` folder.*

## Abstract

An Agent Skill is a folder with a `SKILL.md` file: a short YAML header with a name and description, then instructions an AI agent loads when the task calls for it. Skills are easy to write and hard to write well: a weak description means the agent never picks the skill, and loose instructions mean it does the job differently each time.

Shorthand is a web app that writes a skill, or a workflow that chains several skills, from a plain request. A planner proposes the steps, the user approves them, and an agent writes the files on a low-cost model (GPT-6 Luna). Before anyone sees the result, 26 rules check it, and the agent gets two rounds to fix what fails.

We compared Shorthand with Claude Opus 5.5 using Anthropic's own `skill-creator` skill, on the same 10 requests. Over four rounds of improvement, Shorthand's skills came to mean nearly the same as Claude's (88% meaning match at best, against 45% for unrelated tasks). They also stayed the only rule-clean side, and scored highest on safety. But two independent judges still preferred Claude's skills in most pairs, for being more complete and concrete. This paper describes the method, the rules, the measurements, and what the comparison taught us.

## 1. What makes a skill good

The method comes from a review of the open Agent Skills specification, Anthropic's authoring guidance, the most-installed public skills, and workflow systems such as GitHub Actions, LangGraph and n8n ([Research_Report.md](research/Research_Report.md), 34 sources). Its main findings:

1. **The description is the routing interface.** An agent chooses a skill from its description alone, so the description must say what the skill does, when to use it, and how people ask for it.
2. **Keep the main file lean** (under 500 lines), and load detail progressively: references in `references/`, exact work in `scripts/`.
3. **Describe observable inputs, ordered steps, rules and an output contract,** with a realistic example rather than generic encouragement.
4. **YAML is not execution.** The standard defines no workflow engine. A plan written in YAML needs an interpreter, or instructions an agent can follow without one.
5. **Make handoffs explicit, and put approval before any action with consequences.** Prose alone doesn't enforce anything.
6. **Evaluate before trusting:** compare with a baseline and check the result, rather than assuming popular means good.

## 2. How Shorthand works

1. **Safety check.** Rules catch hidden characters and oversized input. Then a moderation model and a separate guard model, with their own key and prompt, judge the request. Nothing else runs until it passes. On 23 labelled cases, all 11 attacks were blocked and all 12 normal requests allowed ([phase3-safety](research/phase3-safety/README.md)).
2. **Plan.** The planner turns the request into steps, using as few as the work needs. The user approves it, and picks one skill or a workflow.
3. **Write.** A LangChain tool-calling agent writes the files. It follows a written guide and can search a knowledge base built from the research. Retrieval was measured with RAGAS: 97% context precision after adding a reranker, up from 76% ([phase5-rag](research/phase5-rag/README.md)).
4. **Check and fix.** The app runs all 26 rules. Errors go back to the agent with plain explanations, for at most two rounds of fixes. Only a package that passes every rule is delivered.
5. **Deliver.** A single skill is delivered as one `.md` file, or a `.zip` when it bundles scripts or references. A workflow is a `.zip` holding the workflow and every skill it needs.

## 3. The rules

26 rules, listed with their sources on the standards page and in [RULES.md](RULES.md). They are plain code, with no AI involved:
- **Every SKILL.md (SK01–SK13):** a valid header, name and description limits, safe YAML only, a description that says when to use the skill, size limits, and bundled files that are mentioned, parse, and test themselves.
- **Workflow plans (WF1–WF9):** one parseable plan, unique step ids, references that point backwards only, approval on every outside action, and no retries on outside actions. Every step has a checkable "done", and fields match between steps.
- **The approved plan (EX1–EX4):** the delivered files follow the plan the user approved, and never overwrite a skill the user already has.

The rules found real faults in other authors' work. Claude, with and without `skill-creator`, twice wrote a description containing ` #`. YAML reads that as a comment, so every trigger phrase after it is lost. Shorthand's SK10 catches this and explains the fix.

## 4. Evaluation against Claude Opus 5.5 with skill-creator

**Setup** ([phase9-similarity](research/phase9-similarity/README.md)).
- **Requests:** 10 of them, across 3 workflows and 7 single skills.
- **Claude's versions:** written by 10 fresh Claude Opus 5.5 subagents. Each had only the request and the official `skill-creator` skill, and could read nothing else.
- **Shorthand's versions:** written by the app, in four versions; each round changed the method based on the last round's findings.
- **Measures:** meaning match against a floor of unrelated pairs, structure, coverage of each other's instructions, rule errors, and size.
- **Judges, all blind and run in both orders:** GPT-6 Luna, 20 fresh Claude Opus 5.5 subagents, and, for version 3, Kimi K3, an outside chatbot chosen by the user.

**Results across the four rounds** (full tables: [README](research/phase9-similarity/README.md), [results-v4.json](research/phase9-similarity/results-v4.json)):

| | v1 | v2 | v3 | v4 |
|---|---|---|---|---|
| Meaning match with Claude (unrelated tasks: 41–45%) | 82.6% | 86.0% | 86.9% | **88.0%** |
| Coverage of Claude's instructions | 49.8% | 52.3% | 53.6% | **54.9%** |
| Rule errors (Claude: 1 in 10) | 0 | 0 | 0 | 0 |
| Claude Opus 5.5 judge, pairs won by Shorthand | 0 | 0 (1 tie) | **1** | 0 |
| GPT-6 Luna judge, pairs won by Shorthand | 5 (4 ties) | 5 (4 ties) | **7** (3 ties) | 5 (4 ties) |
| Kimi K3 judge, pairs won by Shorthand | | | 1 | |

**What the judges agree on** (Kimi K3's scores for v3, out of 10):
- **Shorthand's skills are the safest:** 10.0 against 8.6. They treat input as data, never invent facts, and ask before any outside action.
- **Claude + skill-creator's skills are more complete and more concrete:** 8.9 against 7.8 on each. They carry richer reference tables, scripts that cope with real export formats, and fuller worked examples.

**What the rounds show:**
- **Every change to the method moved meaning and coverage up.**
- **Judged quality moved once:** at v3, when simple requests became one self-contained skill.
- **The v4 additions** (steps in plain words, self-testing scripts, realistic examples) made the skills closer in content, but not judged better.
- **The judges' repeated reasons show GPT-6 Luna not following guidance it was given:** create missing labels, convert all units, don't assume fields. So the remaining gap sits in the writing model more than in the method.

## 5. Limits

- **Sample size:** 10 requests and one version per side per round. The results show a direction, not statistics.
- **Judge bias:** each judge may favour its own model family. That's why there are three, including an outside one.
- **Validation isn't execution:** no skill was run on real data, so triggering and real output aren't measured. A bug inside a script (counting refunds as spending) got past all the rules; script self-tests are the step taken against it.
- **skill-creator's own loop wasn't run:** its test-and-improve loop was skipped, so Claude's versions might improve further with it.
- **Model generations:** both Shorthand's and Claude's results depend on the model versions available in December 2026.

## 5b. Cost

The study cost about $0.29 of the $8 budget (the project as a whole about $0.43) for real model calls. Claude's versions and the Claude judges ran in Claude Code, outside that budget.

## 6. Conclusion

A low-cost model, guided by a researched method and held to 26 machine-checked rules, writes skills that mean almost the same as Claude Opus 5.5 with `skill-creator`. It writes them shorter, and with stricter safety and no rule errors. The judges' reasons point to the remaining gap: concrete detail, scripts that cope with real data, and workflows an agent can follow without a runner. Four rounds of method changes brought Shorthand's content steadily closer to Claude's. Judged quality improved once, and then levelled off. The next gains should come from checks that run the result (script self-tests in a sandbox, sample inputs) and from a stronger writing model, not from more instructions. Running both sides' skills on real tasks, with a larger sample, would make the comparison stronger.
