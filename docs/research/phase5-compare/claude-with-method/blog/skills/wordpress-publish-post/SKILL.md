---
name: wordpress-publish-post
description: >-
  Creates a blog post on the user's WordPress site through its REST API or a
  connected WordPress tool, skipping it if a post with the same slug already
  exists, with a preview mode. Use when a formatted post must be published or
  saved as a draft on WordPress, including being called as the publish step
  of blog-seo-publish.
---

# WordPress Publish Post

Takes formatted post fields and creates one WordPress post, or reports that it already exists.

## Input

- `post` (object, required): `title`, `slug`, `excerpt`, `content_html` from wordpress-post-formatter. If any is empty, stop and say which.
- `status` (string, optional): `publish` or `draft`. Default `publish`. Any other value: stop and ask.
- `preview` (boolean, optional): if true, do steps 1 to 3 and publish nothing. Default false.

## Procedure

1. Find the site connection: a connected WordPress MCP tool, or a site URL plus application password already set in the environment (for example `WP_URL`, `WP_USER`, `WP_APP_PASSWORD`). If there is none, stop and say what is missing.
2. Check for an existing post: `GET {site}/wp-json/wp/v2/posts?slug=<slug>&status=any`. If one exists, return `result: already_exists` with its id and link, and do not create another.
3. Show the exact request: site, endpoint, title, slug, status, excerpt and the first 300 characters of the content. If `preview` is true, return `result: preview` and stop here.
4. Create the post: `POST {site}/wp-json/wp/v2/posts` with `title`, `slug`, `status`, `excerpt`, `content`.
5. Check the response has an `id` and `link`. Return them.

## Rules

- Never ask for passwords or tokens in chat; use only the connection the environment already has, because chat logs are not a safe place for credentials.
- Create at most one post per run and do not retry a failed create automatically: the first attempt may have succeeded, and step 2 on the next run will find it.

## Output

Return exactly these fields:

- `result` (string): `created`, `already_exists` or `preview`.
- `post_id` (number or null): the WordPress post id; null in preview.
- `post_url` (string or null): the post link; null in preview.

## Example

Input: `post: {title: "How to Start Composting at Home", slug: "how-to-start-composting-at-home", ...}`, `status: publish`, `preview: false`
Output: `result: created`, `post_id: 1842`, `post_url: "https://example.com/how-to-start-composting-at-home/"`
