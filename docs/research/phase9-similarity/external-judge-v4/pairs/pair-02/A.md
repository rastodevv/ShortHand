=== SKILL.md ===
---
name: research-write-audit-publish
description: >-
  Researches a topic, writes an SEO-focused blog post, audits it, and publishes
  it to WordPress only when the audit passes. Use when the user requests an
  SEO-audited blog post published to WordPress. Not for standalone research,
  writing, or auditing without a request to publish.
metadata:
  workflow-profile: skillflow/v1
---

# Research, Write, Audit, Publish

Research the requested topic, write a blog post, and audit it; return the published post only after a clear audit pass and user approval, otherwise return the audit notes without publishing.

## Steps in plain words

1. **research** (`deep-research`): Research the user's topic and provide reliable findings and sources. Give it the topic. Done when its result includes relevant findings and sources; use the installed skill's actual declared input and output contract, and do not invent missing research.
2. **draft** (`seo-content-writer`): Write a polished, SEO-focused blog post from the topic and research. Give it the topic, research result, and any target keywords and audience supplied. Done when it returns a complete post draft; use the installed skill's actual declared input and output contract.
3. **audit** (`seo-audit`): Audit the complete draft and return a clear pass/fail decision with notes. Give it the draft and any target keywords supplied. Done when its result contains an explicit pass/fail decision and audit notes. Only an explicit pass counts as passing; fail, missing, or ambiguous verdicts count as failure.
4. **publish** (`wordpress`): Only when the audit explicitly passes, format and publish the draft to WordPress. Give it the draft, audit result, and preview setting. Before publishing, show the exact post and target and wait for approval. In preview-only mode, show the formatted preview and do not publish. Done when it returns either that preview or verifiable publication details. If the audit fails or is unclear, skip this step and return the audit notes without publishing.

## How to run

Follow the steps above; the YAML plan below says the same thing in a form the rules can check. A `$ref` such as `steps/draft/output#/draft` means: take the `draft` field from the draft step's result.

1. Check that the required topic is present; ask for it if missing. Target keywords and audience are optional. Use the preview setting as described below.
2. Check that all four named installed skills are available; stop and say which is missing.
3. Before each step, say which step and skill you are starting. Load that installed skill's current SKILL.md and map the supplied content to its declared input contract. The pasted skill descriptions do not define exact input schemas or result field names; do not assume undocumented fields. If the skill's contract does not support the required operation or result, stop rather than fabricate data.
4. Run steps in order, passing only the inputs in `with`. Before audit, confirm the complete draft was returned. The audit result must give an explicit positive pass verdict and audit notes. An explicit fail, absent verdict, or unclear verdict is a fail; never infer a pass from a score or silence.
5. Run `publish` only when the audit's result has the explicit positive `passed: true` value. If the installed audit skill returns a differently shaped result, map it only when its own SKILL.md documents that representation; otherwise treat it as unclear and stop with the available audit notes.
6. Before the external WordPress action, show the exact formatted content and destination and wait for the user's approval. If approval is denied or unavailable, stop without publishing. On reruns, check WordPress for an existing post with the same title/content and avoid creating a duplicate; if the result of a previous publication is uncertain, reconcile it before taking any further action. The WordPress skill must support previewing the exact action without publishing; if it cannot, stop before external changes.
7. On any other step failure, stop and report what failed; never invent output. If audit fails, do not start WordPress and return the audit notes. The workflow's final response is the verifiable WordPress URL or identifier when published, or audit notes when blocked by the audit; the plan's always-available audit result is the fallback record, and the successful publish result must also be included in the final response. Add a short status log for each step.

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
    description: When true, show the formatted WordPress preview without publishing.
steps:
  - id: research
    skill: deep-research
    goal: Gather reliable findings and sources relevant to the requested topic.
    with:
      topic: {$ref: "inputs#/topic"}
    effect: read
    done_when: The result contains relevant research findings and sources, with no invented or unsupported findings.
    on_error: stop
  - id: draft
    skill: seo-content-writer
    goal: Write a complete SEO-focused blog post using the requested topic and research.
    needs: [research]
    with:
      topic: {$ref: "inputs#/topic"}
      research: {$ref: "steps/research/output#"}
      target_keywords: {$ref: "inputs#/target_keywords"}
      audience: {$ref: "inputs#/audience"}
    effect: read
    done_when: The result contains a complete blog post draft with a title and body, informed by the research and supplied SEO preferences.
    on_error: stop
  - id: audit
    skill: seo-audit
    goal: Audit the complete draft and provide an explicit pass/fail decision with audit notes.
    needs: [draft]
    with:
      draft: {$ref: "steps/draft/output#"}
      target_keywords: {$ref: "inputs#/target_keywords"}
    effect: read
    done_when: The result contains an explicit boolean passed verdict and audit notes. Only a true passed value counts; fail, absent, or unclear verdicts fail closed.
    on_error: stop
  - id: publish
    skill: wordpress
    goal: Check for an existing duplicate, then format and publish to WordPress only after an explicit audit pass and approval, or show an exact preview without publishing when preview_only is true.
    needs: [audit]
    when:
      eq: [{$ref: "steps/audit/output#/passed"}, true]
    with:
      draft: {$ref: "steps/draft/output#"}
      audit_result: {$ref: "steps/audit/output#"}
      preview_only: {$ref: "inputs#/preview_only"}
    effect: external
    approval: true
    done_when: The result confirms either an exact preview with no publication or a verified WordPress post with a post identifier or URL; an existing identical post is reported rather than duplicated.
    on_error: stop
outputs:
  published_post_or_audit_notes: {$ref: "steps/audit/output#"}
```

## Skills used

- `deep-research`: gather reliable findings and sources about the topic.
- `seo-content-writer`: turn the research into an SEO-focused blog post.
- `seo-audit`: report whether the draft passes SEO review and provide notes.
- `wordpress`: format and publish only after an audit pass and explicit approval, or provide a preview without publishing.
