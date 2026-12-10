# RAGAS evaluation of Shorthand's RAG

12 questions from `tests/fixtures/rag/questions.json`, answered by `gpt-6-luna` from the top-4 chunks in pgvector (`text-embedding-3-small`), judged by RAGAS 0.4 with `gpt-6-luna`. Estimated cost: $0.0222.

| Metric | Score | What it measures |
|---|---|---|
| Context Precision | **70%** | Were the retrieved chunks relevant, and ranked first? |
| Context Recall | **79%** | Did retrieval find everything the reference answer needs? |
| Answer Relevancy | **60%** | Does the answer address the question? |
| Faithfulness | **96%** | Is every claim in the answer supported by the chunks? |
| Groundedness (extra) | **92%** | How well is the answer grounded in the chunks (NVIDIA metric)? |

## Per question

| # | Question | Context Precision | Context Recall | Answer Relevancy | Faithfulness | Groundedness (extra) |
|---|---|---|---|---|---|---|
| q1 | What is the maximum length of a skill's description? | 0% | 0% | 0% | 100% | 100% |
| q2 | Which characters are allowed in a skill's name? | 0% | 0% | 74% | 100% | 100% |
| q3 | Why must an external workflow step never retry automatically? | 100% | 100% | 53% | 100% | 100% |
| q4 | How long should the body of a SKILL.md be? | 81% | 100% | 95% | 50% | 100% |
| q5 | In a skillflow/v1 plan, how does a step use the output of another step? | 58% | 100% | 73% | 100% | 100% |
| q6 | What should an external sub-skill do so it is safe to run twice? | 83% | 100% | 28% | 100% | 100% |
| q7 | What does progressive disclosure mean for skills? | 83% | 100% | 71% | 100% | 100% |
| q8 | Where should information about when to use a skill go? | 100% | 100% | 87% | 100% | 100% |
| q9 | How does the approved Slack posting skill avoid posting the same weekly report twice? | 100% | 100% | 39% | 100% | 100% |
| q10 | What does on_error: pause mean in a skillflow/v1 step? | 92% | 100% | 75% | 100% | 100% |
| q11 | How should you test whether a skill's description triggers correctly? | 42% | 50% | 27% | 100% | 0% |
| q12 | Which licence does Anthropic's skill-creator skill use? | 100% | 100% | 96% | 100% | 100% |

## Context Precision: 3 examples (highest, middle, lowest)

### Highest

- **Question:** Why must an external workflow step never retry automatically?
- **Score:** 100%
- **Reference answer:** Because a retry could perform the action twice, for example posting or publishing twice, so external steps need approval and must not use on_error: retry (WF4).
- **Retrieved chunks:**
  - `Research report > Engineering Reliable Agent Skills and Workflow Skills > 6. Recommended workflow YAML profile: skillflow/v1 > 6.4 State machine, retries, approvals, and failure handling` (similarity 0.479): ### 6.4 State machine, retries, approvals, and failure handling Proposed states: pending → ready → awaiting_approval/running → succeeded, skipped, failed, or blocked. Log run ID, workflow version/digest, step ID, attempt…
  - `Shorthand rules > Validation rules > Workflow plans (`skillflow.py`, `contracts.py`)` (similarity 0.502): | Id | Rule | Severity | Source | |---|---|---|---| | WF4 | External steps have `approval: true` and never retry | error | Report |…
  - `Research report > Engineering Reliable Agent Skills and Workflow Skills > 10. Three original few-shot templates > Template 3 — branching and approval: reviewed-delivery/SKILL.md` (similarity 0.336): ### Template 3 — branching and approval: reviewed-delivery/SKILL.md Original dependencies to implement: inspect-message accepts text:string and returns safe:boolean plus text:string; send-message accepts target:string an…
  - `Research report > Engineering Reliable Agent Skills and Workflow Skills > 8. Do / Don't checklists > Workflows` (similarity 0.454): ### Workflows |Do|Don't| |Declare dependencies and output interfaces. [S19, S20]|Assume prose order implies runtime scheduling. [S1, S22]| |Keep durable step status and artifact paths. [S16]|Rely entirely on a long conve…
- **Answer:** An external write may have succeeded even if its result is uncertain, so an automatic retry could duplicate the action; reconcile the outcome first.

### Middle

- **Question:** What does progressive disclosure mean for skills?
- **Score:** 83%
- **Reference answer:** Skills load in levels: the name and description are always in context, the SKILL.md body loads when the skill triggers, and bundled resources such as references, scripts and assets load only when needed.
- **Retrieved chunks:**
  - `Research report > Engineering Reliable Agent Skills and Workflow Skills > 3. Anatomy of a reliable SKILL.md > 3.4 Length and progressive disclosure` (similarity 0.547): ### 3.4 Length and progressive disclosure The standard recommends the full body below 5,000 tokens and SKILL.md below 500 lines. Metadata loads first, the body when activated, and resources as needed. These are context-b…
  - `Research report > Engineering Reliable Agent Skills and Workflow Skills > 4. Annotated real skill examples > 4.4 skill-creator — eval-driven authoring as a skill` (similarity 0.467): ### 4.4 skill-creator — eval-driven authoring as a skill Adoption: 455.0K displayed installs, rank 211. License: Apache-2.0, locally verified. [S4, S5, S14]  Excerpt: “Generalize from the feedback.” [S4]  Why it works: i…
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Creating a skill > Skill Writing Guide` (similarity 0.439): ### Skill Writing Guide  #### Anatomy of a Skill  ``` skill-name/ ├── SKILL.md (required) │   ├── YAML frontmatter (name, description required) │   └── Markdown instructions └── Bundled Resources (optional)     ├── scrip…
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Description Optimization > How skill triggering works` (similarity 0.449): ### How skill triggering works  Understanding the triggering mechanism helps design better eval queries. Skills appear in Claude's `available_skills` list with their name + description, and Claude decides whether to cons…
- **Answer:** Progressive disclosure means loading a skill’s metadata first, its instructions when activated, and bundled resources only as needed. This keeps context focused while providing clear pointers to relevant files.

### Lowest

- **Question:** Which characters are allowed in a skill's name?
- **Score:** 0%
- **Reference answer:** Lowercase letters, digits and single hyphens, 1 to 64 characters, not starting or ending with a hyphen, and the name must match its folder (SK03).
- **Retrieved chunks:**
  - `Skill writing method > How good skills are written (learned from real skills + the research report) > 1. The format: a folder, a SKILL.md, YAML only in the header` (similarity 0.467): ## 1. The format: a folder, a SKILL.md, YAML only in the header ``` my-skill/   SKILL.md          # required   references/       # optional: extra docs, read only when needed   scripts/          # optional: run, don't re…
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Creating a skill > Skill Writing Guide` (similarity 0.473): ### Skill Writing Guide  #### Anatomy of a Skill  ``` skill-name/ ├── SKILL.md (required) │   ├── YAML frontmatter (name, description required) │   └── Markdown instructions └── Bundled Resources (optional)     ├── scrip…
  - `Research report > Engineering Reliable Agent Skills and Workflow Skills > 9. Automatically checkable validation rules` (similarity 0.379): |ID / authority|Automatic check|Severity / basis| |SK01 Standard|Exact filename SKILL.md; opening/closing frontmatter delimiters; YAML map.|Error [S1, S34]| |SK03 Standard|name 1–64; allowed characters; no edge/consecuti…
  - `Shorthand rules > Validation rules > Every SKILL.md (`frontmatter.py`)` (similarity 0.503): | Id | Rule | Severity | Source | |---|---|---|---| | SK07 | Claude only (optional): no "anthropic" or "claude" in names, no XML tags | error, when switched on | Anthropic guide |…
- **Answer:** A skill’s name uses lowercase letters and hyphens, with no leading, trailing, or consecutive hyphens.


## Context Recall: 3 examples (highest, middle, lowest)

### Highest

- **Question:** Why must an external workflow step never retry automatically?
- **Score:** 100%
- **Reference answer:** Because a retry could perform the action twice, for example posting or publishing twice, so external steps need approval and must not use on_error: retry (WF4).
- **Retrieved chunks:**
  - `Research report > Engineering Reliable Agent Skills and Workflow Skills > 6. Recommended workflow YAML profile: skillflow/v1 > 6.4 State machine, retries, approvals, and failure handling` (similarity 0.479): ### 6.4 State machine, retries, approvals, and failure handling Proposed states: pending → ready → awaiting_approval/running → succeeded, skipped, failed, or blocked. Log run ID, workflow version/digest, step ID, attempt…
  - `Shorthand rules > Validation rules > Workflow plans (`skillflow.py`, `contracts.py`)` (similarity 0.502): | Id | Rule | Severity | Source | |---|---|---|---| | WF4 | External steps have `approval: true` and never retry | error | Report |…
  - `Research report > Engineering Reliable Agent Skills and Workflow Skills > 10. Three original few-shot templates > Template 3 — branching and approval: reviewed-delivery/SKILL.md` (similarity 0.336): ### Template 3 — branching and approval: reviewed-delivery/SKILL.md Original dependencies to implement: inspect-message accepts text:string and returns safe:boolean plus text:string; send-message accepts target:string an…
  - `Research report > Engineering Reliable Agent Skills and Workflow Skills > 8. Do / Don't checklists > Workflows` (similarity 0.454): ### Workflows |Do|Don't| |Declare dependencies and output interfaces. [S19, S20]|Assume prose order implies runtime scheduling. [S1, S22]| |Keep durable step status and artifact paths. [S16]|Rely entirely on a long conve…
- **Answer:** An external write may have succeeded even if its result is uncertain, so an automatic retry could duplicate the action; reconcile the outcome first.

### Middle

- **Question:** How does the approved Slack posting skill avoid posting the same weekly report twice?
- **Score:** 100%
- **Reference answer:** It adds a stable marker for the report period and searches the channel for an existing post with that marker before posting; if one exists it returns that post instead of posting again. It also offers a preview mode.
- **Retrieved chunks:**
  - `Approved example: weekly-shopify-sales-report/skills/post-slack-sales-report > Post Slack Sales Report > Procedure` (similarity 0.628): ## Procedure  1. Verify the Slack connection, destination, image file, and summary. Prepare a post with the summary, attached chart, and a stable marker such as `Shopify weekly report: <period_start> to <period_end>`. 2.…
  - `Approved example: weekly-shopify-sales-report/skills/post-slack-sales-report` (similarity 0.631): --- name: post-slack-sales-report description: >-   Previews or posts the weekly sales chart and summary to a Slack channel. Use   when called as the posting step of weekly-shopify-sales-report. ---…
  - `Approved example: weekly-shopify-sales-report/skills/post-slack-sales-report > Post Slack Sales Report > Rules` (similarity 0.668): ## Rules  - Never retry a failed post automatically or create duplicates on reruns. - Do not post to a different channel or alter the report content beyond formatting. - Never request credentials in chat; stop if the con…
  - `Approved example: weekly-shopify-sales-report/skills/post-slack-sales-report > Post Slack Sales Report` (similarity 0.616): # Post Slack Sales Report  Takes a chart, summary, report dates, channel, and preview setting; returns post status.…
- **Answer:** It searches the destination for the exact report-period marker before posting and returns the existing post’s identifier and status if found.

### Lowest

- **Question:** Which characters are allowed in a skill's name?
- **Score:** 0%
- **Reference answer:** Lowercase letters, digits and single hyphens, 1 to 64 characters, not starting or ending with a hyphen, and the name must match its folder (SK03).
- **Retrieved chunks:**
  - `Skill writing method > How good skills are written (learned from real skills + the research report) > 1. The format: a folder, a SKILL.md, YAML only in the header` (similarity 0.467): ## 1. The format: a folder, a SKILL.md, YAML only in the header ``` my-skill/   SKILL.md          # required   references/       # optional: extra docs, read only when needed   scripts/          # optional: run, don't re…
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Creating a skill > Skill Writing Guide` (similarity 0.473): ### Skill Writing Guide  #### Anatomy of a Skill  ``` skill-name/ ├── SKILL.md (required) │   ├── YAML frontmatter (name, description required) │   └── Markdown instructions └── Bundled Resources (optional)     ├── scrip…
  - `Research report > Engineering Reliable Agent Skills and Workflow Skills > 9. Automatically checkable validation rules` (similarity 0.379): |ID / authority|Automatic check|Severity / basis| |SK01 Standard|Exact filename SKILL.md; opening/closing frontmatter delimiters; YAML map.|Error [S1, S34]| |SK03 Standard|name 1–64; allowed characters; no edge/consecuti…
  - `Shorthand rules > Validation rules > Every SKILL.md (`frontmatter.py`)` (similarity 0.503): | Id | Rule | Severity | Source | |---|---|---|---| | SK07 | Claude only (optional): no "anthropic" or "claude" in names, no XML tags | error, when switched on | Anthropic guide |…
- **Answer:** A skill’s name uses lowercase letters and hyphens, with no leading, trailing, or consecutive hyphens.


## Answer Relevancy: 3 examples (highest, middle, lowest)

### Highest

- **Question:** Which licence does Anthropic's skill-creator skill use?
- **Score:** 96%
- **Reference answer:** Apache License 2.0.
- **Retrieved chunks:**
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Creating a skill > Write the SKILL.md` (similarity 0.586): ### Write the SKILL.md  Based on the user interview, fill in these components:  - **name**: Skill identifier - **description**: When to trigger, what it does. This is the primary triggering mechanism - include both what …
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator` (similarity 0.59): # Skill Creator  A skill for creating new skills and iteratively improving them.  At a high level, the process of creating a skill goes like this:  - Decide what you want the skill to do and roughly how it should do it -…
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Creating a skill` (similarity 0.662): ## Creating a skill…
  - `Anthropic skill-creator (Apache-2.0)` (similarity 0.661): --- name: skill-creator description: Create new skills, modify and improve existing skills, and measure skill performance. Use when users want to create a skill from scratch, edit, or optimize an existing skill, run eval…
- **Answer:** Anthropic’s skill-creator skill uses the Apache-2.0 licence.

### Middle

- **Question:** What does progressive disclosure mean for skills?
- **Score:** 71%
- **Reference answer:** Skills load in levels: the name and description are always in context, the SKILL.md body loads when the skill triggers, and bundled resources such as references, scripts and assets load only when needed.
- **Retrieved chunks:**
  - `Research report > Engineering Reliable Agent Skills and Workflow Skills > 3. Anatomy of a reliable SKILL.md > 3.4 Length and progressive disclosure` (similarity 0.547): ### 3.4 Length and progressive disclosure The standard recommends the full body below 5,000 tokens and SKILL.md below 500 lines. Metadata loads first, the body when activated, and resources as needed. These are context-b…
  - `Research report > Engineering Reliable Agent Skills and Workflow Skills > 4. Annotated real skill examples > 4.4 skill-creator — eval-driven authoring as a skill` (similarity 0.467): ### 4.4 skill-creator — eval-driven authoring as a skill Adoption: 455.0K displayed installs, rank 211. License: Apache-2.0, locally verified. [S4, S5, S14]  Excerpt: “Generalize from the feedback.” [S4]  Why it works: i…
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Creating a skill > Skill Writing Guide` (similarity 0.439): ### Skill Writing Guide  #### Anatomy of a Skill  ``` skill-name/ ├── SKILL.md (required) │   ├── YAML frontmatter (name, description required) │   └── Markdown instructions └── Bundled Resources (optional)     ├── scrip…
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Description Optimization > How skill triggering works` (similarity 0.449): ### How skill triggering works  Understanding the triggering mechanism helps design better eval queries. Skills appear in Claude's `available_skills` list with their name + description, and Claude decides whether to cons…
- **Answer:** Progressive disclosure means loading a skill’s metadata first, its instructions when activated, and bundled resources only as needed. This keeps context focused while providing clear pointers to relevant files.

### Lowest

- **Question:** What is the maximum length of a skill's description?
- **Score:** 0%
- **Reference answer:** A skill's description can be at most 1,024 characters (rule SK04 in the Agent Skills specification).
- **Retrieved chunks:**
  - `Research report > Engineering Reliable Agent Skills and Workflow Skills > 12. Disagreements, gaps, and remaining uncertainty > 12.2 Description tone and length recommendations differ` (similarity 0.517): ### 12.2 Description tone and length recommendations differ Anthropic's platform guide says “Always write in third person”; the official skill-creator itself uses direct trigger wording and recommends somewhat “pushy” de…
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Description Optimization` (similarity 0.547): ## Description Optimization  The description field in SKILL.md frontmatter is the primary mechanism that determines whether Claude invokes a skill. After creating or improving a skill, offer to optimize the description f…
  - `Skill writing method > How good skills are written (learned from real skills + the research report) > 2. The description is the trigger` (similarity 0.521): ## 2. The description is the trigger The agent reads only name + description to decide whether to load the skill. So it must say WHAT it does and WHEN to use it, in the words users really say. - find-skills: lists the ex…
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Creating a skill > Skill Writing Guide` (similarity 0.484): ### Skill Writing Guide  #### Anatomy of a Skill  ``` skill-name/ ├── SKILL.md (required) │   ├── YAML frontmatter (name, description required) │   └── Markdown instructions └── Bundled Resources (optional)     ├── scrip…
- **Answer:** I don’t know; the context does not specify a maximum description length.


## Faithfulness: 3 examples (highest, middle, lowest)

### Highest

- **Question:** What is the maximum length of a skill's description?
- **Score:** 100%
- **Reference answer:** A skill's description can be at most 1,024 characters (rule SK04 in the Agent Skills specification).
- **Retrieved chunks:**
  - `Research report > Engineering Reliable Agent Skills and Workflow Skills > 12. Disagreements, gaps, and remaining uncertainty > 12.2 Description tone and length recommendations differ` (similarity 0.517): ### 12.2 Description tone and length recommendations differ Anthropic's platform guide says “Always write in third person”; the official skill-creator itself uses direct trigger wording and recommends somewhat “pushy” de…
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Description Optimization` (similarity 0.547): ## Description Optimization  The description field in SKILL.md frontmatter is the primary mechanism that determines whether Claude invokes a skill. After creating or improving a skill, offer to optimize the description f…
  - `Skill writing method > How good skills are written (learned from real skills + the research report) > 2. The description is the trigger` (similarity 0.521): ## 2. The description is the trigger The agent reads only name + description to decide whether to load the skill. So it must say WHAT it does and WHEN to use it, in the words users really say. - find-skills: lists the ex…
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Creating a skill > Skill Writing Guide` (similarity 0.484): ### Skill Writing Guide  #### Anatomy of a Skill  ``` skill-name/ ├── SKILL.md (required) │   ├── YAML frontmatter (name, description required) │   └── Markdown instructions └── Bundled Resources (optional)     ├── scrip…
- **Answer:** I don’t know; the context does not specify a maximum description length.

### Middle

- **Question:** Where should information about when to use a skill go?
- **Score:** 100%
- **Reference answer:** In the description, not the body, because the description is what the agent sees when deciding whether to use the skill.
- **Retrieved chunks:**
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Creating a skill > Skill Writing Guide` (similarity 0.562): ### Skill Writing Guide  #### Anatomy of a Skill  ``` skill-name/ ├── SKILL.md (required) │   ├── YAML frontmatter (name, description required) │   └── Markdown instructions └── Bundled Resources (optional)     ├── scrip…
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Creating a skill > Write the SKILL.md` (similarity 0.57): ### Write the SKILL.md  Based on the user interview, fill in these components:  - **name**: Skill identifier - **description**: When to trigger, what it does. This is the primary triggering mechanism - include both what …
  - `Skill writing method > How good skills are written (learned from real skills + the research report) > 2. The description is the trigger` (similarity 0.578): ## 2. The description is the trigger The agent reads only name + description to decide whether to load the skill. So it must say WHAT it does and WHEN to use it, in the words users really say. - find-skills: lists the ex…
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Improving the skill > How to think about improvements` (similarity 0.458): ### How to think about improvements  1. **Generalize from the feedback.** The big picture thing that's happening here is that we're trying to create skills that can be used a million times (maybe literally, maybe even mo…
- **Answer:** Put all information about when to use a skill in its description, since that’s what triggers the skill.

### Lowest

- **Question:** How long should the body of a SKILL.md be?
- **Score:** 50%
- **Reference answer:** Keep the SKILL.md body under about 500 lines and roughly 5,000 tokens, moving extra detail into referenced files.
- **Retrieved chunks:**
  - `Research report > Engineering Reliable Agent Skills and Workflow Skills > 3. Anatomy of a reliable SKILL.md > 3.4 Length and progressive disclosure` (similarity 0.682): ### 3.4 Length and progressive disclosure The standard recommends the full body below 5,000 tokens and SKILL.md below 500 lines. Metadata loads first, the body when activated, and resources as needed. These are context-b…
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Creating a skill > Write the SKILL.md` (similarity 0.599): ### Write the SKILL.md  Based on the user interview, fill in these components:  - **name**: Skill identifier - **description**: When to trigger, what it does. This is the primary triggering mechanism - include both what …
  - `Anthropic skill-creator (Apache-2.0) > Skill Creator > Creating a skill > Skill Writing Guide` (similarity 0.597): ### Skill Writing Guide  #### Anatomy of a Skill  ``` skill-name/ ├── SKILL.md (required) │   ├── YAML frontmatter (name, description required) │   └── Markdown instructions └── Bundled Resources (optional)     ├── scrip…
  - `Skill writing method > How good skills are written (learned from real skills + the research report) > 4. Body template our generator should follow` (similarity 0.589): ## 4. Body template our generator should follow Purpose → Inputs (and what to do if missing) → Procedure (numbered) → Rules → Output format (exact) → Example (real input + output) → Verification → Resources. Keep it unde…
- **Answer:** Keep the SKILL.md body under 500 lines and roughly 5,000 tokens.

