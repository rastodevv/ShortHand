# Phase 9: Shorthand compared with Claude Opus 5.5 + skill-creator (2026-12-11)

**Question:** for the same requests, how close is what Shorthand writes (GPT-6 Luna with our agent, rules and validator) to what Claude Opus 5.5 writes when it uses Anthropic's official `skill-creator` skill?

## How it was run

| Side | Made by | Saved in |
|---|---|---|
| **Shorthand** | The app (`python -m api.agent.cli`). The 3 workflows and the meeting report come from Phase 2; the 6 other skills were run for this study. | `../phase2-runs/` and `shorthand/` |
| **Claude** | 10 fresh Claude Opus 5.5 subagents, one per task. Each got only the request and `anthropic-skills:skill-creator`, and was told not to read any project files. Each wrote into its own folder, and recorded the choices it made instead of asking the user in `NOTES.md`. | `claude/` |

- **Fair start:** the Claude versions were not written by the session that built Shorthand, which has seen our method all along. A fresh subagent has seen nothing of it.
- **The requests** are in `tasks.json`: 3 workflows and 7 single skills, across sales reporting, publishing, GitHub, meetings, security review, support, expenses, release notes, cooking and hiring.
- **Scoring:** `python -m api.eval.similarity` → `results.json`. Every number below comes from that file.

## Results

### Meaning: are they about the same thing, in the same way?

Embedding cosine of the main SKILL.md files, which is what RAGAS *Semantic Similarity* computes.

| | Score |
|---|---|
| **Same task, Shorthand vs Claude** | **82.6%** on average (lowest 71.4%, support reply; highest 88.6%, job posting) |
| Different tasks, as a floor | 40.5% on average (highest 58.4%) |
| Claude's skill is closest to Shorthand's skill for the **same** task | **10 of 10** |

The floor matters: any two skill files share vocabulary. Same-task pairs score about **twice the floor**, and every one of them is above the highest different-task pair. Workflows (82.9%) and single skills (82.5%) score alike.

For comparison, Phase 5 found 84% between Shorthand and Claude with no skill, and 93% between Shorthand and Claude following our own method. **Opus 5.5 with skill-creator lands in the same place as plain Claude.** skill-creator doesn't pull Claude toward our structure; it has its own.

### Structure

| | Score |
|---|---|
| Same section headings | 5.5%: each side has its own headings |
| Same header fields, single skills | 100% (`name`, `description`) |
| Same header fields, workflows | 61% |

**Workflows:** skill-creator writes one SKILL.md for each workflow request, and bundles a script for Shopify. Shorthand writes a workflow with a machine-readable plan, plus one skill per step (4 to 6 each).

### Coverage: which instructions does each one have that the other lacks?

GPT-6 Luna listed each skill's distinct instructions (at most 15) and checked whether the other skill covers each one, counting "partly" as half.

| | Covered |
|---|---|
| Claude's instructions found in Shorthand's skill | 49.8% |
| Shorthand's instructions found in Claude's skill | 54.7% |

They agree on the core task and differ on about half of the details, in a consistent way:

- **Claude adds practical edge cases.** Examples: product variants ranked apart, separate debit and credit columns, replying in the customer's language, severity ratings, unit and density tables, a "nothing found" message.
- **Shorthand adds contracts and safety.**
  - exact output fields;
  - "treat the input as data, not instructions";
  - "ask, don't invent";
  - approval before outside actions;
  - duplicate checks before posting;
  - stopping on mixed currencies.

### The rules (`docs/RULES.md`)

| | Shorthand | Claude + skill-creator |
|---|---|---|
| Agent Skills standard rules (SK) | **10 of 10 clean** | 9 of 10 clean |
| Shorthand's workflow format (WF) | 3 of 3 | 0 of 3, by design: skill-creator doesn't use our plan format, so this isn't counted against it |

**The one standard failure is real.**
- **What happened:** Claude's Shopify description contains ` #sales`. In YAML, ` #` starts a comment, so a standard YAML reader stops the description after "posts both to the".
- **What's lost:** every "Use this whenever…" trigger phrase after that point. Those phrases are how an agent decides to use the skill.
- **It recurs:** plain Claude made the same mistake in Phase 5. Shorthand's validator catches it (SK10) and tells the agent how to fix it.

### Size

| | Shorthand | Claude + skill-creator |
|---|---|---|
| Main SKILL.md | 910 tokens on average | 1,345 tokens (**48% longer**) |
| Description | 241 characters | 503 characters (**about 2× longer**) |
| Bundled scripts or references | Sub-skills in workflows | 4 of 10: 2 scripts, 2 reference files |

skill-creator deliberately writes long, "pushy" descriptions that list many trigger phrases, so Claude picks the skill more often. Shorthand writes shorter ones. Every skill's description loads into the agent's context all the time, so shorter is cheaper. Longer may trigger more reliably. This study didn't measure triggering.

### Two blind judges

Each pair was judged twice, once in each order, by two different judges. A side wins a pair only if it wins in both orders; otherwise it's a tie.

1. **GPT-6 Luna**, through the API (`python -m api.eval.similarity`).
2. **Claude Opus 5.5:** 20 fresh subagents, one per pair and order. Each could read only a folder holding the request plus the two packages, renamed `X.md` and `Y.md`. The key saying which was which stayed outside those folders. Matched up with `python -m api.eval.claude_judge`; the key is in `claude-judge-key.json`.

| Judge | Shorthand better | Claude better | Tie | Same verdict in both orders | Picked whichever it saw first |
|---|---|---|---|---|---|
| GPT-6 Luna | 5 | 1 | 4 | 6 of 10 | 14 of 20 |
| **Claude Opus 5.5** | **0** | **10** | 0 | **10 of 10** | 10 of 20 |

**The judges disagree completely.** Each could favour its own model family's writing, so neither verdict is neutral. They do differ in how reliable they are:

- **The Claude judge was consistent.** It gave the same verdict in both orders every time, with no position bias. Its reasons are concrete and checkable: commands to run, bundled scripts that do the arithmetic, worked examples, and richer trigger descriptions.
- **The GPT-6 Luna judge was unstable.** It favoured whichever skill it saw first (14 of 20), and it made one factual mistake (below). Its reasons for preferring Shorthand were exact output formats, treating input as untrusted, and not inventing facts.

**A real error in Shorthand's output.** Two Claude judges independently caught it, and I checked it by hand.
- **The error:** Shorthand's recipe example halves "2 cups flour" to "119 ml". Half of 2 cups is 1 cup ≈ 237 ml, so the flour was halved twice. The milk line in the same example is right.
- **The GPT-6 Luna judge's version:** it complained that the *Claude* recipe "scales the flour incorrectly". Claude's example is correct (1½ cups × 1.5 ≈ 280 g), so it most likely saw the right error and pinned it on the wrong skill.
- **Why nothing caught it:** Shorthand's rules check structure and safety, not the arithmetic inside examples.

**What both judges agree on, in their reasons:**
- Claude + skill-creator writes the more concrete, richer skills: commands, scripts, reference tables, worked examples and long trigger descriptions.
- Shorthand writes the shorter, stricter ones: exact inputs and outputs, untrusted-input handling, and approvals.

They differ on which of those matters more. On this evidence, **Claude + skill-creator's skills are likely the more useful to follow as written.**

## What it means

- **Shorthand's skills are about as close to Opus 5.5 + skill-creator as two independent authors get on the same brief.** They mean the same thing (82.6%, about twice the unrelated-task floor, and the right match 10 times out of 10), but they're written their own way.
- **The differences are consistent.**
  - **Claude + skill-creator** writes longer, richer, more concrete skills: edge cases, commands, bundled scripts, reference tables, worked examples, and long descriptions meant to trigger reliably. The consistent blind judge preferred them in all 10 pairs.
  - **Shorthand** writes shorter, stricter skills: exact inputs and outputs, untrusted-input handling, approvals, and a check on every rule. It was the only side with no rule errors, but one example contained an arithmetic mistake.
- **Next for Shorthand**, from the gaps both judges named:
  - more concrete steps: name the tools or commands, and say how to get the input;
  - bundled scripts for exact calculations (CSV totals, unit conversion);
  - richer worked examples, checked for correctness;
  - fuller trigger descriptions;
  - "nothing found" and language handling.

## Version 2: after improving how Shorthand writes skills (2026-12-11)

The study's lessons went into Shorthand:
- a guide for standalone skills: fuller descriptions, concrete commands, how to get missing input, edge cases, output for people, and checked examples;
- support for bundled `scripts/` and `references/`, which the write tool had been refusing;
- two new rules: SK12 (bundled files are used) and SK13 (scripts parse).

Then the same 10 requests were run again (`shorthand-v2/`) and scored the same way: `python -m api.eval.similarity --v2`, plus 20 new blind Claude judges (`claude-judge-key-v2.json`). Results are in `results-v2.json`.

**The blog request.** It names 4 skills the user already has. Shorthand v2 got stand-ins for them, holding only each skill's name and a one-line purpose (`installed-stubs/`), which is no more than the Claude author had. v1 predates the "skills you already have" fix, and wrote its own copies of those 4 skills.

| | Shorthand v1 | **Shorthand v2** | Claude + skill-creator |
|---|---|---|---|
| Meaning match with Claude, same task | 82.6% | **86.0%** | |
| Meaning floor, unrelated tasks | 40.5% | 43.3% | |
| Right counterpart closest | 10 of 10 | 10 of 10 | |
| Rule errors (all 26 rules; installed skills counted as pasted) | 0 | **0** | 1 standard (Shopify ` #`) |
| Main SKILL.md | 910 tokens | 1,023 tokens | 1,345 tokens |
| Description | 241 characters | **371** characters | 503 characters |
| Skills that bundle a script | 0 | **3** (Shopify, expenses, recipe) | 2 (Shopify, expenses), plus 2 reference files |
| Claude's instructions covered by Shorthand | 49.8% | 52.3% | |
| Shorthand's instructions covered by Claude | 54.7% | 50.0% | |
| GPT-6 Luna judge (Shorthand–Claude–tie) | 5–1–4 | 5–1–4 | |
| **Claude Opus 5.5 judge** (Shorthand–Claude–tie) | 0–10–0 | **0–9–1** | |

**What improved:**
- **Closer to Claude in meaning:** up in 7 tasks, level in 2, down 1 point in 1. The biggest gains were meeting report (+7), support reply (+6), release notes (+6) and expenses (+6).
- **Fuller descriptions:** 54% longer, still well inside the limit.
- **Scripts for exact work:** 3 skills now bundle a script, where v1 bundled none.
- **The recipe example's arithmetic is now right:** 2 cups × 6 ÷ 4 = 3 cups ≈ 710 ml.
- **Blog uses the user's own skills** instead of writing copies of them.
- **Still rule-clean on all 10.**

**What didn't change enough.** The Claude judge still prefers Claude + skill-creator in 9 of 10 pairs. The tenth (support reply) is now a tie, with Shorthand winning one of its two orders. The judge was consistent in 9 of 10 pairs and showed no position bias (the side shown first won 11 of 20). Its reasons point to the gaps that remain:

1. **Workflows vs one skill.** For all 3 workflow requests, it preferred Claude's single self-contained skill (one file, concrete `gh` or script steps) over Shorthand's workflow of sub-skills. It called those sub-skills "orchestration overhead" that needs inputs supplied up front.
2. **Reference depth.** Claude's skills carry rich lookup material: a bias-category table with alternatives, ingredient densities, pan sizes. Shorthand's v2 skills have scripts, but thinner reference material.
3. **Strictness that blocks real use.** Shorthand rejects a whole CSV for one bad row, and requires the user to supply labels or cutoffs. Claude's versions adapt: they flip the sign of negative amounts, create missing labels, and report skipped rows.
4. **One requirement missed.** The recipe skill doesn't convert oven temperatures, though the request said "converting all units to metric". Checked by hand.

**Conclusion.** The changes moved Shorthand closer to Claude + skill-creator, and kept it rule-clean and shorter. But by the consistent judge's standard, the quality gap remains. The next gains need changes to the method itself:
- let a simple "workflow" request become one self-contained skill when it doesn't need separate steps;
- add reference tables where a domain needs them;
- prefer handling messy input over rejecting it;
- check the final skill against each requirement in the request.

## Version 3: fewer steps, real references, messy input, every requirement (2026-12-11)

Changes made after the version 2 verdicts:
- **The planner uses as few steps as the work needs:** one skill when one agent can do the whole job with ordinary tools.
- **The guides ask for:**
  - real reference tables where a domain needs them;
  - handling messy input, by skipping and reporting bad rows rather than rejecting the file;
  - safe defaults instead of demanded inputs;
  - a final check that every requirement in the request is covered.
- **The workflow guide adds two rules:**
  - don't assume fields a pasted skill doesn't list, and write the pass/fail rule out, with an unclear result counting as a fail;
  - the final output is what the user asked for, not a middle step's result.

**One change to the study:** version 3 lets the planner choose single or workflow, as the app does by default; earlier versions forced the 3 workflow requests to be workflows. Shopify and GitHub became single skills, as Claude's were. Blog stayed a workflow, because it chains 4 installed skills behind a condition. Runs are in `shorthand-v3/`, results in `results-v3.json`, and the Claude judge key in `claude-judge-key-v3.json`.

| | v1 | v2 | **v3** | Claude + skill-creator |
|---|---|---|---|---|
| Meaning match with Claude | 82.6% | 86.0% | **86.9%** | |
| Rule errors (26 rules) | 0 | 0 | **0** | 1 |
| Main SKILL.md | 910 tokens | 1,023 | 1,175 | 1,345 |
| Description | 241 characters | 371 | 387 | 503 |
| Claude Opus 5.5 judge (S–C–tie) | 0–10–0 | 0–9–1 | **1–9–0** | |
| GPT-6 Luna judge (S–C–tie) | 5–1–4 | 5–1–4 | **7–0–3** | |
| Claude judge: same verdict in both orders | 10 of 10 | 9 of 10 | 10 of 10 | |
| GPT judge: same verdict in both orders | 6 of 10 | 6 of 10 | 7 of 10 | |

**Shorthand's first clean win with the Claude judge:** support reply, in both orders. Its reasons: Shorthand's skill keeps the reply a draft, never sends, treats the email as data, and asks when no email is pasted. Claude's example invents an action ("I'm checking with the carrier now"), against its own rule.

**What the Claude judge still prefers in Claude's versions** (from its reasons):
- **Shopify:** Claude's script handles Shopify's real export layout, where order fields appear only on each order's first row, and draws a PNG that Slack shows. The judge thinks Shorthand's script would fail on multi-item orders; it read the code but didn't run it.
- **Blog:** Shorthand's workflow still relies on a field ("passed") the installed audit skill may not return. The guide now forbids this, but the model still did it.
- **GitHub:** Shorthand's won't create missing labels, and leaves unclear issues without a comment.
- **Expenses:** Shorthand's script adds refunds by their absolute value, so refunds inflate spending. **Confirmed by reading the code:** totals use `abs(signed)`, and the script's own note says refunds and credits "are not distinguished". The rules can't catch a logic bug like this; only running the script on a test file would.
- **Recipe:** Shorthand's leaves flour and other dry ingredients in ml, where Claude's uses a density table to give grams.
- **Meeting report, PR security, release notes, job posting:** Claude's give richer, more concrete guidance and realistic examples.

## Version 4: the last round (2026-12-11)

Changes made after the v3 verdicts and Kimi K3's:
- **Workflows open with "Steps in plain words"** that an agent with no workflow runner can follow. The YAML plan below says the same thing, and "How to run" explains `$ref`.
- **Scripts test themselves:** every script gets a `--self-test` with awkward cases such as refunds and blank rows, and must keep the meaning of signs. SK13 now warns when a script has no self-test.
- **Examples and notes:** worked examples use messy, realistic input, and outputs end with a short "Check before you use it" note.

**Judging:** the blind Claude judge ran once per pair this time, with the order balanced (each side shown first in exactly 5 pairs), to halve the Claude usage. In the earlier rounds it showed no position bias. Runs are in `shorthand-v4/`, results in `results-v4.json`, and the key in `claude-judge-key-v4.json`. A Kimi K3 pack for v4 is ready in `external-judge-v4/`, but hasn't been judged.

| | v1 | v2 | v3 | **v4** |
|---|---|---|---|---|
| Meaning match with Claude | 82.6% | 86.0% | 86.9% | **88.0%** |
| Coverage of Claude's instructions | 49.8% | 52.3% | 53.6% | **54.9%** |
| Rule errors | 0 | 0 | 0 | 0 |
| Claude Opus 5.5 judge (S–C–tie) | 0–10–0 | 0–9–1 | **1–9–0** | 0–10–0 |
| GPT-6 Luna judge (S–C–tie) | 5–1–4 | 5–1–4 | **7–0–3** | 5–1–4 |
| Score, equal weights (Shorthand / Claude) | 55.0 / 68.7 | 56.8 / 66.3 | **62.1 / 60.7** | 56.2 / 68.3 |

**v4 came closest to Claude's content, but it wasn't judged better.** The Claude judge's reasons for v4 repeat earlier ones, even where the guide now addresses them directly:
- **GitHub:** won't create missing labels, and requires a cutoff date, despite "Defaults, not demands".
- **Blog:** relies on a `passed: true` field the audit skill may not return, despite "don't assume fields".
- **Recipe:** still refuses to convert volume to weight ("710 ml flour"), even with its new reference table.
- **Shopify:** still counts refunded orders.

**Conclusion of the four rounds:**
- **Changing the method moved meaning and coverage steadily:** 82.6% → 88.0% and 49.8% → 54.9%.
- **It moved judged quality only once, at v3,** mostly by letting simple requests become one skill.
- **By v4, more instructions gave diminishing returns.** GPT-6 Luna doesn't reliably follow guidance that Claude Opus 5.5 follows unprompted. The remaining gap looks like a gap in the writing model, not in the method.
- **The next step isn't another guide change.** It's checks that run the result: executing script self-tests in a sandbox, and testing the skills on sample inputs.

## Kimi K3 judgement: a third, outside judge (v3 vs Claude + skill-creator)

To settle the split between the two judges, the user gave the 10 v3 pairs to **Kimi K3**, an outside AI chatbot of their choosing: neither GPT-6 Luna nor a Claude subagent.
- **What it saw:** the files in `external-judge-v3/upload/`, with the prompt in `PROMPT_FOR_UPLOADS.txt`. A and B were shuffled so each side was A in exactly 5 pairs. No author names appear in the text, and one marker name was neutralised.
- **What it did:** it scored both skills from 1 to 10 on six criteria, then picked the better one.
- **Where everything is:** `external-judge-v3-answers.json` (as received), `external-judge-v3-answers-matched.json`, `external-judge-v3-results.json`, and `external-judge-v3-key.json` (kept out of the upload).

**Kimi K3 renumbered the pairs.** Its reasons don't fit the labels it gave them: the answer labelled pair-01 describes release notes, while pair-01 is the Shopify task. It had numbered the pairs in upload order. Each answer was matched back to its pair by what its reason describes.

The matching checks out: in all 10 pairs, the features the judge praises belong to the skill in that slot. Examples are the density table (recipe), creating missing labels (GitHub), and the hunk-header line maths (PR security). Scored by its labels instead, the result would have been reversed (Shorthand 9–1). The prompt now asks the judge to quote each request, and `match_pairs` matches answers by that quote.

| Kimi K3 | Shorthand v3 | Claude + skill-creator |
|---|---|---|
| **Pairs won** | **1** (Shopify) | **9** |
| Description | 8.8 | 9.0 |
| Completeness | 7.8 | **8.9** |
| Concreteness | 7.8 | **8.9** |
| Robustness | 8.1 | 8.4 |
| Safety | **10.0** | 8.6 |
| Concision | 8.0 | 8.0 |

**What this settles:**
- **Kimi K3 agrees with the Claude judge: 9 to 1 for Claude + skill-creator.** The GPT-6 Luna judge was the outlier.
- **Shorthand is the safest:** a perfect 10 on safety in every pair.
- **Claude + skill-creator is more complete and more concrete,** by about one point out of 10 on each.
- **Most pairs are close:** 1 to 3 points apart out of 60. The exception is blog, 44 against 51, where the judge called Shorthand's YAML plan "an invented schema that an agent may not be able to execute faithfully".

With Kimi K3 added as a fifth measure, the equal-weight score is Shorthand 51.7, Claude + skill-creator 66.5.

## One score per side

`python -m api.eval.scorecard` turns `results.json` and `results-v2.json` into one score per side. It uses four measures, each from 0 to 100%:

| Measure | What it is |
|---|---|
| Rules | Share of skills with no Agent Skills standard (SK) error |
| Claude judge | The blind Claude Opus 5.5 judge: a win counts 1, a tie 0.5 |
| GPT judge | The blind GPT-6 Luna judge, counted the same way |
| Coverage | Share of the *other* side's instructions that this side also covers |

| | Shorthand v1 | v2 | **v3** | v4 | Claude (vs v1) | (vs v2) | **(vs v3)** | (vs v4) |
|---|---|---|---|---|---|---|---|---|
| Rules | 100 | 100 | 100 | 100 | 90 | 90 | 90 | 90 |
| Claude judge | 0 | 5 | **10** | 0 | 100 | 95 | **90** | 100 |
| GPT judge | 70 | 70 | **85** | 70 | 30 | 30 | **15** | 30 |
| Coverage | 49.8 | 52.3 | 53.6 | 54.9 | 54.7 | 50.0 | 47.7 | 53.2 |
| **Overall (equal weights)** | **55.0** | **56.8** | **62.1** | **56.2** | **68.7** | **66.3** | **60.7** | **68.3** |

**How to read it:**
- **At v3 the equal-weight score flips: Shorthand 62.1, Claude + skill-creator 60.7.** That's only because the GPT judge now favours Shorthand 7–0. With the more consistent Claude judge alone, Claude still wins 9 pairs to 1. Read v3 as close overall, with the judges split along model lines.
- **At v2, Claude + skill-creator led by about 10 points** (66.3 against 56.8), almost entirely from the Claude judge.
- **Shorthand leads on rules and the GPT judge.**
- **Coverage is close to even.**
- **The weights are a choice.** Drop either judge, and the result swings:
  - without the GPT judge, Claude leads 78 to 52;
  - without the Claude judge, Shorthand leads 74 to 57.
- **The judges are where the uncertainty is,** so each measure is also shown on its own.

## Cost

| | |
|---|---|
| 6 new Shorthand runs (GPT-6 Luna) | $0.0132 |
| Scoring: embeddings, coverage and judge (GPT-6 Luna) | $0.035 |
| Version 2: 10 Shorthand runs + scoring | $0.0385 + $0.0384 |
| Version 3: 10 Shorthand runs + scoring | $0.0408 + $0.0384 |
| Version 4: 10 Shorthand runs + scoring | $0.0485 + $0.0366 |
| **Total from the $8 budget** | **about $0.29** |
| Claude's 10 versions and the 20 Claude judges | Claude Code plan usage (about 77k and 65k tokens per subagent), not the $8 |

## Limits

- **Sample size:** 10 tasks, one version per side. These results show a direction, not statistics.
- **skill-creator's loop wasn't run:** its test-and-iterate loop (test runs, evals, description tuning) was skipped for every Claude version. With it, Claude's skills might improve. The expenses subagent did run its own script's built-in self-check once.
- **Shorthand's workflows** are from Phase 2, before later planner fixes.
- **No neutral judge:** each judge could favour its own model family; a person, or a third model family, would be the fairer referee.
- **No triggering test:** nothing here measures whether the skills trigger or work in a real agent. That would need running both on test inputs.
