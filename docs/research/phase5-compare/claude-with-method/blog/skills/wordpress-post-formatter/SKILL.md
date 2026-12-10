---
name: wordpress-post-formatter
description: >-
  Converts a blog post content package into WordPress post fields: title,
  slug, excerpt and Gutenberg block HTML. Use when a written article must be
  prepared for posting to WordPress, including being called as the format
  step of blog-seo-publish.
---

# WordPress Post Formatter

Takes a content package from seo-content-writer and returns the fields a WordPress post needs.

## Input

- `content_package` (string, required): the writer's output: article in markdown, title options, meta description, and optional FAQ. If there is no article body, stop and say so.

## Procedure

1. Pick `title`: the article's H1 if present, else the first title option.
2. Make `slug` from the title: lowercase, ASCII letters, digits and hyphens only, at most 60 characters, no stop-word-only slug.
3. Set `excerpt` to the meta description, trimmed to 160 characters at a word boundary.
4. Convert the article body to block HTML: drop the H1 (WordPress shows the title), wrap each paragraph in `<!-- wp:paragraph --><p>...</p><!-- /wp:paragraph -->`, each H2/H3 in `wp:heading` blocks, and lists in `wp:list` blocks. Keep links and their anchor text.
5. If the package has an FAQ, append it as H2 "Frequently Asked Questions" with an H3 per question.

## Rules

- Do not rewrite or shorten the text; the audit approved these words.
- This skill only formats; it never calls WordPress.

## Output

Return exactly these fields:

- `title` (string): post title.
- `slug` (string): URL slug.
- `excerpt` (string): meta description, at most 160 characters.
- `content_html` (string): the post body as Gutenberg block HTML, without the H1.

## Example

Input: article starting "# How to Start Composting at Home" with meta description "Learn how to start composting at home in 5 easy steps..."
Output: `title: "How to Start Composting at Home"`, `slug: "how-to-start-composting-at-home"`, `excerpt: "Learn how to start composting at home in 5 easy steps..."`, `content_html: "<!-- wp:paragraph --><p>Composting turns...</p><!-- /wp:paragraph -->..."`
