---
name: research-to-wordpress
description: End-to-end blog pipeline. Researches a topic, writes an SEO blog post, runs an SEO audit, and publishes to WordPress only if the audit passes. If the audit fails, it stops and returns the audit notes instead of publishing. Use when the user asks to "research and publish a blog post", "write and post an article on X to WordPress", or wants a gated research → write → audit → publish workflow.
---

# Research → Write → SEO Audit → (gate) → WordPress

This skill chains four installed skills: `deep-research`, `seo-content-writer`, `seo-audit`, `wordpress`. It does no research, writing, auditing or publishing itself. Each step calls the named skill with the Skill tool and passes the previous step's output forward.

## Inputs

Collect these before step 1. Ask only for the topic if it is missing. Everything else has a default.

| Input | Default |
|---|---|
| `topic` (required) | none |
| `primary_keyword` | derived from the topic in step 1 |
| `audience` | general readers interested in the topic |
| `word_count` | 1200-1800 |
| `publish_status` | `publish` (use `draft` if the user says draft) |
| `category` / `tags` | chosen by the `wordpress` skill from the post content |

## Workflow

Run the steps in order. Do not skip or reorder them. Keep every step's output in the conversation, because later steps and the final report use it.

### Step 1: Research (`deep-research`)

Invoke `deep-research` with the topic and audience. Ask it for:
- key facts, statistics and claims, each with a source URL
- the main subtopics and questions readers ask
- a suggested primary keyword and 3-8 secondary keywords

Output: a **research brief**. If research returns nothing usable (no sources), stop and tell the user. Do not write a post without sources.

### Step 2: Write (`seo-content-writer`)

Invoke `seo-content-writer` with the research brief, the primary and secondary keywords, the audience and the word count. Require it to return:
- the post body in Markdown (one H1, H2/H3 structure)
- an SEO title (≤ 60 characters)
- a meta description (≤ 160 characters)
- a URL slug
- inline citations or a sources section drawn only from the research brief

Output: the **draft post**. Do not add facts that are not in the research brief.

### Step 3: Audit (`seo-audit`)

Invoke `seo-audit` on the draft post as content, not a live URL: the post is not published yet. Pass the body, title, meta description, slug and primary keyword. Ask for:
- an overall score (0-100), if the skill produces one
- a list of issues, each tagged `critical`, `warning` or `info`

Output: the **audit report**.

### Step 4: Gate (decide pass or fail)

The audit **passes** only if all of these hold:
1. There are zero `critical` issues.
2. The score is ≥ 80, if a score was given.
3. The title, meta description and slug all exist and are within the length limits above.

Anything else is a **fail**. If the audit output is ambiguous or missing, treat it as a fail. Never publish on an unclear result.

- **Fail**: go to step 5b. Do not call `wordpress`. Do not auto-rewrite and re-audit unless the user asks.
- **Pass**: go to step 5a.

### Step 5a: Format and publish (`wordpress`), on pass only

Invoke `wordpress` to:
1. Convert the Markdown body to WordPress blocks (Gutenberg) or HTML, whichever the skill supports.
2. Set the title, slug, meta description (via the site's SEO plugin field if the skill supports one), category and tags.
3. Create the post with `publish_status`.

Publish once. If the call fails, report the error and do not retry in a loop.

Then report to the user:
```
PUBLISHED
Title: <title>
URL: <post URL returned by wordpress>
Status: <publish|draft>
Audit score: <score or "n/a">  |  Warnings: <count>
Remaining warnings/info: <bulleted list, if any>
```

### Step 5b: Stop and report, on fail only

Do not publish. Return:
```
NOT PUBLISHED: SEO audit failed
Audit score: <score or "n/a">
Failed gate checks: <which of the 3 gate rules failed>

Critical issues:
- <issue> → <suggested fix>
Warnings:
- <issue> → <suggested fix>

The draft (title, meta description, slug, body) is below so you can fix it and re-run.
<draft post>
```

## Rules

- Never call `wordpress` unless step 4 returned a pass.
- Each skill is called exactly once per run (`wordpress` zero times on fail).
- If any skill is unavailable or errors, stop at that step and report what finished and what did not.
