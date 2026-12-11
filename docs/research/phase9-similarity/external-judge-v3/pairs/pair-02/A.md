=== SKILL.md ===
---
name: research-write-audit-publish
description: >-
  Research a topic, write an SEO-focused blog post, audit it, and publish it to
  WordPress only if the audit passes. Use when the user wants a researched,
  SEO-audited blog post published to WordPress. Not for standalone research,
  writing, or SEO audits without WordPress publishing.
metadata:
  workflow-profile: skillflow/v1
---

# Research, Write, Audit, Publish

This workflow researches a topic, writes and audits a blog post, then returns either the WordPress publication result after a passing audit or the audit notes if it fails.

## How to run

Treat the YAML plan below as the execution plan, not an example.
1. Check that `topic` is present; ask for it if missing. `target_keywords`, `audience`, and `preview_only` are optional.
2. Check that every skill in the plan is available. Load each installed skill's current SKILL.md and verify that it accepts the planned input keys and exposes the referenced output fields. The supplied descriptions alone do not define a field contract; if a contract is absent or incompatible, stop and report what needs to be clarified rather than guessing or silently remapping fields.
3. Run steps in the listed order. Before each step, say which step and skill you are starting. Load that skill's SKILL.md and pass only the inputs in `with`.
4. After each step, verify its `done_when`. Do not start a step until all of its `needs` succeeded.
5. Skip a step whose `when` condition is false. In particular, never start WordPress when the audit failed or its pass/fail result is unclear. Treat a missing, malformed, or ambiguous pass signal as a failed audit.
6. Before WordPress, show the exact formatted post, destination/site if known, and intended action, then wait for the user's explicit approval. If `preview_only` is true, show the exact preview and do not publish.
7. Before publishing, check whether the same post has already been published (compare title and substantially identical content). If so, do not publish it again; return the existing post details. Use preview mode to show exactly what would be published. Do not retry a publish automatically; if its result is uncertain, reconcile its status before any further action.
8. On failure, follow `on_error`. Never invent research, audit results, or publishing evidence. If the audit fails, stop and return its notes without formatting or publishing through WordPress.
9. Finish with the requested result: on audit failure, return the audit notes; on audit pass, return the WordPress preview or verifiable publication details. Include a short log with each step's status and evidence. If publishing is approved and succeeds, include the published post URL or identifier.

## Plan

```yaml
schema_version: skillflow/v1
id: research-write-audit-publish
inputs:
  topic:
    type: string
    required: true
    description: Topic the blog post should cover.
  target_keywords:
    type: array
    required: false
    default: []
    description: Optional target SEO keywords.
  audience:
    type: string
    required: false
    default: General readers
    description: Intended readership for the post.
  preview_only:
    type: boolean
    required: false
    default: false
    description: When true, prepare and show the WordPress formatting preview without publishing.
steps:
  - id: research
    skill: deep-research
    goal: Gather reliable, relevant findings and sources for the topic.
    with:
      topic: {$ref: "inputs#/topic"}
    effect: read
    done_when: The research result contains a relevant summary and a list of verifiable sources.
    on_error: stop
  - id: draft
    skill: seo-content-writer
    goal: Write a complete SEO-focused blog post using the research, audience, and target keywords.
    needs: [research]
    with:
      topic: {$ref: "inputs#/topic"}
      research: {$ref: "steps/research/output#/research_summary"}
      sources: {$ref: "steps/research/output#/sources"}
      target_keywords: {$ref: "inputs#/target_keywords"}
      audience: {$ref: "inputs#/audience"}
    effect: read
    done_when: The result contains a complete blog post draft with a title and body, informed by the research and target keywords.
    on_error: stop
  - id: audit
    skill: seo-audit
    goal: Audit the complete draft and return an explicit pass/fail decision with actionable notes.
    needs: [draft]
    with:
      draft: {$ref: "steps/draft/output#/draft"}
      target_keywords: {$ref: "inputs#/target_keywords"}
    effect: read
    done_when: The audit result contains an explicit boolean passed decision and notes; only passed=true is a pass.
    on_error: stop
  - id: publish
    skill: wordpress
    goal: Format the audited draft and publish it only after an explicit passing audit; show a non-publishing preview when requested.
    needs: [audit]
    when:
      eq: [{$ref: "steps/audit/output#/passed"}, true]
    with:
      draft: {$ref: "steps/draft/output#/draft"}
      audit_notes: {$ref: "steps/audit/output#/notes"}
      preview_only: {$ref: "inputs#/preview_only"}
    effect: external
    approval: true
    done_when: The WordPress result is either an exact preview explicitly stating no publication occurred, or verifiable publication details including a post identifier or URL.
    on_error: stop
outputs:
  published_post_or_audit_notes: {$ref: "steps/audit/output#"}
```

## Final result selection

The always-available plan output carries the audit result so a failed audit can return its notes. If `passed` is false or unclear, return those notes and stop; do not start the WordPress step. If `passed` is true, the final response is the WordPress step's preview or publication result, not just the audit output. When the WordPress step succeeds, combine its result with the audit decision and the short execution log. Never describe a preview as a published post.

## Skills used

- `deep-research`: gather reliable facts and sources about the requested topic.
- `seo-content-writer`: write an SEO-conscious post from the research, audience, and target keywords.
- `seo-audit`: return a pass/fail decision and actionable notes for the draft.
- `wordpress`: format and, only after a passing audit and explicit approval, preview or publish the post.
