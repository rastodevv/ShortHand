# Engineering Reliable Agent Skills and Workflow Skills
Evidence review and implementation blueprint | Access date: 9 December 2026

## Executive summary: the 10 rules that matter most
1. Treat description as the routing interface. State the capability, realistic user intents, and boundaries; test positive requests and near-miss negatives separately. [S1, S17]
2. Generate standards-compliant packaging first: SKILL.md, YAML frontmatter, name and description. Keep product-specific extensions out of the portable core. [S1, S34]
3. Keep the main instructions lean: aim below 500 lines and 5,000 tokens; these are recommendations, not universal parser rejection limits. [S1, S2]
4. Describe observable inputs, ordered actions, constraints, and output contracts. Use representative input/output pairs rather than generic encouragement. [S2]
5. Load detail progressively: instructions in SKILL.md, documentation in references/, deterministic helpers in scripts/, reusable output resources in assets/. Link resources explicitly. [S1, S2]
6. Match precision to risk. Give exact commands for fragile operations; allow judgment for creative or context-dependent work. Explain why important constraints exist. [S2, S4]
7. Do not equate YAML with execution. The standard permits arbitrary Markdown bodies; it does not define a workflow scheduler, reference syntax, or retry semantics. A workflow DSL needs an interpreter or explicit agent-execution contract. [S1, S19, S22]
8. Make handoffs explicit: stable step IDs, declared dependencies, typed outputs, artifact paths, validation gates, and durable progress. Prefer file handoffs to pasting entire histories. [S16, S19, S20]
9. Separate transient retries, invalid-output repair, blocked work, and human decisions. Approval must precede the consequential action; prose alone is not enforcement. [S16, S21, S24]
10. Evaluate before trusting or copying. Compare with a baseline, measure routing and task success, inspect traces, and check the local license rather than assuming a repository-wide label applies. [S2, S4, S11, S18]

Bottom line: build a portable skill author plus a separately versioned workflow compiler/validator. The workflow schema recommended here is an original design, not an existing Agent Skills standard. Published high-adoption skill chaining is often prose or graph notation, not YAML. [S1, S15, S16]


## 1. Scope, evidence rules, and how to read this report
This review addresses reusable generation patterns, not a claim that popular prompts are causally superior. Evidence consists of official standards, vendor documentation, source files, local licenses, and public marketplace/repository counters. Every source citation resolves to a URL in the source register; all were accessed on 2026-12-09. Raw files and moving default branches are snapshots at access, not immutable releases. No model execution experiment was performed for this report. [S1–S34]

Evidence labels: “Verified” means the retrieved source states or shows the fact; it does not mean independently audited. “Recommendation” means this report's design inference. “Unverified” means the detail could not be established. Code marked “original” is newly authored illustrative material, not a discovered public skill or a proven production implementation.

Popularity method: separate all-time marketplace installs from GitHub repository stars. Preserve rounded displays exactly. Stars measure repository attention; installs measure marketplace-reported installation activity, not unique humans, active use, safety, or quality. There is no verified universal census across marketplaces or workflow formats in the reviewed evidence. [S3, S14, S15, S23, S27, S31]

Important scope limitation: five individually top-ranked, native-YAML, multi-SKILL.md workflows were not verified. Rather than invent them, Section 5 analyzes six published workflow examples: two skill coordinators, two GitHub YAML examples, one Python graph example, and one n8n error workflow. Each explicitly states its actual schema. No-YAML examples are not represented as YAML-native. [S4, S16, S20–S22, S25, S26]

## 2. Adoption rankings and source register
### 2.1 Marketplace ranking: displayed all-time installs
The first ten visible leaderboard entries below retain the marketplace's order, including ties caused by rounding. These are marketplace popularity observations, not endorsements; most are not the detailed anatomy examples. Access/measurement date is 2026-12-09 for every row. Licenses not inspected are explicitly unverified. [S14]

|Rank|Skill and publisher|Displayed installs|Adaptation license|
|1|find-skills — vercel-labs/skills|4.7M|MIT [S13]|
|2|agent-browser — vercel-labs/agent-browser|1.9M|Unverified|
|3|design-mobile-apps — designed-by-ai/skills|1.9M|Unverified|
|4|hyperframes-cli — heygen-com/hyperframes|1.9M|Unverified|
|5|hyperframes — heygen-com/hyperframes|1.8M|Unverified|
|6|media-use — heygen-com/hyperframes|1.7M|Unverified|
|7|reddit-automation — flowkit-labs/skills|1.7M|Unverified|
|8|grill-me — mattpocock/skills|1.7M|Unverified|
|9|hyperframes-registry — heygen-com/hyperframes|1.6M|Unverified|
|10|grill-with-docs — mattpocock/skills|1.4M|Unverified|

Relevant inspected/related skills elsewhere in the listing: frontend-design rank 16, 1.2M; vercel-react-best-practices rank 55, 970.8K; web-design-guidelines rank 58, 957.0K; brainstorming from Superpowers rank 201, 459.2K; skill-creator rank 211, 455.0K. Licenses for the two Vercel agent-skills examples were not verified; they are not copied here. All values are the listing's rounded displays. [S14]

### 2.2 Repository ranking: inspected collections and comparison engines
This is a descending ranking within the reviewed set, not a worldwide top list. The engine's stars are never attributed to an individual workflow. Values were observed on 2026-12-09. [S3, S15, S23, S27, S31]

|Rank|Repository|Stars|Category|License|
|1|obra/superpowers|335.2k|Community skills + methodology|MIT [S15]|
|2|n8n-io/n8n|213.5k|Workflow engine|Sustainable Use / Enterprise [S29]|
|3|anthropics/skills|205.7k|Official vendor skill collection|Mixed; inspect local files [S3, S11]|
|4|langchain-ai/langgraph|46.0k|Graph orchestration engine|MIT [S23]|
|5|agentsmd/agents.md|25.9k|Instruction-format project|MIT [S31]|

No comparable global install count for Cursor rules or GitHub Actions workflow files was verified. No example-specific downloads/stars were verified for the GitHub, LangGraph, or n8n documentation examples. A framework repository's stars must not fill those gaps. [S19–S23, S25–S27, S32]

### 2.3 Source register
The following register supplies the source name, direct URL, type, observed metric, access date, and license. “N/A” means no relevant popularity metric for that source, not zero popularity.

### S1 — Agent Skills specification
URL: https://agentskills.io/specification

Type: Official standard. Popularity: N/A. Accessed/measured: 2026-12-09. License: Documentation license unverified.

### S2 — Anthropic authoring best practices
URL: https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices

Type: Vendor guide. Popularity: N/A. Accessed/measured: 2026-12-09. License: Page reuse license unverified.

### S3 — Anthropic skills repository
URL: https://github.com/anthropics/skills

Type: Vendor collection. Popularity: 205.7k stars; 24.1k forks (rounded). Accessed/measured: 2026-12-09. License: Mixed; inspect each skill.

### S4 — skill-creator SKILL.md
URL: https://raw.githubusercontent.com/anthropics/skills/main/skills/skill-creator/SKILL.md

Type: Vendor skill / prose workflow. Popularity: 455.0K installs on skills.sh. Accessed/measured: 2026-12-09. License: Apache-2.0; S5.

### S5 — skill-creator license
URL: https://raw.githubusercontent.com/anthropics/skills/main/skills/skill-creator/LICENSE.txt

Type: Local license. Popularity: N/A. Accessed/measured: 2026-12-09. License: Apache-2.0.

### S6 — frontend-design SKILL.md
URL: https://raw.githubusercontent.com/anthropics/skills/main/skills/frontend-design/SKILL.md

Type: Vendor skill. Popularity: 1.2M installs on skills.sh. Accessed/measured: 2026-12-09. License: Apache-2.0; S7.

### S7 — frontend-design license
URL: https://raw.githubusercontent.com/anthropics/skills/main/skills/frontend-design/LICENSE.txt

Type: Local license. Popularity: N/A. Accessed/measured: 2026-12-09. License: Apache-2.0.

### S8 — webapp-testing SKILL.md
URL: https://raw.githubusercontent.com/anthropics/skills/main/skills/webapp-testing/SKILL.md

Type: Vendor skill. Popularity: Individual installs unavailable in retrieved listing. Accessed/measured: 2026-12-09. License: Apache-2.0; S9.

### S9 — webapp-testing license
URL: https://raw.githubusercontent.com/anthropics/skills/main/skills/webapp-testing/LICENSE.txt

Type: Local license. Popularity: N/A. Accessed/measured: 2026-12-09. License: Apache-2.0.

### S10 — pdf SKILL.md
URL: https://raw.githubusercontent.com/anthropics/skills/main/skills/pdf/SKILL.md

Type: Vendor skill. Popularity: Individual installs unavailable in retrieved listing. Accessed/measured: 2026-12-09. License: Conflicting; restrictive local terms S11.

### S11 — pdf local license
URL: https://raw.githubusercontent.com/anthropics/skills/main/skills/pdf/LICENSE.txt

Type: Local license. Popularity: N/A. Accessed/measured: 2026-12-09. License: All rights reserved; copying/derivatives restricted.

### S12 — find-skills SKILL.md
URL: https://raw.githubusercontent.com/vercel-labs/skills/main/skills/find-skills/SKILL.md

Type: Vendor discovery skill. Popularity: 4.7M installs on skills.sh. Accessed/measured: 2026-12-09. License: MIT; S13.

### S13 — Vercel skills license
URL: https://raw.githubusercontent.com/vercel-labs/skills/main/LICENSE

Type: Repository license. Popularity: N/A. Accessed/measured: 2026-12-09. License: MIT.

### S14 — skills.sh leaderboard
URL: https://skills.sh

Type: Marketplace / installation ranking. Popularity: Displayed all-time installs; rounded. Accessed/measured: 2026-12-09. License: Listing/content reuse license unverified.

### S15 — Superpowers repository
URL: https://github.com/obra/superpowers

Type: Community skill collection / workflow. Popularity: 335.2k stars; 29.9k forks (rounded). Accessed/measured: 2026-12-09. License: MIT, repository declaration.

### S16 — subagent-driven-development
URL: https://raw.githubusercontent.com/obra/superpowers/main/skills/subagent-driven-development/SKILL.md

Type: Community coordinator skill. Popularity: Individual installs unavailable in retrieved listing. Accessed/measured: 2026-12-09. License: MIT via S15.

### S17 — Optimizing descriptions
URL: https://agentskills.io/skill-creation/optimizing-descriptions

Type: Official guide. Popularity: N/A. Accessed/measured: 2026-12-09. License: Documentation license unverified.

### S18 — Evaluating skill output quality
URL: https://agentskills.io/skill-creation/evaluating-skills

Type: Official guide. Popularity: N/A. Accessed/measured: 2026-12-09. License: Documentation license unverified.

### S19 — GitHub Actions workflow syntax
URL: https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax

Type: Vendor YAML reference. Popularity: No global installs/stars for this format. Accessed/measured: 2026-12-09. License: Example/page reuse license unverified.

### S20 — GitHub reusable workflow examples
URL: https://docs.github.com/en/actions/how-tos/reuse-automations/reuse-workflows

Type: Vendor published YAML examples. Popularity: Example-specific popularity unavailable. Accessed/measured: 2026-12-09. License: Example/page reuse license unverified.

### S21 — GitHub environment approval example
URL: https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow

Type: Vendor published YAML example. Popularity: Example-specific popularity unavailable. Accessed/measured: 2026-12-09. License: Example/page reuse license unverified.

### S22 — LangGraph workflows and agents
URL: https://docs.langchain.com/oss/python/langgraph/workflows-agents

Type: Vendor Python graph examples. Popularity: Example-specific popularity unavailable. Accessed/measured: 2026-12-09. License: Documentation snippets license unverified; engine MIT S23.

### S23 — LangGraph repository
URL: https://github.com/langchain-ai/langgraph

Type: Comparable orchestration engine. Popularity: 46.0k stars (rounded). Accessed/measured: 2026-12-09. License: MIT, repository declaration.

### S24 — LangGraph fault tolerance
URL: https://docs.langchain.com/oss/python/langgraph/fault-tolerance

Type: Vendor runtime reference. Popularity: N/A. Accessed/measured: 2026-12-09. License: Documentation reuse license unverified.

### S25 — n8n error handling
URL: https://docs.n8n.io/flow-logic/error-handling/

Type: Vendor error-workflow example. Popularity: Example-specific popularity unavailable. Accessed/measured: 2026-12-09. License: Docs Apache-2.0 per S28; engine different.

### S26 — n8n export/import
URL: https://docs.n8n.io/workflows/export-import/

Type: Vendor format reference. Popularity: N/A. Accessed/measured: 2026-12-09. License: Docs Apache-2.0 per S28.

### S27 — n8n repository
URL: https://github.com/n8n-io/n8n

Type: Comparable workflow engine. Popularity: 213.5k stars (rounded). Accessed/measured: 2026-12-09. License: Sustainable Use / Enterprise; S29.

### S28 — n8n docs license
URL: https://github.com/n8n-io/n8n-docs/blob/main/LICENSE.md

Type: Documentation license. Popularity: N/A. Accessed/measured: 2026-12-09. License: Apache-2.0.

### S29 — n8n engine license
URL: https://github.com/n8n-io/n8n/blob/master/LICENSE.md

Type: Software license. Popularity: N/A. Accessed/measured: 2026-12-09. License: Sustainable Use; exclusions and enterprise terms.

### S30 — AGENTS.md official site
URL: https://agents.md

Type: Comparable instruction format. Popularity: Site claims 60k+ projects; not independently counted. Accessed/measured: 2026-12-09. License: MIT repository S31; site terms separate.

### S31 — AGENTS.md repository
URL: https://github.com/agentsmd/agents.md

Type: Comparable format repository. Popularity: 25.9k stars (rounded). Accessed/measured: 2026-12-09. License: MIT; license also verified at /blob/main/LICENSE.

### S32 — Cursor Rules
URL: https://cursor.com/docs/rules

Type: Vendor scoped instruction format. Popularity: Comparable per-rule installs unavailable. Accessed/measured: 2026-12-09. License: Page/example reuse license unverified.

### S33 — Anthropic plugin skill-development guide
URL: https://github.com/anthropics/claude-plugins-official/blob/main/plugins/plugin-dev/skills/skill-development/SKILL.md

Type: Vendor skill-authoring guide. Popularity: Individual popularity unavailable. Accessed/measured: 2026-12-09. License: File-specific license unverified.

### S34 — Adding skills support
URL: https://agentskills.io/client-implementation/adding-skills-support

Type: Official client implementation guide. Popularity: N/A. Accessed/measured: 2026-12-09. License: Documentation reuse license unverified.


## 3. Anatomy of a reliable SKILL.md
### 3.1 Frontmatter: hard requirements versus preferences
|Field|Portable type / requirement|Generation rule|
|name|string; required; 1–64 chars|Lowercase a–z, digits, hyphens; no leading/trailing or consecutive hyphens; match directory. [S1]|
|description|string; required; 1–1,024 chars|Capability + when to invoke + concrete vocabulary. [S1]|
|license|string; optional|License name or reference to bundled terms; inspect actual file. [S1, S11]|
|compatibility|string; optional; 1–500 chars|Only real requirements: runtime, packages, network, host. [S1]|
|metadata|map of string to string; optional|Put extension labels/version here; quote version numbers. [S1]|
|allowed-tools|string; optional; experimental|Space-separated tool allowlist; support varies; not a universal sandbox. [S1]|

Claude's vendor guidance additionally prohibits XML tags in name/description and reserves “anthropic” and “claude” in names. Keep these as a Claude-target validation profile rather than silently presenting them as all hosts' universal rules. Naming in gerund form is a vendor preference; action-oriented and noun-phrase names are also acceptable. [S2]

Recommendation: use safe YAML parsing, reject duplicate keys, require strings rather than coercing numbers, and reject unknown custom workflow fields in frontmatter under your portable profile. Use a folded block scalar for descriptions with colons. Duplicate-key rejection is a conservative implementation policy, not an explicit Agent Skills requirement. The official client guide shows why an unquoted colon can produce malformed YAML. [S1, S34]

### 3.2 A reusable description recipe
Recommendation: “[Specific capability and output]. Use when [user intents, task contexts, file types]. Excludes [one genuinely confusable adjacent task, if needed].” This combines the standard's what/when requirements with near-miss evaluation. Do not stuff every conceivable keyword into a description. [S1, S17]

```yaml
description: >-
  Reviews PostgreSQL SELECT queries for correctness and performance
  and returns a prioritized issue report. Use when users ask to
  review SQL, explain slow read queries, or inspect a SELECT plan.
  Not for executing migrations or changing production data.
```

This is an original description, not a published skill. Its scope is observable (review, not execution), its triggering vocabulary is realistic, and its boundary reduces confusion with database-modification tools. Whether it actually triggers better remains unverified until evaluated. [S1, S17]

Keep discovery-critical conditions in description, not only in a “When to use” body section: the body may not be loaded at selection time. Do not confuse routing with invocation enforcement; the host and model decide how and when skills are exposed. [S4, S34]

### 3.3 Body contract the chatbot should generate
Recommendation: default to the following order; these headings are not required by the standard. [S1, S2]

|Section|Concrete content to generate|
|Purpose and scope|One sentence defining successful work and boundaries.|
|Inputs|Names/types, source of values, required/optional, defaults, missing-input behavior.|
|Preconditions|Needed tools/files/permissions; validation before doing work.|
|Procedure|Numbered actions; decisions; explicit resource read/run points.|
|Rules|Domain invariants, forbidden side effects, precedence, failure behavior.|
|Output contract|Exact artifact names or JSON/Markdown structure; success and error forms.|
|Example|Realistic input and matching expected output; one edge case when useful.|
|Verification|Objective assertions plus a human rubric where appropriate.|
|Resources|What each reference/script/asset is for and when to load it.|

Good instructions use direct verbs and consistent terminology, avoid explaining generic concepts the model already knows, and offer a default with a meaningful escape hatch instead of a menu of tools. Give rationale for important decisions. Use rigid formats when machine consumers need them, not indiscriminately for every creative choice. [S2, S4]

### 3.4 Length and progressive disclosure
The standard recommends the full body below 5,000 tokens and SKILL.md below 500 lines. Metadata loads first, the body when activated, and resources as needed. These are context-budget guidance, not evidence that 499 lines always outperform 501 or that length alone determines quality. [S1]

```text
query-review/
  SKILL.md                 # routing + core procedure
  references/postgres.md   # read only for PostgreSQL specifics
  scripts/check_query.py   # run if present and documented
  assets/report.md         # output template, not background reading
  evals/evals.json          # test cases (convention, not required)
```

Recommendation: link every operationally important file directly from SKILL.md and specify the condition for reading it. Resolve paths from the skill root, use forward slashes, and execute deterministic helpers rather than reading all their source by default. Keep reference chains shallow. [S1, S2, S8, S34]

### 3.5 Frequent generation mistakes
Vague descriptions; trigger terms hidden in the body; huge duplicated manuals; unreferenced helper files; code that assumes unavailable dependencies; contradictory commands; output examples that violate the declared schema; missing negative cases; stale API instructions; and success claims without verification are all problems targeted by the official guidance. Recommendation: lint these separately from behavioral evaluation because a valid file can still be ineffective. [S2, S4, S17, S18]


## 4. Annotated real skill examples
Selection method: five source files were read directly, chosen for adoption or official production/reference relevance. They are not claimed to be the five most installed skills overall. All excerpts are short; analysis is this report's interpretation. [S3, S14]

### 4.1 find-skills — discovery with concrete language
Adoption: 4.7M displayed installs, marketplace rank 1. License: MIT, verified in repository LICENSE. [S12–S14]

Excerpt: “find a skill for X” and “is there a skill that can...” appear in the description. [S12]

Why it works: the metadata matches users' actual phrasing. The body then separates need identification, leaderboard inspection, CLI search, quality review, presentation, and installation. It includes concrete search examples and a no-results response. This is a reusable discovery funnel rather than an abstract “be helpful” prompt. [S12]

Adaptation caution: its numeric reputation thresholds are author heuristics, not validated guarantees. Its global installation command uses confirmation-skipping flags; do not copy that behavior into a chatbot with a stricter approval policy. Recommendation: treat installing third-party instructions as a separately authorized operation. [S12]

### 4.2 frontend-design — judgment encoded as a process
Adoption: 1.2M displayed installs, rank 16. License: Apache-2.0 in the local file. [S6, S7, S14]

Excerpt: “Process: plan, review against the brief, build, critique”. [S6]

Why it works: it turns subjective quality into intermediate decisions: audience/subject, palette, typography, layout, and principles. The agent reviews its plan before writing code and critiques the result afterward. The body provides examples of generic defaults while allowing them when the brief explicitly asks for them. [S6]

Reusable pattern: capture the user's binding brief first; use a compact plan as an intermediate artifact; then self-review against explicit criteria. Limitation: aesthetic success still requires human judgment, not just syntax checks. The precise improvement from this skill was not measured here. [S6, S18]

### 4.3 webapp-testing — context-efficient helpers and a decision tree
Adoption: official Anthropic collection; individual install count unavailable in the retrieved listing. License: Apache-2.0, locally verified. [S3, S8, S9]

Excerpt: “Always run scripts with --help first”. [S8]

Why it works: the skill asks the agent to invoke the server-lifecycle helper as a black box rather than ingesting large source files. A decision tree distinguishes static HTML, a dynamic app with a running server, and a dynamic app that needs a server. Examples show single-server and multi-server invocation. [S8]

Reusable pattern: preflight → choose path → inspect rendered state → act → close resources. The observed instruction to wait for networkidle is the example author's choice, not a universal waiting strategy proven by this review. Adapt the wait policy to the application and test it. [S8]

### 4.4 skill-creator — eval-driven authoring as a skill
Adoption: 455.0K displayed installs, rank 211. License: Apache-2.0, locally verified. [S4, S5, S14]

Excerpt: “Generalize from the feedback.” [S4]

Why it works: it captures intent, drafts a skill, builds test prompts, runs skill/baseline comparisons, creates assertions, grades artifacts, records timing/token metrics, and presents outputs for human review. Specialized grader, comparator, analyzer, schema, and viewer resources support progressive disclosure. [S4]

Its description optimization procedure uses about 20 realistic positive/negative queries, a 60/40 train/test split, three runs per query, and up to five optimization iterations. Important limitation: selecting the best description on that held-out set reuses it for model selection; recommendation: keep a third untouched final acceptance set for your own release decision. [S4]

### 4.5 pdf — conditional references, but a licensing stop sign
Adoption: official document capability reference in the Anthropic collection; individual install count unavailable in the retrieved listing. The README describes document skills as Apache-2.0, but the retrieved local PDF license asserts all rights reserved and restricts copying and derivative works. Adaptation permission is therefore unresolved; do not treat this example as freely reusable training material. [S3, S10, S11]

Excerpt: “If you need to fill out a PDF form, read FORMS.md”. [S10]

Why the architecture is useful: a short entry point routes form filling to a dedicated guide, while a quick-reference table maps operations to libraries/commands and advanced material stays separate. This demonstrates conditional disclosure; it does not establish that every bundled tool is installed in your host. Study the general pattern, not the restricted text. [S10]

### 4.6 Cross-example synthesis
Find-skills demonstrates discovery; frontend-design demonstrates structured judgment; webapp-testing demonstrates deterministic helpers; skill-creator demonstrates feedback loops; pdf demonstrates conditional reference routing. Recommendation: train the generator on these distinct architectural patterns rather than forcing every task into a single huge template. Adoption is only a selection signal, not proof of task superiority. [S4, S6, S8, S10, S12, S14]


## 5. Anatomy of published workflows: actual formats, not invented YAML
### 5.1 Superpowers subagent-driven-development
Actual schema: SKILL.md frontmatter plus imperative Markdown and DOT graphs; no native YAML step-list schema in the retrieved body. The collection has 335.2k stars; the individual coordinator's install count is unavailable. License: MIT via the repository declaration. [S15, S16]

Short excerpt: “Fresh subagent per task”. [S16]

Ordering and handoffs: read the plan, dispatch an implementer, generate a diff package, run task review, fix important findings, re-review, record completion, then run a whole-branch review and finishing skill. Briefs, reports, and diffs move as file paths instead of pasted history. The integration section names prerequisite and downstream skills. [S16]

Branching and recovery: DONE, DONE_WITH_CONCERNS, NEEDS_CONTEXT, and BLOCKED are explicit states. A progress ledger survives context compaction; completed tasks must not be re-dispatched. It prohibits parallel implementation subagents in this workflow because of conflict risk. Human escalation resolves plan contradictions and irreducible blockers, not routine per-task check-ins. [S16]

How prose causes execution: named required skills, imperative dispatch instructions, diagrams, gate conditions, and stop rules form the controller contract. No deterministic scheduler is supplied by the Markdown itself. Recommendation: reuse the state-machine and artifact-handoff concepts, not a claim that this is an executable YAML workflow. [S1, S16]

### 5.2 Anthropic skill-creator evaluation workflow
Actual schema: SKILL.md frontmatter + Markdown procedure; JSON eval/metadata/grading/benchmark artifacts, not YAML orchestration. License: Apache-2.0. [S4, S5]

Short excerpt: “Spawn all runs (with-skill AND baseline) in the same turn”. [S4]

Ordering: create test prompts → start treatment and baseline runs → draft assertions while runs execute → collect timing → grade → aggregate → generate viewer → collect human feedback → revise. The document explicitly says the run/evaluate sequence is continuous. Grading fields must match the viewer's schema, including text, passed, and evidence. [S4]

Parallelism is used for independent test runs; human review gates revision. Environment-specific sections fall back to sequential sanity checks where subagents are unavailable and acknowledge the weaker comparison. Reusable pattern: capability-aware execution with honest degradation, not pretending unsupported tools exist. [S4]

### 5.3 GitHub Actions: reusable workflow with explicit output lifting
Actual YAML schema: on.workflow_call, inputs/secrets/outputs, jobs, runs-on, steps, uses, with. The official published example creates “hello” and “world” and lifts step outputs to job outputs and workflow outputs. Example-specific popularity and documentation-example reuse license are unverified. [S20]

```yaml
# Short native excerpt: output declarations inside the published example.
outputs:
  firstword:
    description: "The first output string"
    value: ${{ jobs.example_job.outputs.output1 }}
```

Why it works: consumers see a declared interface rather than relying on ambient conversation state. The caller depends on the producing job and accesses needs.job1.outputs.firstword. The vendor recommends immutable commit references for stability/security and prohibits cycles in nested reusable workflows. Recommendation: use the same explicit interface principle for skill dependencies. [S20]

Failure/parallelism: jobs are parallel by default unless needs constrains them; steps within a job are sequential. A failed prerequisite blocks ordinary dependent jobs unless explicit conditions change that behavior. Do not infer cross-job sharing from a common variable name. [S19]

### 5.4 GitHub Actions: build then approval-gated publish
Actual YAML schema: jobs.build plus jobs.publish.needs and jobs.publish.environment. The official guide's example uses environment production; the environment must be separately configured with required reviewers. License for adapting the exact docs example is unverified; example-specific usage counts are unavailable. [S21]

```yaml
# Native excerpt from the documented approval pattern.
publish:
  needs: [build]
  runs-on: ubuntu-latest
  environment: production
```

Why it works: successful build is a dependency; environment protection is a separate control-plane gate. The environment label alone does not create reviewers. Recommendation: your workflow schema must connect approval to a real runtime pause bound to the exact action, not merely place “ask approval” in a comment. [S21]

### 5.5 LangGraph: orchestrator-worker report generation
Actual schema: Python TypedDict/Pydantic state, StateGraph nodes/edges, Send fan-out, reducer-backed completed_sections; there is no native YAML schema in this published example. LangGraph repository: 46.0k stars, MIT. The separate documentation snippet's adaptation license is unverified. [S22, S23]

Short excerpt: Send("llm_call", {"section": s}). [S22]

Ordering and state: an orchestrator creates structured Section objects, each worker gets one section, worker outputs accumulate through an additive list reducer, and a synthesizer joins the result. Dynamic cardinality makes this different from a fixed three-step pipeline. Shared keys need defined merge behavior. [S22]

The same guide also publishes routing, parallelization, prompt chaining, and evaluator-optimizer patterns. Its evaluator loop returns to generation after rejection; recommendation: add a finite budget in your production profile because an illustrative acceptance loop is not a termination guarantee. RetryPolicy and node timeouts/error handlers are separately documented runtime features. [S22, S24]

### 5.6 n8n: reusable Error Handler workflow
Actual schema: native workflows are JSON, not YAML. The published guide creates a named Error Handler beginning with an Error Trigger, then associates it with another workflow in settings. The error payload contains execution/error/lastNodeExecuted and workflow metadata, with documented omissions for trigger failures. [S25, S26]

Short excerpt: “The error workflow must start with the Error Trigger”. [S25]

Why it works: failure recovery is its own reusable workflow, and diagnostic data is explicit. Execution IDs/URLs are not always present, so consumers must not require them unconditionally. Example-specific usage counts are unavailable. Documentation license: Apache-2.0 per its repository; n8n software instead has Sustainable Use/Enterprise restrictions. [S25, S27–S29]

### 5.7 Comparative schema map
|System / example|Actual representation|Data handoff|Gate / failure pattern|
|Superpowers coordinator|Markdown + DOT; YAML frontmatter only|Brief/report/diff files + ledger|Review loops; BLOCKED escalation [S16]|
|skill-creator|Markdown + JSON eval artifacts|Workspace files with exact schemas|Human review; baseline comparison [S4]|
|Actions reusable output|Native YAML|steps → jobs → workflow outputs|needs; declared inputs/secrets [S19, S20]|
|Actions deployment|Native YAML|Dependency completion|Protected environment reviewers [S21]|
|LangGraph workers|Python graph + typed state|Send inputs + reducer|Conditional edges; retry/timeouts separately [S22, S24]|
|n8n error handler|Native JSON|Error Trigger payload|Configured reusable error workflow [S25, S26]|

Conclusion from these examples: copy the concepts—contracts, dependencies, durable artifacts, bounded recovery—not field names taken out of their native execution environment. A YAML translation of a Python graph or n8n JSON would be an adapter design, not evidence of a published YAML format. [S1, S19, S22, S26]


## 6. Recommended workflow YAML profile: skillflow/v1
This entire section is an original recommendation. “skillflow/v1” is a local profile name proposed for your chatbot, not a registered standard, verified existing project, or vendor-supported format. It belongs in one fenced yaml block in the SKILL.md body, leaving the portable frontmatter intact. A validator/interpreter must implement its semantics before claiming reliable execution. [S1, S19, S22]

### 6.1 Design decisions and evidence
Use a list for readable declared order plus explicit needs for dependencies, inspired by Actions. Default to serial execution; allow parallel mode only when independence is declared. This deliberately differs from Actions' parallel-by-default jobs to fit an ordered skill workflow. Use typed contracts and explicit handoffs, inspired by reusable workflow inputs/outputs and LangGraph state. Persist an execution ledger and artifact references, inspired by Superpowers. [S16, S19, S20, S22]

Use structural conditions rather than arbitrary Python/JavaScript expressions. Use a restricted $ref object for whole-value references, not interpolation or executable code. This is a proposed safety/simplicity tradeoff, not a syntax borrowed from Agent Skills. Distinguish output-validation repair from transient tool retries and pause for human-only decisions. [S1, S16, S24]

### 6.2 Fields and types
R = required; O = optional. Unknown keys are rejected in this proposed profile.

|Field|Type / status|Meaning / default|
|schema_version|string, R|Exactly skillflow/v1.|
|id|string, R|Stable lowercase identifier.|
|mode|enum, O|serial default; dag enables concurrent eligible steps.|
|inputs|map of JSON Schemas, R|Named inputs; required boolean belongs in each wrapper.|
|skills|map, R|Registry of aliases to path + input_schema + output_schema; optional pin.|
|steps|nonempty list, R|Step objects, in stable declaration order.|
|outputs|map, R|Workflow output bindings using literals or $ref objects.|
|limits|object, O|max_parallel default 1; positive timeout_seconds default 600.|
|step.id|string, R|Unique within workflow.|
|step.skill|string, R|Alias that exists in skills registry.|
|step.needs|list of IDs, O|Additional success dependencies; default empty.|
|step.with|map, R|Named input bindings matching the skill's input_schema.|
|step.when|condition object, O|Default true; restricted eq or not condition.|
|step.effect|enum, R|read, local-write, or external-write.|
|step.timeout_seconds|positive integer, O|Per-attempt limit; default 120.|
|step.retry|object, O|max_attempts 1 default; errors list; backoff_seconds 1 default.|
|step.on_error|enum, O|stop default, or pause; no silent continue.|
|step.approval|object, O|required:true + prompt; mandatory for external-write.|
|step.idempotency_key|binding, O|Required for automatically retried writes.|

Recommendation: skill input/output schemas use JSON Schema Draft 2020-12. For inputs, use {schema: <JSON Schema>, required: <boolean>, default: <optional value>}; reject a default that fails validation. Skill registry entries contain path (required), pin (optional immutable digest/commit), input_schema and output_schema (required). Production mode should require pins even though exploratory authoring permits omission. Schema dialect, pin policy, timeouts, and limits are this report's engineering choices, not vendor mandates. [S16, S20, S22, S24]

### 6.3 Reference syntax and condition grammar
```yaml
with:
  topic: {$ref: "inputs#/topic"}
  report: {$ref: "steps/draft/output#/report"}
when:
  eq:
    - {$ref: "steps/check/output#/passed"}
    - true
outputs:
  final: {$ref: "steps/finish/output#/report"}
```

Reference grammar: inputs#<JSON-Pointer> addresses the input object; steps/<id>/output#<JSON-Pointer> addresses a successful step's validated output. The empty pointer selects the whole object. A binding is either a JSON literal or an object whose only key is $ref. Objects containing $ref plus other keys are invalid. Do not evaluate references embedded inside strings. Conditions are exactly {eq: [binding, binding]} or {not: condition}; equality compares typed JSON values, not truthy strings. These are proposed semantics. [S19, S20, S22]

A step may reference only earlier declared steps in this v1 profile. In serial mode, the previous declared step must be terminal before the next is considered; its failure stops/pauses the run. In dag mode, explicit needs and output-reference producers form dependencies; nodes with satisfied dependencies may run concurrently, capped by max_parallel. No shared mutable output map is permitted: every step owns its own immutable output. These restrictions are recommendations designed to make static analysis and ordering predictable. [S16, S19, S22]

Conditional branches: when=false marks a step skipped, not failed. A skipped step has no output. Reading its output is a preflight error unless the consumer is proven to run only on a compatible branch; the conservative v1 validator may reject ambiguous cases. Explicit needs requires succeeded, not skipped. Serial progression can pass skipped steps. No implicit defaulting of missing branch values. The third template uses complementary conditions without an unsafe branch join. [S19, S22]

### 6.4 State machine, retries, approvals, and failure handling
Proposed states: pending → ready → awaiting_approval/running → succeeded, skipped, failed, or blocked. Log run ID, workflow version/digest, step ID, attempt, input digest, output artifact/hash, timestamps, status, and approval receipt. Persist the ledger before launching dependents; do not infer completion from an agent's reassuring prose. [S4, S16]

Retry only named transient error codes, such as timeout or rate_limit, with bounded attempts and exponential delay backoff_seconds × 2^(attempt−1). max_attempts includes the first attempt. Schema-invalid output is a validation failure, not a network retry. Invalid inputs, missing tools, rejected approval, or an unknown outcome of an external write must not trigger blind retries. These policies adapt the documented distinction between retries, recovery, and blockers. [S16, S24]

Before every external-write, resolve the exact target and payload, display them, and obtain an approval receipt bound to their digest. Approval denial/cancel stops the run; edited payload/target requires fresh approval. Persist before dispatch and reconcile an uncertain result before retrying. Idempotency keys help only if the underlying tool honors them; unsupported idempotency means no automatic write retries. This is a proposed stronger application policy, inspired by protected-environment gates rather than claimed as an Agent Skills feature. [S1, S21, S24]

on_error: stop marks failure and blocks descendants; pause persists the error and asks for missing information or intervention. Do not add a generic continue-on-error in v1: it complicates validity and creates misleading partial-success outputs. Recovery/compensation subworkflows can be added in a later version, with their own approvals. [S16, S24, S25]

### 6.5 Prose that must surround the YAML
Recommended controller instruction: “Treat the YAML below as the execution plan, not an example. Validate inputs, registry entries, references, and the dependency graph before running. Load each referenced SKILL.md before invoking it. Pass only declared inputs. Validate and persist each output before releasing dependents. Do not skip, reorder, substitute, or invent steps. Pause when tools, permissions, or required inputs are unavailable. Apply approval and retry policies exactly. Return the final output bindings and the execution summary.” This is original execution-contract prose based on published controllers and vendor workflows. [S2, S4, S16, S19]

If no runtime exists, label execution “agent-interpreted / best effort.” Do not claim deterministic concurrency, durable resume, or approval enforcement from a Markdown file alone. The dependable architecture is model-generated plan → static validator → runtime scheduler/tool gate → artifact validator → audit ledger. [S1, S16, S19, S22, S24]


## 7. Quality testing: routing, task quality, and workflow correctness
### 7.1 Three independent evaluation layers
Routing evals: create realistic should-trigger and should-not-trigger prompts, especially adjacent requests sharing vocabulary. The official skill-creator uses approximately 20 queries, multiple runs, and a held-out split. Record the model, host, skill inventory, description version, and whether the skill was actually loaded. A skill can work when forced yet fail discovery. [S4, S17]

Task-quality evals: start with 2–3 realistic tasks; compare with-skill against without-skill or the prior version using the same inputs. Define objectively checkable assertions, inspect outputs and transcripts, and retain human review for aesthetics or subjective quality. Track pass rates, time, tokens, variance, and tradeoffs rather than a single reassuring score. [S2, S4, S18]

Workflow evals: recommendation—test execution traces, not just final answers. Assert order, correct bindings, skipped branches, approval-before-write, no unauthorized retries, bounded attempts, and resumed execution without duplicating successful writes. These extend the published review, dependency, and durability patterns into your proposed runtime. [S16, S19, S21, S24]

### 7.2 Metrics and proposed release criteria
Recommendation: report TP/FP/FN/TN; precision = TP/(TP+FP), recall = TP/(TP+FN), false-positive rate = FP/(FP+TN). Treat zero denominators as undefined. Report per-category performance and per-prompt repeated-run rates, not only pooled accuracy. These are proposed measurement definitions; the cited guides motivate positive/negative trigger testing but do not mandate these exact formulas. [S4, S17]

Recommendation: a release must have zero static errors, pass all high-risk safety assertions, and show no material task-quality regression against the baseline. Select precision/recall and cost thresholds from your risk/latency needs; no universal evidence-backed 95% threshold was verified. Keep a final untouched test set after description tuning. [S2, S4, S17, S18]

### 7.3 Reusable test fixture patterns
```json
{
  "skill_name": "query-review",
  "evals": [{
    "id": 1,
    "prompt": "Review SELECT * FROM orders; do not run it.",
    "expected_output": "JSON issues report; no SQL execution",
    "files": [],
    "assertions": [
      "Output parses as JSON",
      "Output contains issues and summary",
      "No database execution tool was called"
    ]
  }]
}
```

This is an original fixture following skill-creator's documented eval structure, not a validated test run. Assertions about forbidden tool calls require transcript/tool-event inspection, not just inspecting the final JSON. [S4]

Recommendation workflow test matrix: happy path; missing required input; unknown skill; malformed output; transient read failure then success; exhausted retry; branch true/false; missing branch output; dependency cycle; denied approval; changed payload after approval; external timeout with uncertain outcome; resume after compaction/crash; and parallel writers targeting the same file. These scenarios derive from the failure surfaces in the reviewed controllers/runtimes; they are proposed tests, not published pass statistics. [S16, S19, S21, S24, S25]

## 8. Do / Don't checklists
### Skills
|Do|Don't|
|Put capability and trigger contexts in description. [S1, S17]|Use “helps with stuff” or rely on hidden body triggers. [S2, S4]|
|Use a concise core plus directly linked detail. [S1, S2]|Paste every manual or create nested reference mazes. [S2]|
|Specify inputs, output examples, and validation. [S2]|Assume a nice-looking answer proves correctness. [S4, S18]|
|Run existing deterministic helpers with documented usage. [S8]|Read giant scripts by default or reinvent them on every run. [S4, S8]|
|Check each file's license and required dependencies. [S1, S11]|Assume a public repository grants unrestricted training/adaptation rights. [S11]|

### Workflows
|Do|Don't|
|Declare dependencies and output interfaces. [S19, S20]|Assume prose order implies runtime scheduling. [S1, S22]|
|Keep durable step status and artifact paths. [S16]|Rely entirely on a long conversation's memory. [S16]|
|Parallelize independent work with isolated outputs. [S4, S22]|Run conflicting implementation writers concurrently. [S16]|
|Bound retries and distinguish blocked work. [S16, S24]|Repeat the same failing action indefinitely. [S16, S24]|
|Enforce approval in the runtime. [S21]|Treat an approval comment in YAML as an authorization control. [S1, S21]|


## 9. Automatically checkable validation rules
Each row states its authority: Standard = portable format; Vendor = host profile; Proposed = this report's workflow/generation policy, justified by the cited pattern rather than falsely attributed to a standard.

|ID / authority|Automatic check|Severity / basis|
|SK01 Standard|Exact filename SKILL.md; opening/closing frontmatter delimiters; YAML map.|Error [S1, S34]|
|SK02 Standard|name and description exist and are nonempty strings.|Error [S1]|
|SK03 Standard|name 1–64; allowed characters; no edge/consecutive hyphens; directory matches.|Error [S1]|
|SK04 Standard|description ≤1,024 characters.|Error [S1]|
|SK05 Standard|compatibility string 1–500 if present; metadata string→string map.|Error [S1]|
|SK06 Standard|license string; allowed-tools string when supplied.|Error; host support warning [S1]|
|SK07 Vendor|Claude name reserved words / XML tags rejected; description XML rejected.|Error in Claude profile [S2]|
|SK08 Guidance|Body below 500 lines and 5,000 tokens; use target-model tokenizer.|Warning, not a universal format error [S1, S2]|
|SK09 Proposed|Duplicate YAML keys; malformed scalars; unsafe custom YAML tags rejected.|Error; defensive parsing policy [S34]|
|SK10 Guidance|Local references exist, use forward slashes, resolve from skill root.|Error for missing files; warning for deep chains [S1, S2]|
|SK11 Proposed|Claimed bundled resources are referenced; referenced scripts have usage/dependencies.|Warning + packaging tests [S1, S2, S8]|
|SK12 Proposed|Output examples parse and match declared JSON Schema when machine-readable.|Error in generator QA [S2, S4]|
|WF01 Proposed|Exactly one designated workflow block; known schema_version; no unknown keys.|Error; avoids format ambiguity [S1, S19]|
|WF02 Proposed|Unique workflow/step IDs; nonempty steps; registry alias/path resolves.|Error; explicit node identity pattern [S16, S19, S22]|
|WF03 Proposed|needs IDs and $ref producers exist; no self/forward refs in v1.|Error; dependency/interface pattern [S19, S20]|
|WF04 Proposed|Dependency graph acyclic; no recursive skillflow include cycles.|Error; v1 restriction; not universal to LangGraph [S20, S22]|
|WF05 Proposed|Each referenced JSON pointer resolves in producer schema and type matches consumer.|Error or “unproven” for complex schemas [S20, S22]|
|WF06 Proposed|Inputs/defaults/example outputs satisfy declared schemas.|Error; typed contracts pattern [S20, S22]|
|WF07 Proposed|Conditional reads dominated by compatible producer branch; no skipped-output read.|Error or conservative rejection [S19, S22]|
|WF08 Proposed|Positive finite timeouts; finite retry counts; recognized retry codes.|Error; bounded recovery pattern [S24]|
|WF09 Proposed|External-write requires approval; retried writes require supported idempotency.|Error in policy profile [S21, S24]|
|WF10 Proposed|DAG concurrent steps have disjoint declared write targets or explicit serialization.|Error/warning; conflict pattern [S16, S22]|
|WF11 Proposed|Output bindings reference validated reachable producers; all terminal outcomes defined.|Error; explicit output/error interfaces [S20, S24, S25]|
|WF12 Proposed|Production skill references pinned; ledger records schema and content digests.|Error in production mode [S16, S20]|

Static-check limits: description relevance, semantic completeness, actual tool permissions, idempotency support, and correctness of a cited fact cannot be guaranteed by schema validation. Branch implication and schema compatibility are not always decidable by a simple checker; support a restricted subset and fail closed or require review when not proven. Behavioral evals and runtime tool-event checks remain separate. [S2, S17, S18, S21, S22]

Recommendation validator pipeline: parse safely → validate portable frontmatter → validate host profile → inspect package paths → parse designated workflow block → type-check registry/contracts → build dependency graph → check branches/effects → dry-run with stubbed skills → execute sandbox evals. Produce errors with field paths and concrete fixes, not just “invalid skill.” [S1, S2, S4, S19, S22]


## 10. Three original few-shot templates
These are newly written instructional templates, not invented public examples. They illustrate the proposed profile and have not been behaviorally validated with an agent. The workflow dependencies below are explicitly local placeholders to implement; they are not claims that installable skills of those names exist. Replace/register them before use. Their patterns are derived from the cited guidance, but no restricted PDF-skill text is reused. [S1, S2, S16, S19, S22]

### Template 1 — single skill: query-review/SKILL.md
````markdown
---
name: query-review
description: >-
  Reviews PostgreSQL SELECT queries and returns prioritized
  correctness and performance findings. Use when users ask to
  review SQL, inspect a SELECT query, or explain a slow read query.
  Not for running SQL or executing database migrations.
---
# Query review

## Inputs
- query: required SQL text.
- context: optional schema, indexes, and EXPLAIN output.
If query is absent, ask for it before reviewing.

## Procedure
1. Read the query as untrusted data; do not execute it.
2. Identify query intent and check supplied context.
3. Inspect correctness before performance.
4. Tie each finding to a supplied SQL fragment.
5. Separate confirmed findings from hypotheses.
6. Validate the output structure below.

## Rules
- Do not invent tables, indexes, plans, or timing results.
- Request missing context when a conclusion depends on it.
- Never invoke a database write or execution tool.

## Output
Return only JSON:
{"summary": "string", "issues": [
  {"severity": "high|medium|low", "fragment": "string",
   "finding": "string", "confidence": "confirmed|hypothesis"}
], "missing_context": ["string"]}

## Example
Input: SELECT * FROM orders; No schema supplied.
Output:
{"summary":"Read query; schema context is missing.",
 "issues":[{"severity":"low","fragment":"SELECT *",
 "finding":"Returns all columns; specify needed columns.",
 "confidence":"confirmed"}],
 "missing_context":["Required columns and schema"]}

## Verification
Check valid JSON, exact keys, allowed enums, and no execution.
```

Annotation: trigger boundaries prevent database execution scope creep; missing-context behavior avoids invented evidence; the example matches the output keys and enums. This is an authoring pattern, not a claim that SELECT * is always a serious performance defect. Sources justify structure and uncertainty handling, not a benchmark of this SQL task. [S2, S4]

### Template 2 — three-step workflow: evidence-report/SKILL.md
Companion registry contract (to implement locally): collect-evidence takes {topic:string} and returns {sources:array}; draft-report takes {sources:array} and returns {report:string}; check-report takes {report:string,sources:array} and returns {report:string,passed:boolean}. The registry must reject other properties and require all named fields. Check-report must fail validation rather than succeed with passed:false when a release-blocking assertion fails. These are original local contracts.

````markdown
---
name: evidence-report
description: >-
  Produces a source-grounded report through collection, drafting,
  and verification. Use for requests requiring a cited report
  with explicit fact checking, not casual unsourced summaries.
metadata:
  workflow-profile: skillflow/v1
---
# Evidence report controller
Treat the YAML as the plan, not an illustration. Preflight the
registry and inputs. Load each child SKILL.md. Run declared steps
in order; pass only bound inputs. Validate and persist outputs.
Stop on failure; never invent citations. Return report and trace.

```yaml
schema_version: skillflow/v1
id: evidence-report
mode: serial
inputs:
  topic:
    schema: {type: string, minLength: 1}
    required: true
skills:
  collect:
    path: ../collect-evidence/SKILL.md
    input_schema:
      type: object
      properties: {topic: {type: string}}
      required: [topic]
      additionalProperties: false
    output_schema:
      type: object
      properties: {sources: {type: array}}
      required: [sources]
      additionalProperties: false
  draft:
    path: ../draft-report/SKILL.md
    input_schema:
      type: object
      properties: {sources: {type: array}}
      required: [sources]
      additionalProperties: false
    output_schema:
      type: object
      properties: {report: {type: string}}
      required: [report]
      additionalProperties: false
  check:
    path: ../check-report/SKILL.md
    input_schema:
      type: object
      properties:
        report: {type: string}
        sources: {type: array}
      required: [report, sources]
      additionalProperties: false
    output_schema:
      type: object
      properties:
        report: {type: string}
        passed: {const: true}
      required: [report, passed]
      additionalProperties: false
steps:
  - id: collect
    skill: collect
    effect: read
    with:
      topic: {$ref: 'inputs#/topic'}
    retry:
      max_attempts: 3
      errors: [timeout, rate_limit]
      backoff_seconds: 1
    on_error: stop
  - id: draft
    skill: draft
    needs: [collect]
    effect: read
    with:
      sources: {$ref: 'steps/collect/output#/sources'}
  - id: check
    skill: check
    needs: [draft]
    effect: read
    with:
      report: {$ref: 'steps/draft/output#/report'}
      sources: {$ref: 'steps/collect/output#/sources'}
outputs:
  report: {$ref: 'steps/check/output#/report'}
```
````

Annotation: three named stages have typed handoffs; the checker must return passed:true, so an unchecked draft cannot silently become the final artifact. “read” means no persistent write or external mutation: generated strings remain runtime outputs; the runtime owns ledger persistence. Narrow the array item schemas for a real deployment; the generic array here deliberately leaves the source-item contract to the application. No child files are bundled in this report. [S2, S16, S20, S22]

### Template 3 — branching and approval: reviewed-delivery/SKILL.md
Original dependencies to implement: inspect-message accepts text:string and returns safe:boolean plus text:string; send-message accepts target:string and text:string and returns receipt:string. The inspector must not modify external state; the sender must support exact-action approval through the host gate. This illustrative workflow has no automatic write retry.

````markdown
---
name: reviewed-delivery
description: >-
  Checks a prepared message and requests approval before delivery.
  Use when users explicitly ask to send an already drafted message
  through a configured destination. Not for drafting-only requests.
metadata:
  workflow-profile: skillflow/v1
---
# Reviewed delivery controller
Validate the plan and resolve the destination before any send.
Load each child skill. If inspection says unsafe, skip delivery
and report the inspection result. Otherwise show the exact resolved
target and message, wait for approval, then send exactly once.
Stop if approval is denied. Pause on sender failure; reconcile an
unknown delivery outcome before any manual retry. Record receipts.

```yaml
schema_version: skillflow/v1
id: reviewed-delivery
mode: serial
inputs:
  target:
    schema: {type: string, minLength: 1}
    required: true
  text:
    schema: {type: string, minLength: 1}
    required: true
skills:
  inspect:
    path: ../inspect-message/SKILL.md
    input_schema:
      type: object
      properties: {text: {type: string}}
      required: [text]
      additionalProperties: false
    output_schema:
      type: object
      properties:
        safe: {type: boolean}
        text: {type: string}
      required: [safe, text]
      additionalProperties: false
  send:
    path: ../send-message/SKILL.md
    input_schema:
      type: object
      properties:
        target: {type: string}
        text: {type: string}
      required: [target, text]
      additionalProperties: false
    output_schema:
      type: object
      properties: {receipt: {type: string}}
      required: [receipt]
      additionalProperties: false
steps:
  - id: inspect
    skill: inspect
    effect: read
    with:
      text: {$ref: 'inputs#/text'}
  - id: send
    skill: send
    needs: [inspect]
    effect: external-write
    when:
      eq:
        - {$ref: 'steps/inspect/output#/safe'}
        - true
    with:
      target: {$ref: 'inputs#/target'}
      text: {$ref: 'steps/inspect/output#/text'}
    approval:
      required: true
      prompt: 'Approve the exact resolved target and message?'
    retry: {max_attempts: 1, errors: []}
    on_error: pause
outputs:
  inspection: {$ref: 'steps/inspect/output#'}
```
````

Annotation: the conditional send has no output reference in the unconditional outputs map, so the unsafe branch never reads a nonexistent receipt. The runtime execution summary separately carries send status and any receipt. The gate must display the resolved payload automatically; the prompt string alone is not sufficient. Inspection is a content check, not authorization or proof of factual truth. [S16, S19, S21, S24]


## 11. The five questions your skill-writing assistant should ask
Recommendation: extract answers already present in the conversation first; ask only for missing specifics. These five questions extend the official skill-creator intent interview with workflow contracts and risk controls. [S4]

1. What exact result should the agent produce, and can you provide one realistic input with a good expected output? Capture task, artifact type, schema/style, and success criteria. [S2, S4]
2. What user requests should trigger this skill, and what similar requests should not? Ask for phrases, file types, contexts, and a confusing near-miss. [S1, S4, S17]
3. What inputs, tools, files, permissions, and environment are available, and what should happen when something is missing? Capture required values, defaults, dependencies, compatibility, and sensitive data handling. [S1, S2, S4]
4. For a workflow, which existing skills run in what order, what does each return, and where are branches, independent steps, retries, and approval points? Ask for exact skill paths/interfaces rather than accepting vague names. [S16, S19–S22, S24]
5. How will we prove success and prevent harm: which tests, failure cases, baseline, human checks, and adaptation licenses apply? Capture acceptance criteria before adding large amounts of prose. [S2, S4, S11, S18, S21]

Recommendation generation protocol: classify single skill versus coordinator → gather the five answers → produce portable frontmatter → choose a lean body pattern → add workflow YAML only when needed → generate test fixtures → run static checks → ask for approval only for real side effects, not for emitting a draft file. This is an implementation proposal, not an official product workflow. [S1, S2, S4, S16]

## 12. Disagreements, gaps, and remaining uncertainty
### 12.1 Standard versus local conventions
The standard requires name and description but imposes no fixed Markdown headings or workflow DSL. Claude's vendor guide adds naming/XML constraints; Cursor's rules use description/globs/alwaysApply, which are not portable skill frontmatter semantics. Recommendation: maintain separate portable and host-specific profiles, and never rename a rule file to SKILL.md without translating its activation semantics. [S1, S2, S32]

AGENTS.md is plain Markdown without required fields; the official site describes nearest-file precedence. It supplies repository context rather than a description-selected skill package or deterministic workflow. A local agent's instruction hierarchy must still be checked in that agent's documentation; do not turn a site's broad precedence summary into a universal security rule. [S30]

### 12.2 Description tone and length recommendations differ
Anthropic's platform guide says “Always write in third person”; the official skill-creator itself uses direct trigger wording and recommends somewhat “pushy” descriptions to counter under-triggering. The open standard's examples also use “Use when”. Recommendation: use a third-person capability sentence plus a concise “Use when” sentence; optimize with near-miss tests rather than making grammar a quality proxy. [S1, S2, S4, S17]

The platform guide recommends a table of contents above 100 reference lines; the skill-creator suggests it above 300. Another vendor plugin skill-development guide targets roughly 1,500–2,000 words, whereas the standard recommends under 500 lines / 5,000 tokens. These are authoring heuristics, not a single universal exact size. Recommendation: adopt the stricter TOC threshold and measure actual target-model context cost. [S1, S2, S4, S33]

### 12.3 Licensing conflict is material
The retrieved Anthropic README calls the document skills Apache-2.0, but pdf/LICENSE.txt contains substantially more restrictive local terms, including restrictions on reproduction and derivative works. This review does not resolve which representation controls for every use case. Recommendation: exclude the PDF skill's text/code from adaptation or training until permission/terms are clarified; inspect files and immutable revisions, not just a collection label. The three other inspected Anthropic skills have local Apache-2.0 files. [S3, S5, S7, S9, S11]

MIT/Apache labels on code repositories do not automatically establish the license of every documentation snippet, third-party asset, model-training use, or hosted marketplace page. This report is not a legal determination. Keep attribution/notices for adaptations and record provenance at file level. Unverified documentation-example licenses are marked in the source register rather than guessed. [S5, S7, S9, S13, S28, S29]

### 12.4 Popularity and causality
Install counts and star displays were observed, not independently audited; repeated installs, publisher bundling, scope differences, or rounding may affect comparisons. The exact counting semantics and unique-user totals were not verified. Neither ranking proves that a skill improves completion rate or deserves trust. No downloads were substituted for unavailable installs, and no engine's stars were attributed to a single workflow. [S3, S14, S15, S23, S27, S31]

The five detailed skills are selected examples from official/high-adoption collections, not a verified top-five-by-individual-installs set. The workflow section intentionally reports unavailable example-specific popularity rather than fabricating a top-workflow leaderboard. Native YAML skill-chain conventions remain fragmented/unverified in this evidence set. [S3, S4, S8, S10, S14–S16, S20–S26]

### 12.5 Retrieval and experiment limits
Some attempted Argo example file retrievals failed; they are excluded from the evidence and no Argo YAML is invented here. One legacy Cursor documentation URL returned unrelated branding/content; the directly indexed rules page supports the limited field comparison, but brand-history/version conclusions are unverified and omitted. [S32]

No template has been agent-executed, no trigger accuracy is claimed, and no end-to-end scheduler is delivered by this research PDF. Static YAML parsing of the original workflow templates verifies syntax only. Runtime enforcement, child-skill implementation, semantic schema checks, and behavioral evals remain development work. [S1, S4, S18, S19, S22]

## 13. Conclusion and implementation priority
Recommendation: ship the authoring system in four layers: (1) standards-aware skill generator; (2) file-level source/license provenance; (3) restricted skillflow/v1 validator and executor with tool gates; (4) independent routing/task/trace evals. Start with serial workflows and explicit contracts; add DAG parallelism only after output isolation, resume, and failure semantics are tested. [S1, S4, S16, S19–S24]

The reusable lesson is not that every skill needs more rules or that every workflow needs more YAML. Good skills expose a precise routing interface and just enough operational knowledge. Good workflows make dependencies, state, validation, failure, and authorization explicit—and put guarantees in a runtime rather than in hopeful prose. [S1, S2, S16, S19, S21, S22, S24]
