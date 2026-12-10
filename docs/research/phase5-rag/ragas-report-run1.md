# RAGAS evaluation of Shorthand's RAG

12 questions from `tests/fixtures/rag/questions.json`, answered by `gpt-6-luna` from the top-4 chunks in pgvector (`text-embedding-3-small`), judged by RAGAS 0.4 with `gpt-6-luna`. Estimated cost: $0.0244.

| Metric | Score | What it measures |
|---|---|---|
| Context Precision | **73%** | Were the retrieved chunks relevant, and ranked first? |
| Context Recall | **88%** | Did retrieval find everything the reference answer needs? |
| Answer Relevancy | **63%** | Does the answer address the question? |
| Faithfulness | **93%** | Is every claim in the answer supported by the chunks? |
| Groundedness (extra) | **96%** | How well is the answer grounded in the chunks (NVIDIA metric)? |

## Per question

| # | Question | Context Precision | Context Recall | Answer Relevancy | Faithfulness | Groundedness (extra) |
|---|---|---|---|---|---|---|
| q1 | What is the maximum length of a skill's description? | 0% | 0% | 0% | 100% | 100% |
| q2 | Which characters are allowed in a skill's name? | 100% | 100% | 78% | 100% | 100% |
| q3 | Why must an external workflow step never retry automatically? | 100% | 100% | 76% | 67% | 100% |
| q4 | How long should the body of a SKILL.md be? | 83% | 100% | 63% | 100% | 100% |
| q5 | In a skillflow/v1 plan, how does a step use the output of another step? | 25% | 100% | 68% | 100% | 100% |
| q6 | What should an external sub-skill do so it is safe to run twice? | 100% | 100% | 36% | 100% | 100% |
| q7 | What does progressive disclosure mean for skills? | 100% | 100% | 84% | 86% | 100% |
| q8 | Where should information about when to use a skill go? | 100% | 100% | 80% | 100% | 100% |
| q9 | How does the approved Slack posting skill avoid posting the same weekly report twice? | 33% | 100% | 48% | 100% | 100% |
| q10 | What does on_error: pause mean in a skillflow/v1 step? | 100% | 100% | 76% | 67% | 100% |
| q11 | How should you test whether a skill's description triggers correctly? | 33% | 50% | 50% | 100% | 50% |
| q12 | Which licence does Anthropic's skill-creator skill use? | 100% | 100% | 94% | 100% | 100% |

## Context Precision: 3 examples (highest, middle, lowest)

### Highest

- **Question:** Which characters are allowed in a skill's name?
- **Score:** 100%
- **Reference answer:** Lowercase letters, digits and single hyphens, 1 to 64 characters, not starting or ending with a hyphen, and the name must match its folder (SK03).
- **Retrieved chunks:**
  - `Shorthand rules > Validation rules > Every SKILL.md (`frontmatter.py`)` (similarity 0.523): ## Every SKILL.md (`frontmatter.py`)  | Id | Rule | Severity | Source | |---|---|---|---| | SK01 | Starts with a YAML header between two `---` lines, written as `key: value` fields | error | Spec | | SK02 | `name` and `d…
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Creating a skill > Write the SKILL.md` (similarity 0.481): ### Write the SKILL.md  Based on the user interview, fill in these components:  - **name**: Skill identifier - **description**: When to trigger, what it does. This is the primary triggering mechanism - include both what …
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Creating a skill > Skill Writing Guide` (similarity 0.473): ### Skill Writing Guide  #### Anatomy of a Skill  ``` skill-name/ ├── SKILL.md (required) │   ├── YAML frontmatter (name, description required) │   └── Markdown instructions └── Bundled Resources (optional)     ├── scrip…
  - `Skill writing method > How good skills are written (learned from real skills + the research report) > 1. The format: a folder, a SKILL.md, YAML only in the header` (similarity 0.467): ## 1. The format: a folder, a SKILL.md, YAML only in the header ``` my-skill/   SKILL.md          # required   references/       # optional: extra docs, read only when needed   scripts/          # optional: run, don't re…
- **Answer:** A skill name may contain lowercase letters, digits, and single hyphens. It must be 1–64 characters long and match the skill’s folder name.

### Middle

- **Question:** Which licence does Anthropic's skill-creator skill use?
- **Score:** 100%
- **Reference answer:** Apache License 2.0.
- **Retrieved chunks:**
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Creating a skill` (similarity 0.662): ## Creating a skill…
  - `Anthropic skill-creator (Apache-2.0)` (similarity 0.661): --- name: skill-creator description: Create new skills, modify and improve existing skills, and measure skill performance. Use when users want to create a skill from scratch, edit, or optimize an existing skill, run eval…
  - `Research report > Engineering Reliable Agent Skills and Workflow Skills > 2. Adoption rankings and source register > S5 — skill-creator license` (similarity 0.607): ### S5 — skill-creator license URL: https://raw.githubusercontent.com/anthropics/skills/main/skills/skill-creator/LICENSE.txt  Type: Local license. Popularity: N/A. Accessed/measured: 2026-12-09. License: Apache-2.0.…
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator` (similarity 0.59): # Skill Creator  A skill for creating new skills and iteratively improving them.  At a high level, the process of creating a skill goes like this:  - Decide what you want the skill to do and roughly how it should do it -…
- **Answer:** Anthropic’s skill-creator skill uses the Apache-2.0 license.

### Lowest

- **Question:** What is the maximum length of a skill's description?
- **Score:** 0%
- **Reference answer:** A skill's description can be at most 1,024 characters (rule SK04 in the Agent Skills specification).
- **Retrieved chunks:**
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Description Optimization` (similarity 0.547): ## Description Optimization  The description field in SKILL.md frontmatter is the primary mechanism that determines whether Claude invokes a skill. After creating or improving a skill, offer to optimize the description f…
  - `Skill writing method > How good skills are written (learned from real skills + the research report) > 2. The description is the trigger` (similarity 0.522): ## 2. The description is the trigger The agent reads only name + description to decide whether to load the skill. So it must say WHAT it does and WHEN to use it, in the words users really say. - find-skills: lists the ex…
  - `Research report > Engineering Reliable Agent Skills and Workflow Skills > 12. Disagreements, gaps, and remaining uncertainty > 12.2 Description tone and length recommendations differ` (similarity 0.517): ### 12.2 Description tone and length recommendations differ Anthropic's platform guide says “Always write in third person”; the official skill-creator itself uses direct trigger wording and recommends somewhat “pushy” de…
  - `Research report > Engineering Reliable Agent Skills and Workflow Skills > 3. Anatomy of a reliable SKILL.md > 3.4 Length and progressive disclosure` (similarity 0.512): ### 3.4 Length and progressive disclosure The standard recommends the full body below 5,000 tokens and SKILL.md below 500 lines. Metadata loads first, the body when activated, and resources as needed. These are context-b…
- **Answer:** I don’t know. The context explains the description’s role and writing guidance, but doesn’t state a maximum length.


## Context Recall: 3 examples (highest, middle, lowest)

### Highest

- **Question:** Which characters are allowed in a skill's name?
- **Score:** 100%
- **Reference answer:** Lowercase letters, digits and single hyphens, 1 to 64 characters, not starting or ending with a hyphen, and the name must match its folder (SK03).
- **Retrieved chunks:**
  - `Shorthand rules > Validation rules > Every SKILL.md (`frontmatter.py`)` (similarity 0.523): ## Every SKILL.md (`frontmatter.py`)  | Id | Rule | Severity | Source | |---|---|---|---| | SK01 | Starts with a YAML header between two `---` lines, written as `key: value` fields | error | Spec | | SK02 | `name` and `d…
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Creating a skill > Write the SKILL.md` (similarity 0.481): ### Write the SKILL.md  Based on the user interview, fill in these components:  - **name**: Skill identifier - **description**: When to trigger, what it does. This is the primary triggering mechanism - include both what …
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Creating a skill > Skill Writing Guide` (similarity 0.473): ### Skill Writing Guide  #### Anatomy of a Skill  ``` skill-name/ ├── SKILL.md (required) │   ├── YAML frontmatter (name, description required) │   └── Markdown instructions └── Bundled Resources (optional)     ├── scrip…
  - `Skill writing method > How good skills are written (learned from real skills + the research report) > 1. The format: a folder, a SKILL.md, YAML only in the header` (similarity 0.467): ## 1. The format: a folder, a SKILL.md, YAML only in the header ``` my-skill/   SKILL.md          # required   references/       # optional: extra docs, read only when needed   scripts/          # optional: run, don't re…
- **Answer:** A skill name may contain lowercase letters, digits, and single hyphens. It must be 1–64 characters long and match the skill’s folder name.

### Middle

- **Question:** Where should information about when to use a skill go?
- **Score:** 100%
- **Reference answer:** In the description, not the body, because the description is what the agent sees when deciding whether to use the skill.
- **Retrieved chunks:**
  - `Skill writing method > How good skills are written (learned from real skills + the research report) > 2. The description is the trigger` (similarity 0.578): ## 2. The description is the trigger The agent reads only name + description to decide whether to load the skill. So it must say WHAT it does and WHEN to use it, in the words users really say. - find-skills: lists the ex…
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Creating a skill > Write the SKILL.md` (similarity 0.57): ### Write the SKILL.md  Based on the user interview, fill in these components:  - **name**: Skill identifier - **description**: When to trigger, what it does. This is the primary triggering mechanism - include both what …
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Creating a skill > Skill Writing Guide` (similarity 0.562): ### Skill Writing Guide  #### Anatomy of a Skill  ``` skill-name/ ├── SKILL.md (required) │   ├── YAML frontmatter (name, description required) │   └── Markdown instructions └── Bundled Resources (optional)     ├── scrip…
  - `Skill writing method > How good skills are written (learned from real skills + the research report) > 6. Don'ts` (similarity 0.555): ## 6. Don'ts Vague descriptions; triggers hidden only in the body; giant manuals; unreferenced files; examples that break their own output format; claiming success without a check; copying text from a skill with a restri…
- **Answer:** Put all “when to use” information in the skill’s **description**. It’s the primary trigger the agent reads to decide whether to load the skill, so include what it does and the specific contexts or user phrases that should activate it.

### Lowest

- **Question:** What is the maximum length of a skill's description?
- **Score:** 0%
- **Reference answer:** A skill's description can be at most 1,024 characters (rule SK04 in the Agent Skills specification).
- **Retrieved chunks:**
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Description Optimization` (similarity 0.547): ## Description Optimization  The description field in SKILL.md frontmatter is the primary mechanism that determines whether Claude invokes a skill. After creating or improving a skill, offer to optimize the description f…
  - `Skill writing method > How good skills are written (learned from real skills + the research report) > 2. The description is the trigger` (similarity 0.522): ## 2. The description is the trigger The agent reads only name + description to decide whether to load the skill. So it must say WHAT it does and WHEN to use it, in the words users really say. - find-skills: lists the ex…
  - `Research report > Engineering Reliable Agent Skills and Workflow Skills > 12. Disagreements, gaps, and remaining uncertainty > 12.2 Description tone and length recommendations differ` (similarity 0.517): ### 12.2 Description tone and length recommendations differ Anthropic's platform guide says “Always write in third person”; the official skill-creator itself uses direct trigger wording and recommends somewhat “pushy” de…
  - `Research report > Engineering Reliable Agent Skills and Workflow Skills > 3. Anatomy of a reliable SKILL.md > 3.4 Length and progressive disclosure` (similarity 0.512): ### 3.4 Length and progressive disclosure The standard recommends the full body below 5,000 tokens and SKILL.md below 500 lines. Metadata loads first, the body when activated, and resources as needed. These are context-b…
- **Answer:** I don’t know. The context explains the description’s role and writing guidance, but doesn’t state a maximum length.


## Answer Relevancy: 3 examples (highest, middle, lowest)

### Highest

- **Question:** Which licence does Anthropic's skill-creator skill use?
- **Score:** 94%
- **Reference answer:** Apache License 2.0.
- **Retrieved chunks:**
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Creating a skill` (similarity 0.662): ## Creating a skill…
  - `Anthropic skill-creator (Apache-2.0)` (similarity 0.661): --- name: skill-creator description: Create new skills, modify and improve existing skills, and measure skill performance. Use when users want to create a skill from scratch, edit, or optimize an existing skill, run eval…
  - `Research report > Engineering Reliable Agent Skills and Workflow Skills > 2. Adoption rankings and source register > S5 — skill-creator license` (similarity 0.607): ### S5 — skill-creator license URL: https://raw.githubusercontent.com/anthropics/skills/main/skills/skill-creator/LICENSE.txt  Type: Local license. Popularity: N/A. Accessed/measured: 2026-12-09. License: Apache-2.0.…
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator` (similarity 0.59): # Skill Creator  A skill for creating new skills and iteratively improving them.  At a high level, the process of creating a skill goes like this:  - Decide what you want the skill to do and roughly how it should do it -…
- **Answer:** Anthropic’s skill-creator skill uses the Apache-2.0 license.

### Middle

- **Question:** In a skillflow/v1 plan, how does a step use the output of another step?
- **Score:** 68%
- **Reference answer:** Through a $ref binding such as steps/<id>/output#/<field>, and it may only reference earlier steps.
- **Retrieved chunks:**
  - `skillflow/v1 spec > skillflow/v1 plan format > Step` (similarity 0.654): ## Step  | Field | Required | Type | Meaning | |---|---|---|---| | `id` | yes | string | Unique, lowercase with hyphens | | `skill` | yes | string | Exact name of an available or bundled skill | | `goal` | yes | string |…
  - `skillflow/v1 spec > skillflow/v1 plan format > Top level` (similarity 0.617): ## Top level  | Field | Required | Type | Meaning | |---|---|---|---| | `schema_version` | yes | string | Always `skillflow/v1` | | `id` | yes | string | Same as the workflow's `name` | | `inputs` | yes | map | Values th…
  - `skillflow/v1 spec > skillflow/v1 plan format > Conditions` (similarity 0.589): ## Conditions  ```yaml when:   eq: [{$ref: "steps/check/output#/passed"}, true] ```  Only `eq: [a, b]` and `not: <condition>` exist. A skipped step has no output, so nothing may `$ref` it unless that reader has the same …
  - `skillflow/v1 spec > skillflow/v1 plan format > Rules a validator checks` (similarity 0.58): ## Rules a validator checks  1. YAML parses; `schema_version` is `skillflow/v1`; no unknown keys. 2. Step ids are unique. 3. Every `needs` id and `$ref` points to an input or an earlier step (this also rules out cycles).…
- **Answer:** A step uses another step’s output by placing a `$ref` object in its `with` map, such as `{$ref: "steps/check/output#/passed"}`. The referenced step must be earlier in the plan, and the output field must be listed in that skill’s Output section.

### Lowest

- **Question:** What is the maximum length of a skill's description?
- **Score:** 0%
- **Reference answer:** A skill's description can be at most 1,024 characters (rule SK04 in the Agent Skills specification).
- **Retrieved chunks:**
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Description Optimization` (similarity 0.547): ## Description Optimization  The description field in SKILL.md frontmatter is the primary mechanism that determines whether Claude invokes a skill. After creating or improving a skill, offer to optimize the description f…
  - `Skill writing method > How good skills are written (learned from real skills + the research report) > 2. The description is the trigger` (similarity 0.522): ## 2. The description is the trigger The agent reads only name + description to decide whether to load the skill. So it must say WHAT it does and WHEN to use it, in the words users really say. - find-skills: lists the ex…
  - `Research report > Engineering Reliable Agent Skills and Workflow Skills > 12. Disagreements, gaps, and remaining uncertainty > 12.2 Description tone and length recommendations differ` (similarity 0.517): ### 12.2 Description tone and length recommendations differ Anthropic's platform guide says “Always write in third person”; the official skill-creator itself uses direct trigger wording and recommends somewhat “pushy” de…
  - `Research report > Engineering Reliable Agent Skills and Workflow Skills > 3. Anatomy of a reliable SKILL.md > 3.4 Length and progressive disclosure` (similarity 0.512): ### 3.4 Length and progressive disclosure The standard recommends the full body below 5,000 tokens and SKILL.md below 500 lines. Metadata loads first, the body when activated, and resources as needed. These are context-b…
- **Answer:** I don’t know. The context explains the description’s role and writing guidance, but doesn’t state a maximum length.


## Faithfulness: 3 examples (highest, middle, lowest)

### Highest

- **Question:** What is the maximum length of a skill's description?
- **Score:** 100%
- **Reference answer:** A skill's description can be at most 1,024 characters (rule SK04 in the Agent Skills specification).
- **Retrieved chunks:**
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Description Optimization` (similarity 0.547): ## Description Optimization  The description field in SKILL.md frontmatter is the primary mechanism that determines whether Claude invokes a skill. After creating or improving a skill, offer to optimize the description f…
  - `Skill writing method > How good skills are written (learned from real skills + the research report) > 2. The description is the trigger` (similarity 0.522): ## 2. The description is the trigger The agent reads only name + description to decide whether to load the skill. So it must say WHAT it does and WHEN to use it, in the words users really say. - find-skills: lists the ex…
  - `Research report > Engineering Reliable Agent Skills and Workflow Skills > 12. Disagreements, gaps, and remaining uncertainty > 12.2 Description tone and length recommendations differ` (similarity 0.517): ### 12.2 Description tone and length recommendations differ Anthropic's platform guide says “Always write in third person”; the official skill-creator itself uses direct trigger wording and recommends somewhat “pushy” de…
  - `Research report > Engineering Reliable Agent Skills and Workflow Skills > 3. Anatomy of a reliable SKILL.md > 3.4 Length and progressive disclosure` (similarity 0.512): ### 3.4 Length and progressive disclosure The standard recommends the full body below 5,000 tokens and SKILL.md below 500 lines. Metadata loads first, the body when activated, and resources as needed. These are context-b…
- **Answer:** I don’t know. The context explains the description’s role and writing guidance, but doesn’t state a maximum length.

### Middle

- **Question:** How does the approved Slack posting skill avoid posting the same weekly report twice?
- **Score:** 100%
- **Reference answer:** It adds a stable marker for the report period and searches the channel for an existing post with that marker before posting; if one exists it returns that post instead of posting again. It also offers a preview mode.
- **Retrieved chunks:**
  - `Approved example: weekly-shopify-sales-report/skills/post-slack-sales-report > Post Slack Sales Report > Rules` (similarity 0.668): ## Rules  - Never retry a failed post automatically or create duplicates on reruns. - Do not post to a different channel or alter the report content beyond formatting. - Never request credentials in chat; stop if the con…
  - `Approved example: weekly-shopify-sales-report/skills/post-slack-sales-report` (similarity 0.631): --- name: post-slack-sales-report description: >-   Previews or posts the weekly sales chart and summary to a Slack channel. Use   when called as the posting step of weekly-shopify-sales-report. ---…
  - `Approved example: weekly-shopify-sales-report/skills/post-slack-sales-report > Post Slack Sales Report > Procedure` (similarity 0.628): ## Procedure  1. Verify the Slack connection, destination, image file, and summary. Prepare a post with the summary, attached chart, and a stable marker such as `Shopify weekly report: <period_start> to <period_end>`. 2.…
  - `Approved example: weekly-shopify-sales-report/skills/post-slack-sales-report > Post Slack Sales Report` (similarity 0.616): # Post Slack Sales Report  Takes a chart, summary, report dates, channel, and preview setting; returns post status.…
- **Answer:** It searches the destination channel for an existing post with the exact report-period marker, such as `Shopify weekly report: <period_start> to <period_end>`. If found, it returns that post’s identifier and status instead of posting again; it also never automatically retries failed posts.

### Lowest

- **Question:** What does on_error: pause mean in a skillflow/v1 step?
- **Score:** 67%
- **Reference answer:** The workflow pauses and asks the user, instead of stopping (the default) or retrying.
- **Retrieved chunks:**
  - `skillflow/v1 spec > skillflow/v1 plan format > Step` (similarity 0.513): ## Step  | Field | Required | Type | Meaning | |---|---|---|---| | `id` | yes | string | Unique, lowercase with hyphens | | `skill` | yes | string | Exact name of an available or bundled skill | | `goal` | yes | string |…
  - `Research report > Engineering Reliable Agent Skills and Workflow Skills > 6. Recommended workflow YAML profile: skillflow/v1 > 6.4 State machine, retries, approvals, and failure handling` (similarity 0.486): ### 6.4 State machine, retries, approvals, and failure handling Proposed states: pending → ready → awaiting_approval/running → succeeded, skipped, failed, or blocked. Log run ID, workflow version/digest, step ID, attempt…
  - `skillflow/v1 spec > skillflow/v1 plan format > Rules a validator checks` (similarity 0.452): ## Rules a validator checks  1. YAML parses; `schema_version` is `skillflow/v1`; no unknown keys. 2. Step ids are unique. 3. Every `needs` id and `$ref` points to an input or an earlier step (this also rules out cycles).…
  - `skillflow/v1 spec > skillflow/v1 plan format > Left out on purpose (from the report's full profile)` (similarity 0.433): ## Left out on purpose (from the report's full profile)  Per-skill JSON Schemas, a skills registry with paths and pins, parallel `dag` mode, timeouts, backoff, idempotency keys, and approval digests. They need a real run…
- **Answer:** `on_error: pause` persists the error and asks the user for missing information or intervention. It pauses the workflow rather than continuing past the failure.

