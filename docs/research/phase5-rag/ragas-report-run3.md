# RAGAS evaluation of Shorthand's RAG

12 questions from `tests/fixtures/rag/questions.json`, answered by `gpt-6-luna` from the top-4 chunks in pgvector (`text-embedding-3-small`), judged by RAGAS 0.4 with `gpt-6-luna`. Estimated cost: $0.0187.

| Metric | Score | What it measures |
|---|---|---|
| Context Precision | **58%** | Were the retrieved chunks relevant, and ranked first? |
| Context Recall | **79%** | Did retrieval find everything the reference answer needs? |
| Answer Relevancy | **68%** | Does the answer address the question? |
| Faithfulness | **100%** | Is every claim in the answer supported by the chunks? |
| Groundedness (extra) | **100%** | How well is the answer grounded in the chunks (NVIDIA metric)? |

## Per question

| # | Question | Context Precision | Context Recall | Answer Relevancy | Faithfulness | Groundedness (extra) |
|---|---|---|---|---|---|---|
| q1 | What is the maximum length of a skill's description? | 33% | 100% | 98% | 100% | 100% |
| q2 | Which characters are allowed in a skill's name? | 33% | 0% | 84% | 100% | 100% |
| q3 | Why must an external workflow step never retry automatically? | 33% | 100% | 54% | 100% | 100% |
| q4 | How long should the body of a SKILL.md be? | 100% | 100% | 86% | 100% | 100% |
| q5 | In a skillflow/v1 plan, how does a step use the output of another step? | 50% | 100% | 45% | 100% | 100% |
| q6 | What should an external sub-skill do so it is safe to run twice? | 100% | 100% | 30% | 100% | 100% |
| q7 | What does progressive disclosure mean for skills? | 100% | 100% | 81% | 100% | 100% |
| q8 | Where should information about when to use a skill go? | 58% | 100% | 65% | 100% | 100% |
| q9 | How does the approved Slack posting skill avoid posting the same weekly report twice? | 0% | 50% | 35% | 100% | 100% |
| q10 | What does on_error: pause mean in a skillflow/v1 step? | 100% | 100% | 76% | 100% | 100% |
| q11 | How should you test whether a skill's description triggers correctly? | 0% | 0% | 65% | 100% | 100% |
| q12 | Which licence does Anthropic's skill-creator skill use? | 83% | 100% | 94% | 100% | 100% |

## Context Precision: 3 examples (highest, middle, lowest)

### Highest

- **Question:** How long should the body of a SKILL.md be?
- **Score:** 100%
- **Reference answer:** Keep the SKILL.md body under about 500 lines and roughly 5,000 tokens, moving extra detail into referenced files.
- **Retrieved chunks:**
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Creating a skill > Skill Writing Guide` (similarity 0.597): ### Skill Writing Guide  #### Anatomy of a Skill  ``` skill-name/ ├── SKILL.md (required) │   ├── YAML frontmatter (name, description required) │   └── Markdown instructions └── Bundled Resources (optional)     ├── scrip…
  - `Research report > Engineering Reliable Agent Skills and Workflow Skills > 3. Anatomy of a reliable SKILL.md > 3.4 Length and progressive disclosure` (similarity 0.682): ### 3.4 Length and progressive disclosure The standard recommends the full body below 5,000 tokens and SKILL.md below 500 lines. Metadata loads first, the body when activated, and resources as needed. These are context-b…
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator` (similarity 0.419): # Skill Creator  A skill for creating new skills and iteratively improving them.  At a high level, the process of creating a skill goes like this:  - Decide what you want the skill to do and roughly how it should do it -…
  - `Skill writing method > How good skills are written (learned from real skills + the research report) > 1. The format: a folder, a SKILL.md, YAML only in the header` (similarity 0.654): ## 1. The format: a folder, a SKILL.md, YAML only in the header ``` my-skill/   SKILL.md          # required   references/       # optional: extra docs, read only when needed   scripts/          # optional: run, don't re…
- **Answer:** Keep the SKILL.md body under 500 lines and, as a general guideline, below 5,000 tokens.

### Middle

- **Question:** In a skillflow/v1 plan, how does a step use the output of another step?
- **Score:** 50%
- **Reference answer:** Through a $ref binding such as steps/<id>/output#/<field>, and it may only reference earlier steps.
- **Retrieved chunks:**
  - `skillflow/v1 spec > skillflow/v1 plan format > Step` (similarity 0.722): ## Step…
  - `Research report > Engineering Reliable Agent Skills and Workflow Skills > 6. Recommended workflow YAML profile: skillflow/v1 > 6.3 Reference syntax and condition grammar` (similarity 0.479): ### 6.3 Reference syntax and condition grammar ```yaml with:   topic: {$ref: "inputs#/topic"}   report: {$ref: "steps/draft/output#/report"} when:   eq:     - {$ref: "steps/check/output#/passed"}     - true outputs:   fi…
  - `Research report > Engineering Reliable Agent Skills and Workflow Skills > 6. Recommended workflow YAML profile: skillflow/v1 > 6.4 State machine, retries, approvals, and failure handling` (similarity 0.404): ### 6.4 State machine, retries, approvals, and failure handling Proposed states: pending → ready → awaiting_approval/running → succeeded, skipped, failed, or blocked. Log run ID, workflow version/digest, step ID, attempt…
  - `skillflow/v1 spec > skillflow/v1 plan format > Step` (similarity 0.648): | Field | Required | Type | Meaning | |---|---|---|---| | `goal` | yes | string | What this step achieves, in one sentence |…
- **Answer:** Use a `$ref` binding such as `{$ref: "steps/draft/output#/report"}` to reference a JSON Pointer in an earlier step’s successful, validated output.

### Lowest

- **Question:** How should you test whether a skill's description triggers correctly?
- **Score:** 0%
- **Reference answer:** Use realistic should-trigger and should-not-trigger queries, especially near-misses; skill-creator uses about 20 queries, a 60/40 train/test split and several runs per query.
- **Retrieved chunks:**
  - `Skill writing method > How good skills are written (learned from real skills + the research report) > 2. The description is the trigger` (similarity 0.65): ## 2. The description is the trigger The agent reads only name + description to decide whether to load the skill. So it must say WHAT it does and WHEN to use it, in the words users really say. - find-skills: lists the ex…
  - `Shorthand rules > Validation rules > Workflow plans (`skillflow.py`, `contracts.py`)` (similarity 0.357): | Id | Rule | Severity | Source | |---|---|---|---| | WF6 | Nothing reads a step that may be skipped, unless the reader has the same condition | error | Report |…
  - `skillflow/v1 spec > skillflow/v1 plan format > Step` (similarity 0.376): | Field | Required | Type | Meaning | |---|---|---|---| | `effect` | yes | enum | `read` (changes nothing), `write` (local files), `external` (sends, publishes, calls outside services) |…
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Description Optimization > How skill triggering works` (similarity 0.63): ### How skill triggering works  Understanding the triggering mechanism helps design better eval queries. Skills appear in Claude's `available_skills` list with their name + description, and Claude decides whether to cons…
- **Answer:** Test with substantive, complex or specialized queries that match the description, since simple one-step tasks may not trigger a skill.


## Context Recall: 3 examples (highest, middle, lowest)

### Highest

- **Question:** What is the maximum length of a skill's description?
- **Score:** 100%
- **Reference answer:** A skill's description can be at most 1,024 characters (rule SK04 in the Agent Skills specification).
- **Retrieved chunks:**
  - `Shorthand rules > Validation rules > Workflow plans (`skillflow.py`, `contracts.py`)` (similarity 0.254): | Id | Rule | Severity | Source | |---|---|---|---| | WF6 | Nothing reads a step that may be skipped, unless the reader has the same condition | error | Report |…
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Description Optimization` (similarity 0.547): ## Description Optimization  The description field in SKILL.md frontmatter is the primary mechanism that determines whether Claude invokes a skill. After creating or improving a skill, offer to optimize the description f…
  - `Shorthand rules > Validation rules > Every SKILL.md (`frontmatter.py`)` (similarity 0.543): | Id | Rule | Severity | Source | |---|---|---|---| | SK04 | `description` is at most 1,024 characters | error | Spec |…
  - `skillflow/v1 spec > skillflow/v1 plan format > Step` (similarity 0.324): | Field | Required | Type | Meaning | |---|---|---|---| | `effect` | yes | enum | `read` (changes nothing), `write` (local files), `external` (sends, publishes, calls outside services) |…
- **Answer:** A skill’s description can be at most 1,024 characters.

### Middle

- **Question:** Where should information about when to use a skill go?
- **Score:** 100%
- **Reference answer:** In the description, not the body, because the description is what the agent sees when deciding whether to use the skill.
- **Retrieved chunks:**
  - `Shorthand rules > Validation rules > Workflow plans (`skillflow.py`, `contracts.py`)` (similarity 0.33): | Id | Rule | Severity | Source | |---|---|---|---| | WF6 | Nothing reads a step that may be skipped, unless the reader has the same condition | error | Report |…
  - `Skill writing method > How good skills are written (learned from real skills + the research report) > 2. The description is the trigger` (similarity 0.578): ## 2. The description is the trigger The agent reads only name + description to decide whether to load the skill. So it must say WHAT it does and WHEN to use it, in the words users really say. - find-skills: lists the ex…
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Creating a skill > Write the SKILL.md` (similarity 0.57): ### Write the SKILL.md  Based on the user interview, fill in these components:  - **name**: Skill identifier - **description**: When to trigger, what it does. This is the primary triggering mechanism - include both what …
  - `skillflow/v1 spec > skillflow/v1 plan format > Step` (similarity 0.42): | Field | Required | Type | Meaning | |---|---|---|---| | `effect` | yes | enum | `read` (changes nothing), `write` (local files), `external` (sends, publishes, calls outside services) |…
- **Answer:** Put all “when to use” information in the skill’s description.

### Lowest

- **Question:** How should you test whether a skill's description triggers correctly?
- **Score:** 0%
- **Reference answer:** Use realistic should-trigger and should-not-trigger queries, especially near-misses; skill-creator uses about 20 queries, a 60/40 train/test split and several runs per query.
- **Retrieved chunks:**
  - `Skill writing method > How good skills are written (learned from real skills + the research report) > 2. The description is the trigger` (similarity 0.65): ## 2. The description is the trigger The agent reads only name + description to decide whether to load the skill. So it must say WHAT it does and WHEN to use it, in the words users really say. - find-skills: lists the ex…
  - `Shorthand rules > Validation rules > Workflow plans (`skillflow.py`, `contracts.py`)` (similarity 0.357): | Id | Rule | Severity | Source | |---|---|---|---| | WF6 | Nothing reads a step that may be skipped, unless the reader has the same condition | error | Report |…
  - `skillflow/v1 spec > skillflow/v1 plan format > Step` (similarity 0.376): | Field | Required | Type | Meaning | |---|---|---|---| | `effect` | yes | enum | `read` (changes nothing), `write` (local files), `external` (sends, publishes, calls outside services) |…
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Description Optimization > How skill triggering works` (similarity 0.63): ### How skill triggering works  Understanding the triggering mechanism helps design better eval queries. Skills appear in Claude's `available_skills` list with their name + description, and Claude decides whether to cons…
- **Answer:** Test with substantive, complex or specialized queries that match the description, since simple one-step tasks may not trigger a skill.


## Answer Relevancy: 3 examples (highest, middle, lowest)

### Highest

- **Question:** What is the maximum length of a skill's description?
- **Score:** 98%
- **Reference answer:** A skill's description can be at most 1,024 characters (rule SK04 in the Agent Skills specification).
- **Retrieved chunks:**
  - `Shorthand rules > Validation rules > Workflow plans (`skillflow.py`, `contracts.py`)` (similarity 0.254): | Id | Rule | Severity | Source | |---|---|---|---| | WF6 | Nothing reads a step that may be skipped, unless the reader has the same condition | error | Report |…
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Description Optimization` (similarity 0.547): ## Description Optimization  The description field in SKILL.md frontmatter is the primary mechanism that determines whether Claude invokes a skill. After creating or improving a skill, offer to optimize the description f…
  - `Shorthand rules > Validation rules > Every SKILL.md (`frontmatter.py`)` (similarity 0.543): | Id | Rule | Severity | Source | |---|---|---|---| | SK04 | `description` is at most 1,024 characters | error | Spec |…
  - `skillflow/v1 spec > skillflow/v1 plan format > Step` (similarity 0.324): | Field | Required | Type | Meaning | |---|---|---|---| | `effect` | yes | enum | `read` (changes nothing), `write` (local files), `external` (sends, publishes, calls outside services) |…
- **Answer:** A skill’s description can be at most 1,024 characters.

### Middle

- **Question:** Where should information about when to use a skill go?
- **Score:** 65%
- **Reference answer:** In the description, not the body, because the description is what the agent sees when deciding whether to use the skill.
- **Retrieved chunks:**
  - `Shorthand rules > Validation rules > Workflow plans (`skillflow.py`, `contracts.py`)` (similarity 0.33): | Id | Rule | Severity | Source | |---|---|---|---| | WF6 | Nothing reads a step that may be skipped, unless the reader has the same condition | error | Report |…
  - `Skill writing method > How good skills are written (learned from real skills + the research report) > 2. The description is the trigger` (similarity 0.578): ## 2. The description is the trigger The agent reads only name + description to decide whether to load the skill. So it must say WHAT it does and WHEN to use it, in the words users really say. - find-skills: lists the ex…
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Creating a skill > Write the SKILL.md` (similarity 0.57): ### Write the SKILL.md  Based on the user interview, fill in these components:  - **name**: Skill identifier - **description**: When to trigger, what it does. This is the primary triggering mechanism - include both what …
  - `skillflow/v1 spec > skillflow/v1 plan format > Step` (similarity 0.42): | Field | Required | Type | Meaning | |---|---|---|---| | `effect` | yes | enum | `read` (changes nothing), `write` (local files), `external` (sends, publishes, calls outside services) |…
- **Answer:** Put all “when to use” information in the skill’s description.

### Lowest

- **Question:** What should an external sub-skill do so it is safe to run twice?
- **Score:** 30%
- **Reference answer:** Check whether the action was already done, for example with a marker or an existing item with the same id or title, and skip it; and offer a preview or dry-run mode.
- **Retrieved chunks:**
  - `Sub-skill guide > Writing a sub-skill > Rules for sub-skills` (similarity 0.562): ## Rules for sub-skills  - **The Output section is the contract.** Every field the workflow's plan reads from this step (`steps/<id>/output#/<field>`) must be listed in Output, with the same name. The Input fields must m…
  - `Shorthand rules > Validation rules > Workflow plans (`skillflow.py`, `contracts.py`)` (similarity 0.31): | Id | Rule | Severity | Source | |---|---|---|---| | WF6 | Nothing reads a step that may be skipped, unless the reader has the same condition | error | Report |…
  - `Research report > Engineering Reliable Agent Skills and Workflow Skills > 3. Anatomy of a reliable SKILL.md > 3.4 Length and progressive disclosure` (similarity 0.456): ### 3.4 Length and progressive disclosure The standard recommends the full body below 5,000 tokens and SKILL.md below 500 lines. Metadata loads first, the body when activated, and resources as needed. These are context-b…
  - `skillflow/v1 spec > skillflow/v1 plan format > Step` (similarity 0.344): | Field | Required | Type | Meaning | |---|---|---|---| | `effect` | yes | enum | `read` (changes nothing), `write` (local files), `external` (sends, publishes, calls outside services) |…
- **Answer:** Before acting, check whether the action has already been done and skip it if so; support a preview mode showing exactly what would happen.


## Faithfulness: 3 examples (highest, middle, lowest)

### Highest

- **Question:** What is the maximum length of a skill's description?
- **Score:** 100%
- **Reference answer:** A skill's description can be at most 1,024 characters (rule SK04 in the Agent Skills specification).
- **Retrieved chunks:**
  - `Shorthand rules > Validation rules > Workflow plans (`skillflow.py`, `contracts.py`)` (similarity 0.254): | Id | Rule | Severity | Source | |---|---|---|---| | WF6 | Nothing reads a step that may be skipped, unless the reader has the same condition | error | Report |…
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Description Optimization` (similarity 0.547): ## Description Optimization  The description field in SKILL.md frontmatter is the primary mechanism that determines whether Claude invokes a skill. After creating or improving a skill, offer to optimize the description f…
  - `Shorthand rules > Validation rules > Every SKILL.md (`frontmatter.py`)` (similarity 0.543): | Id | Rule | Severity | Source | |---|---|---|---| | SK04 | `description` is at most 1,024 characters | error | Spec |…
  - `skillflow/v1 spec > skillflow/v1 plan format > Step` (similarity 0.324): | Field | Required | Type | Meaning | |---|---|---|---| | `effect` | yes | enum | `read` (changes nothing), `write` (local files), `external` (sends, publishes, calls outside services) |…
- **Answer:** A skill’s description can be at most 1,024 characters.

### Middle

- **Question:** What does progressive disclosure mean for skills?
- **Score:** 100%
- **Reference answer:** Skills load in levels: the name and description are always in context, the SKILL.md body loads when the skill triggers, and bundled resources such as references, scripts and assets load only when needed.
- **Retrieved chunks:**
  - `Research report > Engineering Reliable Agent Skills and Workflow Skills > 3. Anatomy of a reliable SKILL.md > 3.4 Length and progressive disclosure` (similarity 0.547): ### 3.4 Length and progressive disclosure The standard recommends the full body below 5,000 tokens and SKILL.md below 500 lines. Metadata loads first, the body when activated, and resources as needed. These are context-b…
  - `Shorthand rules > Validation rules > Workflow plans (`skillflow.py`, `contracts.py`)` (similarity 0.28): | Id | Rule | Severity | Source | |---|---|---|---| | WF6 | Nothing reads a step that may be skipped, unless the reader has the same condition | error | Report |…
  - `Research report > Engineering Reliable Agent Skills and Workflow Skills > 4. Annotated real skill examples > 4.4 skill-creator — eval-driven authoring as a skill` (similarity 0.467): ### 4.4 skill-creator — eval-driven authoring as a skill Adoption: 455.0K displayed installs, rank 211. License: Apache-2.0, locally verified. [S4, S5, S14]  Excerpt: “Generalize from the feedback.” [S4]  Why it works: i…
  - `skillflow/v1 spec > skillflow/v1 plan format > Step` (similarity 0.387): | Field | Required | Type | Meaning | |---|---|---|---| | `effect` | yes | enum | `read` (changes nothing), `write` (local files), `external` (sends, publishes, calls outside services) |…
- **Answer:** Progressive disclosure means loading a skill’s metadata first, its body when activated, and linked resources only when they’re needed.

### Lowest

- **Question:** Which licence does Anthropic's skill-creator skill use?
- **Score:** 100%
- **Reference answer:** Apache License 2.0.
- **Retrieved chunks:**
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Creating a skill` (similarity 0.662): ## Creating a skill…
  - `Shorthand rules > Validation rules > Workflow plans (`skillflow.py`, `contracts.py`)` (similarity 0.223): | Id | Rule | Severity | Source | |---|---|---|---| | WF6 | Nothing reads a step that may be skipped, unless the reader has the same condition | error | Report |…
  - `Anthropic skill-creator (Apache-2.0)` (similarity 0.661): --- name: skill-creator description: Create new skills, modify and improve existing skills, and measure skill performance. Use when users want to create a skill from scratch, edit, or optimize an existing skill, run eval…
  - `skillflow/v1 spec > skillflow/v1 plan format > Step` (similarity 0.281): | Field | Required | Type | Meaning | |---|---|---|---| | `effect` | yes | enum | `read` (changes nothing), `write` (local files), `external` (sends, publishes, calls outside services) |…
- **Answer:** Anthropic’s skill-creator uses the Apache-2.0 licence.

