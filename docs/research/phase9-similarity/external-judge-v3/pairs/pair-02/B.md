=== SKILL.md ===
---
name: blog
description: End-to-end blog pipeline that chains the installed deep-research, seo-content-writer, seo-audit and wordpress skills - research a topic, write the post, SEO-audit it, and publish to WordPress only if the audit passes; on a failed audit it stops and returns the audit notes instead. Use this whenever the user wants a blog post researched-and-published, says things like "write and publish a post about X", "research X and put it on my blog", "turn this topic into a WordPress article", or asks for a blog post that should go live on their site, even if they don't mention SEO or the audit step.
---

# Blog: research -> write -> audit -> publish

This skill is an orchestrator. It does not do research, writing, auditing or publishing itself; it runs four skills the user already has installed, in order, and enforces one rule between them: **nothing reaches WordPress unless the SEO audit passed.**

```
deep-research -> seo-content-writer -> seo-audit --pass--> wordpress (format + publish)
                                                \--fail--> stop, return audit notes
```

The audit gate is the whole point. The user wants to trust that anything that went live was checked, and that a weak post never slips through. So when in doubt, treat the audit as failed and stop; an unpublished draft costs the user a few minutes, a bad live post costs them more.

## Inputs

Only the **topic** is required. If the user also gave any of these, pass them through; otherwise infer a sensible value and say what you chose in the final report rather than stopping to ask:

- target keyword (default: the most natural search phrase for the topic, taken from the research)
- audience and tone (default: informed general readers, plain and practical)
- length (default: about 1,200-1,800 words)
- WordPress category, tags, publish status (default status: `publish`, because the user asked for publishing; use `draft` if they say draft/review/schedule)

## Working folder

Keep every stage's output as a file in a folder named `blog-<topic-slug>/` in the current working directory, so the user can inspect or reuse any stage and so each skill reads the previous stage's real output rather than a paraphrase:

- `research.md` - findings with sources
- `post.md` - the draft, including title, meta description, slug and target keyword at the top
- `audit.md` - the full audit result and your pass/fail decision with the reason

## Step 1 - Research

Invoke the `deep-research` skill on the topic. Ask it for the facts, data points, common questions and angles a blog post on this topic needs, with source links. Save the result to `research.md`.

If the research comes back thin (few credible sources, or the topic is too vague to research), stop here and tell the user what is missing; writing a post on weak research only produces a post that fails the audit or, worse, passes it while being wrong.

## Step 2 - Write

Invoke the `seo-content-writer` skill with the topic, the target keyword, audience, length, and `research.md` as its source material. Tell it to stay within the research (no invented statistics or quotes) and to cite sources where it uses them. Save the draft to `post.md` with this header block so later steps have the metadata in one place:

```
Title: ...
Slug: ...
Meta description: ...
Target keyword: ...
---
<post body in Markdown>
```

## Step 3 - Audit (the gate)

Invoke the `seo-audit` skill on `post.md` (the content and its metadata, not a live URL; the post is not published yet). Save its full output to `audit.md`.

Then decide pass or fail:

- If the audit gives its own verdict or score threshold, use it.
- Otherwise: **pass** only if there are no critical or high-severity issues, and the overall score (if any) is at least 80/100 or the audit's equivalent "good" band.
- If the result is ambiguous, unparseable, or the audit could not run, that is a **fail**. Don't publish on a guess.

Write the decision and a one-line reason at the bottom of `audit.md`.

Do not fix the post and re-audit on your own. The user asked to be handed the notes on a failure, which means they want to make that call; silently rewriting until it passes would hide exactly the information they asked for.

## Step 4a - Audit failed: stop

Do not call the `wordpress` skill. Reply to the user with:

1. `Audit failed - post not published.`
2. The score/verdict and the reason it failed.
3. The audit notes, grouped by severity (critical/high first), each with the audit's suggested fix. Keep the audit's own wording; don't soften or drop items.
4. Where the files are (`post.md`, `audit.md`) and a short offer: fix the issues and re-run from step 3, or publish anyway if they explicitly say so.

## Step 4b - Audit passed: format and publish

Invoke the `wordpress` skill to:

1. Convert `post.md` to WordPress-ready content (Gutenberg blocks or the HTML the site expects): headings, lists, links and images preserved; the header block becomes post fields, not body text.
2. Set title, slug, excerpt/meta description (and the SEO plugin's focus keyword field if the site has one), category and tags.
3. Create the post with the chosen status.

Publish the exact content that passed the audit. If formatting forces a content change (e.g. a section removed), that content was not audited, so tell the user rather than publishing it silently.

If the WordPress step fails (auth, connection, plugin error), report the error and the local file paths; do not retry with different credentials or settings the user hasn't given you.

## Final report

On success, reply with:

```
Published: <title>
URL: <post URL> (status: <publish|draft>)
Audit: passed (<score or verdict>)
Target keyword: <keyword>
Files: blog-<slug>/research.md, post.md, audit.md
Choices I made: <any defaults you inferred, one line each>
```
