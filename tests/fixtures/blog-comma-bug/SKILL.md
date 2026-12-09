---
name: blog-seo-publish
description: >-
  Researches a topic, writes an SEO blog post, audits it, and publishes it to
  WordPress only if the audit passes; if the audit fails it stops and returns
  the audit notes instead. Use when the user wants a researched blog post
  written and published to their WordPress site with an SEO check first, or
  says things like "research X, write a post about it and put it on the blog
  if the SEO is good". Not for auditing an existing live site (use seo-audit
  alone), for writing a post without publishing (use seo-content-writer), or
  for WordPress theme or plugin development (use wordpress).
metadata:
  workflow-profile: skillflow/v1
---

# Blog Post: Research, Write, Audit, Publish

Turns a topic into a researched, SEO-checked blog post and publishes it to WordPress only when the audit passes; otherwise it returns the audit notes and publishes nothing.

## How to run

Treat the YAML plan below as the execution plan, not an example.
1. Check that every required input is present; ask for missing ones. `topic` is the only required input.
2. Check that every skill in the plan is available; stop and say which is missing. The three `seo-audit-gate`, `wordpress-post-formatter` and `wordpress-publish-post` skills are bundled under `skills/`.
3. Run steps in the listed order. Before each step, say which step and skill you are starting. Load that skill's SKILL.md and pass only the inputs in `with`.
4. After each step, check its `done_when`. Do not start a step until all of its `needs` succeeded.
5. Skip a step whose `when` condition is false; it produces no output. When the gate returns `passed: false`, `format` and `publish` are skipped: say "Audit failed, nothing was published" and give the user `audit_notes`.
6. Before any step with `approval: true`, show the exact action and data, and wait for the user's yes. For `publish` that means the site, title, slug, status and the first lines of the post body.
7. On failure, follow the step's `on_error`. Never invent a result to keep going; in particular, never write a score or a `passed` value the audit did not produce.
8. Finish with the `outputs`, plus a short log: each step, its status (ran, skipped, failed), and its evidence. If `publish` ran, include the post URL and id in the log.

Notes on the steps:
- `deep-research` calls the Gemini Deep Research API: it needs `GEMINI_API_KEY`, takes 2 to 10 minutes and costs a few dollars. Tell the user before starting it.
- `seo-audit` is written for whole sites. Here it audits one unpublished post, so the plan passes a `scope` that puts crawlability and technical categories out of scope; the skill then redistributes their weight, as its own rules say.
- The installed `wordpress` skill covers site development, not posting, so publishing goes through the bundled `wordpress-publish-post`.
- Set `preview: true` to run everything and see exactly what would be published, without publishing.

## Plan

```yaml
schema_version: skillflow/v1
id: blog-seo-publish
inputs:
  topic: {type: string, required: true, description: What the blog post is about}
  target_keyword: {type: string, required: false, description: Primary SEO keyword; if empty the writer picks one from the research}
  min_score: {type: number, required: false, default: 75, description: Lowest SEO Health Index that counts as a pass (75 is the start of the Good band)}
  post_status: {type: string, required: false, default: publish, description: WordPress status to create the post with, publish or draft}
  preview: {type: boolean, required: false, default: false, description: If true, show what would be published and publish nothing}
steps:
  - id: research
    skill: deep-research
    goal: Produce a cited research report on the topic to base the post on.
    with:
      query: {$ref: "inputs#/topic"}
      format: "1. Executive Summary\n2. Key Facts and Statistics\n3. Common Questions\n4. Sources"
    effect: read
    done_when: The research script exited with code 0 and the report has a Sources section with at least 3 links.
    on_error: pause
  - id: write
    skill: seo-content-writer
    goal: Write a full SEO blog post from the research report.
    needs: [research]
    with:
      topic: {$ref: "inputs#/topic"}
      target_keyword: {$ref: "inputs#/target_keyword"}
      research: {$ref: "steps/research/output#"}
    effect: read
    done_when: The content package has a full article with one H1 and at least two H2 sections, 3 to 5 title options, and a meta description of 150 to 160 characters.
    on_error: stop
  - id: audit
    skill: seo-audit
    goal: Audit the draft post for on-page and content SEO and score it.
    needs: [write]
    with:
      content: {$ref: "steps/write/output#"}
      target_keyword: {$ref: "inputs#/target_keyword"}
      scope: "Single unpublished blog post. In scope: On-Page Optimization and Content Quality & E-E-A-T. Out of scope: Crawlability & Indexation, Technical Foundations, Authority & Trust Signals."
    effect: read
    done_when: The audit report states an Overall Score out of 100, a Health Status band, and lists every finding with a Severity.
    on_error: stop
  - id: gate
    skill: seo-audit-gate
    goal: Decide pass or fail from the audit and collect the audit notes.
    needs: [audit]
    with:
      audit_report: {$ref: "steps/audit/output#"}
      min_score: {$ref: "inputs#/min_score"}
    effect: read
    done_when: Output has passed as true or false, a numeric score copied from the audit report, and non-empty audit_notes.
    on_error: stop
  - id: format
    skill: wordpress-post-formatter
    goal: Turn the approved content package into WordPress post fields.
    needs: [gate]
    when:
      eq: [{$ref: "steps/gate/output#/passed"}, true]
    with:
      content_package: {$ref: "steps/write/output#"}
    effect: read
    done_when: Output has a non-empty title, a lowercase hyphenated slug, an excerpt of at most 160 characters, and block HTML containing no H1.
    on_error: stop
  - id: publish
    skill: wordpress-publish-post
    goal: Create the post on the user's WordPress site, unless it already exists.
    needs: [format]
    when:
      eq: [{$ref: "steps/gate/output#/passed"}, true]
    with:
      post: {$ref: "steps/format/output#"}
      status: {$ref: "inputs#/post_status"}
      preview: {$ref: "inputs#/preview"}
    effect: external
    approval: true
    done_when: The WordPress API returned a post id and URL, or result is already_exists with the existing post's id, or result is preview.
    on_error: stop
outputs:
  passed: {$ref: "steps/gate/output#/passed"}
  score: {$ref: "steps/gate/output#/score"}
  audit_notes: {$ref: "steps/gate/output#/audit_notes"}
  article: {$ref: "steps/write/output#"}
```

`publish` has `approval: true` and `on_error: stop` because a published post is public at once, and a blind retry could create a duplicate. The post URL is not in `outputs` because `publish` may be skipped; it is reported in the run log instead.

## Skills used

- `deep-research`: researches the topic and returns a cited report.
- `seo-content-writer`: writes the post (article, title options, meta description, FAQ) from the research.
- `seo-audit`: scores the draft with its SEO Health Index and lists findings.
- `seo-audit-gate` (bundled): turns the audit into `passed`, `score` and `audit_notes`.
- `wordpress-post-formatter` (bundled): converts the post into WordPress title, slug, excerpt and block HTML.
- `wordpress-publish-post` (bundled): creates the post through the site's existing WordPress connection, skipping it if the slug already exists.
