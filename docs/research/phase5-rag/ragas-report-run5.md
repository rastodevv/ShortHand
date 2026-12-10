# RAGAS evaluation of Shorthand's RAG (run5)

12 questions from `tests/fixtures/rag/questions.json`, answered by `gpt-6-luna` from the top-4 chunks in pgvector (`text-embedding-3-small`, hybrid search, reranked by gpt-6-luna), judged by RAGAS 0.4 with `gpt-6-luna`. Estimated cost: $0.0228.

| Metric | Score | What it measures |
|---|---|---|
| Context Precision | **97%** | Were the retrieved chunks relevant, and ranked first? |
| Context Recall | **92%** | Did retrieval find everything the reference answer needs? |
| Answer Relevancy | **76%** | Does the answer address the question? |
| Faithfulness | **94%** | Is every claim in the answer supported by the chunks? |
| Groundedness (extra) | **100%** | How well is the answer grounded in the chunks (NVIDIA metric)? |

## Per question

| # | Question | Context Precision | Context Recall | Answer Relevancy | Faithfulness | Groundedness (extra) |
|---|---|---|---|---|---|---|
| q1 | What is the maximum length of a skill's description? | 100% | 100% | 98% | 100% | 100% |
| q2 | Which characters are allowed in a skill's name? | 100% | 0% | 86% | 100% | 100% |
| q3 | Why must an external workflow step never retry automatically? | 100% | 100% | 86% | 67% | 100% |
| q4 | How long should the body of a SKILL.md be? | 100% | 100% | 91% | 100% | 100% |
| q5 | In a skillflow/v1 plan, how does a step use the output of another step? | 100% | 100% | 77% | 100% | 100% |
| q6 | What should an external sub-skill do so it is safe to run twice? | 100% | 100% | 27% | 100% | 100% |
| q7 | What does progressive disclosure mean for skills? | 100% | 100% | 78% | 100% | 100% |
| q8 | Where should information about when to use a skill go? | 100% | 100% | 90% | 100% | 100% |
| q9 | How does the approved Slack posting skill avoid posting the same weekly report twice? | 100% | 100% | 44% | 100% | 100% |
| q10 | What does on_error: pause mean in a skillflow/v1 step? | 100% | 100% | 76% | 67% | 100% |
| q11 | How should you test whether a skill's description triggers correctly? | 58% | 100% | 67% | 100% | 100% |
| q12 | Which licence does Anthropic's skill-creator skill use? | 100% | 100% | 94% | 100% | 100% |

## Context Precision: 3 examples (highest, middle, lowest)

### Highest

- **Question:** What is the maximum length of a skill's description?
- **Score:** 100%
- **Reference answer:** A skill's description can be at most 1,024 characters (rule SK04 in the Agent Skills specification).
- **Retrieved chunks:**
  - `Shorthand rules > Validation rules > Every SKILL.md (`frontmatter.py`)` (similarity 0.543): | Id | Rule | Severity | Source | |---|---|---|---| | SK04 | `description` is at most 1,024 characters | error | Spec |…
  - `Skill writing method > How good skills are written (learned from real skills + the research report) > 1. The format: a folder, a SKILL.md, YAML only in the header` (similarity 0.476): ## 1. The format: a folder, a SKILL.md, YAML only in the header ``` my-skill/   SKILL.md          # required   references/       # optional: extra docs, read only when needed   scripts/          # optional: run, don't re…
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Description Optimization` (similarity 0.547): ## Description Optimization  The description field in SKILL.md frontmatter is the primary mechanism that determines whether Claude invokes a skill. After creating or improving a skill, offer to optimize the description f…
  - `Skill writing method > How good skills are written (learned from real skills + the research report) > 2. The description is the trigger` (similarity 0.522): ## 2. The description is the trigger The agent reads only name + description to decide whether to load the skill. So it must say WHAT it does and WHEN to use it, in the words users really say. - find-skills: lists the ex…
- **Answer:** A skill’s description can be at most 1,024 characters.

### Middle

- **Question:** What does progressive disclosure mean for skills?
- **Score:** 100%
- **Reference answer:** Skills load in levels: the name and description are always in context, the SKILL.md body loads when the skill triggers, and bundled resources such as references, scripts and assets load only when needed.
- **Retrieved chunks:**
  - `Research report > Engineering Reliable Agent Skills and Workflow Skills > 3. Anatomy of a reliable SKILL.md > 3.4 Length and progressive disclosure` (similarity 0.547): ### 3.4 Length and progressive disclosure The standard recommends the full body below 5,000 tokens and SKILL.md below 500 lines. Metadata loads first, the body when activated, and resources as needed. These are context-b…
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Creating a skill > Skill Writing Guide` (similarity 0.439): ### Skill Writing Guide  #### Anatomy of a Skill  ``` skill-name/ ├── SKILL.md (required) │   ├── YAML frontmatter (name, description required) │   └── Markdown instructions └── Bundled Resources (optional)     ├── scrip…
  - `Research report > Engineering Reliable Agent Skills and Workflow Skills > 4. Annotated real skill examples > 4.4 skill-creator — eval-driven authoring as a skill` (similarity 0.467): ### 4.4 skill-creator — eval-driven authoring as a skill Adoption: 455.0K displayed installs, rank 211. License: Apache-2.0, locally verified. [S4, S5, S14]  Excerpt: “Generalize from the feedback.” [S4]  Why it works: i…
  - `Skill writing method > How good skills are written (learned from real skills + the research report) > 3. Body patterns seen in the real skills` (similarity 0.456): ## 3. Body patterns seen in the real skills | Pattern | Seen in | Idea | |---|---|---| | Discovery funnel | find-skills | When to use → steps 1-4 → verify quality → present → no-results fallback | | Plan, self-review, bu…
- **Answer:** Progressive disclosure means loading a skill’s metadata first, its `SKILL.md` instructions when activated, and bundled resources only when needed. This keeps the active context focused while making additional detail available on demand.

### Lowest

- **Question:** How should you test whether a skill's description triggers correctly?
- **Score:** 58%
- **Reference answer:** Use realistic should-trigger and should-not-trigger queries, especially near-misses; skill-creator uses about 20 queries, a 60/40 train/test split and several runs per query.
- **Retrieved chunks:**
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Description Optimization > How skill triggering works` (similarity 0.63): ### How skill triggering works  Understanding the triggering mechanism helps design better eval queries. Skills appear in Claude's `available_skills` list with their name + description, and Claude decides whether to cons…
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Description Optimization > Step 1: Generate trigger eval queries` (similarity 0.574): ### Step 1: Generate trigger eval queries  Create 20 eval queries — a mix of should-trigger and should-not-trigger. Save as JSON:  ```json [   {"query": "the user prompt", "should_trigger": true},   {"query": "another pr…
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Description Optimization > Step 3: Run the optimization loop` (similarity 0.545): ### Step 3: Run the optimization loop  Tell the user: "This will take some time — I'll run the optimization loop in the background and check on it periodically."  Save the eval set to the workspace, then run in the backg…
  - `Skill writing method > How good skills are written (learned from real skills + the research report) > 2. The description is the trigger` (similarity 0.65): ## 2. The description is the trigger The agent reads only name + description to decide whether to load the skill. So it must say WHAT it does and WHEN to use it, in the words users really say. - find-skills: lists the ex…
- **Answer:** Create 20 realistic eval queries—8–10 that should trigger the skill and 8–10 near-misses that should not—then run the optimization loop against them and assess trigger rates on both training and held-out test queries.


## Context Recall: 3 examples (highest, middle, lowest)

### Highest

- **Question:** What is the maximum length of a skill's description?
- **Score:** 100%
- **Reference answer:** A skill's description can be at most 1,024 characters (rule SK04 in the Agent Skills specification).
- **Retrieved chunks:**
  - `Shorthand rules > Validation rules > Every SKILL.md (`frontmatter.py`)` (similarity 0.543): | Id | Rule | Severity | Source | |---|---|---|---| | SK04 | `description` is at most 1,024 characters | error | Spec |…
  - `Skill writing method > How good skills are written (learned from real skills + the research report) > 1. The format: a folder, a SKILL.md, YAML only in the header` (similarity 0.476): ## 1. The format: a folder, a SKILL.md, YAML only in the header ``` my-skill/   SKILL.md          # required   references/       # optional: extra docs, read only when needed   scripts/          # optional: run, don't re…
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Description Optimization` (similarity 0.547): ## Description Optimization  The description field in SKILL.md frontmatter is the primary mechanism that determines whether Claude invokes a skill. After creating or improving a skill, offer to optimize the description f…
  - `Skill writing method > How good skills are written (learned from real skills + the research report) > 2. The description is the trigger` (similarity 0.522): ## 2. The description is the trigger The agent reads only name + description to decide whether to load the skill. So it must say WHAT it does and WHEN to use it, in the words users really say. - find-skills: lists the ex…
- **Answer:** A skill’s description can be at most 1,024 characters.

### Middle

- **Question:** Where should information about when to use a skill go?
- **Score:** 100%
- **Reference answer:** In the description, not the body, because the description is what the agent sees when deciding whether to use the skill.
- **Retrieved chunks:**
  - `Skill writing method > How good skills are written (learned from real skills + the research report) > 2. The description is the trigger` (similarity 0.578): ## 2. The description is the trigger The agent reads only name + description to decide whether to load the skill. So it must say WHAT it does and WHEN to use it, in the words users really say. - find-skills: lists the ex…
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Creating a skill > Write the SKILL.md` (similarity 0.57): ### Write the SKILL.md  Based on the user interview, fill in these components:  - **name**: Skill identifier - **description**: When to trigger, what it does. This is the primary triggering mechanism - include both what …
  - `Shorthand rules > Validation rules > Every SKILL.md (`frontmatter.py`)` (similarity 0.555): | Id | Rule | Severity | Source | |---|---|---|---| | SK10 | The description says when to use the skill ("Use when …") | error for created skills, warning for pasted ones | Ours |…
  - `Research report > Engineering Reliable Agent Skills and Workflow Skills > 8. Do / Don't checklists > Skills` (similarity 0.523): ### Skills |Do|Don't| |Put capability and trigger contexts in description. [S1, S17]|Use “helps with stuff” or rely on hidden body triggers. [S2, S4]| |Use a concise core plus directly linked detail. [S1, S2]|Paste every…
- **Answer:** Put all information about when to use a skill in its description, which is the primary trigger for loading it.

### Lowest

- **Question:** Which characters are allowed in a skill's name?
- **Score:** 0%
- **Reference answer:** Lowercase letters, digits and single hyphens, 1 to 64 characters, not starting or ending with a hyphen, and the name must match its folder (SK03).
- **Retrieved chunks:**
  - `Shorthand rules > Validation rules > Every SKILL.md (`frontmatter.py`)` (similarity 0.499): | Id | Rule | Severity | Source | |---|---|---|---| | SK03 | `name`: 1–64 lowercase letters, digits and single hyphens, and matches its folder | error | Spec |…
  - `Skill writing method > How good skills are written (learned from real skills + the research report) > 1. The format: a folder, a SKILL.md, YAML only in the header` (similarity 0.467): ## 1. The format: a folder, a SKILL.md, YAML only in the header ``` my-skill/   SKILL.md          # required   references/       # optional: extra docs, read only when needed   scripts/          # optional: run, don't re…
  - `Shorthand rules > Validation rules > Every SKILL.md (`frontmatter.py`)` (similarity 0.503): | Id | Rule | Severity | Source | |---|---|---|---| | SK07 | Claude only (optional): no "anthropic" or "claude" in names, no XML tags | error, when switched on | Anthropic guide |…
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Creating a skill > Write the SKILL.md` (similarity 0.481): ### Write the SKILL.md  Based on the user interview, fill in these components:  - **name**: Skill identifier - **description**: When to trigger, what it does. This is the primary triggering mechanism - include both what …
- **Answer:** A skill name may contain lowercase letters, digits, and single hyphens.


## Answer Relevancy: 3 examples (highest, middle, lowest)

### Highest

- **Question:** What is the maximum length of a skill's description?
- **Score:** 98%
- **Reference answer:** A skill's description can be at most 1,024 characters (rule SK04 in the Agent Skills specification).
- **Retrieved chunks:**
  - `Shorthand rules > Validation rules > Every SKILL.md (`frontmatter.py`)` (similarity 0.543): | Id | Rule | Severity | Source | |---|---|---|---| | SK04 | `description` is at most 1,024 characters | error | Spec |…
  - `Skill writing method > How good skills are written (learned from real skills + the research report) > 1. The format: a folder, a SKILL.md, YAML only in the header` (similarity 0.476): ## 1. The format: a folder, a SKILL.md, YAML only in the header ``` my-skill/   SKILL.md          # required   references/       # optional: extra docs, read only when needed   scripts/          # optional: run, don't re…
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Description Optimization` (similarity 0.547): ## Description Optimization  The description field in SKILL.md frontmatter is the primary mechanism that determines whether Claude invokes a skill. After creating or improving a skill, offer to optimize the description f…
  - `Skill writing method > How good skills are written (learned from real skills + the research report) > 2. The description is the trigger` (similarity 0.522): ## 2. The description is the trigger The agent reads only name + description to decide whether to load the skill. So it must say WHAT it does and WHEN to use it, in the words users really say. - find-skills: lists the ex…
- **Answer:** A skill’s description can be at most 1,024 characters.

### Middle

- **Question:** What does progressive disclosure mean for skills?
- **Score:** 78%
- **Reference answer:** Skills load in levels: the name and description are always in context, the SKILL.md body loads when the skill triggers, and bundled resources such as references, scripts and assets load only when needed.
- **Retrieved chunks:**
  - `Research report > Engineering Reliable Agent Skills and Workflow Skills > 3. Anatomy of a reliable SKILL.md > 3.4 Length and progressive disclosure` (similarity 0.547): ### 3.4 Length and progressive disclosure The standard recommends the full body below 5,000 tokens and SKILL.md below 500 lines. Metadata loads first, the body when activated, and resources as needed. These are context-b…
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Creating a skill > Skill Writing Guide` (similarity 0.439): ### Skill Writing Guide  #### Anatomy of a Skill  ``` skill-name/ ├── SKILL.md (required) │   ├── YAML frontmatter (name, description required) │   └── Markdown instructions └── Bundled Resources (optional)     ├── scrip…
  - `Research report > Engineering Reliable Agent Skills and Workflow Skills > 4. Annotated real skill examples > 4.4 skill-creator — eval-driven authoring as a skill` (similarity 0.467): ### 4.4 skill-creator — eval-driven authoring as a skill Adoption: 455.0K displayed installs, rank 211. License: Apache-2.0, locally verified. [S4, S5, S14]  Excerpt: “Generalize from the feedback.” [S4]  Why it works: i…
  - `Skill writing method > How good skills are written (learned from real skills + the research report) > 3. Body patterns seen in the real skills` (similarity 0.456): ## 3. Body patterns seen in the real skills | Pattern | Seen in | Idea | |---|---|---| | Discovery funnel | find-skills | When to use → steps 1-4 → verify quality → present → no-results fallback | | Plan, self-review, bu…
- **Answer:** Progressive disclosure means loading a skill’s metadata first, its `SKILL.md` instructions when activated, and bundled resources only when needed. This keeps the active context focused while making additional detail available on demand.

### Lowest

- **Question:** What should an external sub-skill do so it is safe to run twice?
- **Score:** 27%
- **Reference answer:** Check whether the action was already done, for example with a marker or an existing item with the same id or title, and skip it; and offer a preview or dry-run mode.
- **Retrieved chunks:**
  - `Sub-skill guide > Writing a sub-skill > Rules for sub-skills` (similarity 0.562): ## Rules for sub-skills  - **The Output section is the contract.** Every field the workflow's plan reads from this step (`steps/<id>/output#/<field>`) must be listed in Output, with the same name. The Input fields must m…
  - `Research report > Engineering Reliable Agent Skills and Workflow Skills > 7. Quality testing: routing, task quality, and workflow correctness > 7.1 Three independent evaluation layers` (similarity 0.418): ### 7.1 Three independent evaluation layers Routing evals: create realistic should-trigger and should-not-trigger prompts, especially adjacent requests sharing vocabulary. The official skill-creator uses approximately 20…
  - `skillflow/v1 spec > skillflow/v1 plan format > Step` (similarity 0.421): | Field | Required | Type | Meaning | |---|---|---|---| | `approval` | no | bool | Ask the user before running. Required `true` for `external` |…
- **Answer:** Before acting, check whether the action was already done and skip it if so; support a preview mode showing exactly what would happen.


## Faithfulness: 3 examples (highest, middle, lowest)

### Highest

- **Question:** What is the maximum length of a skill's description?
- **Score:** 100%
- **Reference answer:** A skill's description can be at most 1,024 characters (rule SK04 in the Agent Skills specification).
- **Retrieved chunks:**
  - `Shorthand rules > Validation rules > Every SKILL.md (`frontmatter.py`)` (similarity 0.543): | Id | Rule | Severity | Source | |---|---|---|---| | SK04 | `description` is at most 1,024 characters | error | Spec |…
  - `Skill writing method > How good skills are written (learned from real skills + the research report) > 1. The format: a folder, a SKILL.md, YAML only in the header` (similarity 0.476): ## 1. The format: a folder, a SKILL.md, YAML only in the header ``` my-skill/   SKILL.md          # required   references/       # optional: extra docs, read only when needed   scripts/          # optional: run, don't re…
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Description Optimization` (similarity 0.547): ## Description Optimization  The description field in SKILL.md frontmatter is the primary mechanism that determines whether Claude invokes a skill. After creating or improving a skill, offer to optimize the description f…
  - `Skill writing method > How good skills are written (learned from real skills + the research report) > 2. The description is the trigger` (similarity 0.522): ## 2. The description is the trigger The agent reads only name + description to decide whether to load the skill. So it must say WHAT it does and WHEN to use it, in the words users really say. - find-skills: lists the ex…
- **Answer:** A skill’s description can be at most 1,024 characters.

### Middle

- **Question:** Where should information about when to use a skill go?
- **Score:** 100%
- **Reference answer:** In the description, not the body, because the description is what the agent sees when deciding whether to use the skill.
- **Retrieved chunks:**
  - `Skill writing method > How good skills are written (learned from real skills + the research report) > 2. The description is the trigger` (similarity 0.578): ## 2. The description is the trigger The agent reads only name + description to decide whether to load the skill. So it must say WHAT it does and WHEN to use it, in the words users really say. - find-skills: lists the ex…
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Creating a skill > Write the SKILL.md` (similarity 0.57): ### Write the SKILL.md  Based on the user interview, fill in these components:  - **name**: Skill identifier - **description**: When to trigger, what it does. This is the primary triggering mechanism - include both what …
  - `Shorthand rules > Validation rules > Every SKILL.md (`frontmatter.py`)` (similarity 0.555): | Id | Rule | Severity | Source | |---|---|---|---| | SK10 | The description says when to use the skill ("Use when …") | error for created skills, warning for pasted ones | Ours |…
  - `Research report > Engineering Reliable Agent Skills and Workflow Skills > 8. Do / Don't checklists > Skills` (similarity 0.523): ### Skills |Do|Don't| |Put capability and trigger contexts in description. [S1, S17]|Use “helps with stuff” or rely on hidden body triggers. [S2, S4]| |Use a concise core plus directly linked detail. [S1, S2]|Paste every…
- **Answer:** Put all information about when to use a skill in its description, which is the primary trigger for loading it.

### Lowest

- **Question:** What does on_error: pause mean in a skillflow/v1 step?
- **Score:** 67%
- **Reference answer:** The workflow pauses and asks the user, instead of stopping (the default) or retrying.
- **Retrieved chunks:**
  - `Research report > Engineering Reliable Agent Skills and Workflow Skills > 6. Recommended workflow YAML profile: skillflow/v1 > 6.4 State machine, retries, approvals, and failure handling` (similarity 0.486): ### 6.4 State machine, retries, approvals, and failure handling Proposed states: pending → ready → awaiting_approval/running → succeeded, skipped, failed, or blocked. Log run ID, workflow version/digest, step ID, attempt…
  - `skillflow/v1 spec > skillflow/v1 plan format > Step` (similarity 0.664): | Field | Required | Type | Meaning | |---|---|---|---| | `on_error` | no | enum | `stop` (default), `pause` (ask the user), `retry` |…
  - `Research report > Engineering Reliable Agent Skills and Workflow Skills > 6. Recommended workflow YAML profile: skillflow/v1 > 6.2 Fields and types` (similarity 0.498): |Field|Type / status|Meaning / default| |schema_version|string, R|Exactly skillflow/v1.| |step.on_error|enum, O|stop default, or pause; no silent continue.|…
  - `Research report > Engineering Reliable Agent Skills and Workflow Skills > 6. Recommended workflow YAML profile: skillflow/v1 > 6.3 Reference syntax and condition grammar` (similarity 0.35): ### 6.3 Reference syntax and condition grammar ```yaml with:   topic: {$ref: "inputs#/topic"}   report: {$ref: "steps/draft/output#/report"} when:   eq:     - {$ref: "steps/check/output#/passed"}     - true outputs:   fi…
- **Answer:** `on_error: pause` persists the error and pauses the run to ask the user for missing information or intervention.

