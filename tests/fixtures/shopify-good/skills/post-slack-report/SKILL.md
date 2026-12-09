---
name: post-slack-report
description: >-
  Posts a prepared message with one image attachment to a Slack channel,
  skipping the post if a message with the same marker is already there.
  Use when a finished report must be shared in Slack, including when called
  as the post step of weekly-shopify-sales-slack.
---

# Post Slack Report

Takes a channel, message text, image path and marker, and posts them once to Slack (or only previews the post).

## Input

- `channel` (string, required): channel name such as `#sales`. Strip the `#` when the Slack tool wants a bare name.
- `message` (string, required): the exact text to post. Post it unchanged.
- `chart_path` (string, required): PNG to attach. If the file is missing, stop.
- `marker` (string, required): unique tag for this report, already present in `message`.
- `preview` (boolean, optional, default false): when true, show what would be posted and stop without posting.

## Procedure

1. Find a Slack connection the environment already has (a Slack MCP server or connector, or the `slack-automation` skill's Rube MCP tools). If none is connected, stop and say Slack needs to be connected. Never ask for a token in chat.
2. Resolve `channel` to a channel id. If it cannot be found (for example a private channel the app was not invited to), stop and say so.
3. Search the channel's messages from the last 14 days for `marker`. If one exists, return `status: skipped_duplicate` with its permalink and stop. This keeps a rerun from posting twice.
4. If `preview` is true, show the channel, the full message and the chart path, return `status: preview`, and stop.
5. Upload `chart_path` to the channel with `message` as the initial comment (one post). If the tool cannot attach a file to a message, post `message` first, then upload the file as a reply in its thread.
6. Return the permalink of the posted message. If the post call fails, stop and report the error; do not retry, because the first attempt may have gone through.

## Rules

- This is the only step that changes anything outside the computer. The workflow asks for approval before it runs.
- Post to the given channel only, never to a DM or a different channel as a fallback.

## Output

Return exactly these fields:

- `status` (string): `posted`, `skipped_duplicate` or `preview`.
- `permalink` (string): link to the Slack message, or `""` for `preview`.

## Example

Input: `channel: "#sales"`, `message: "*Top 10 products...*\n..._ref: weekly-top-products:2026-W49_"`, `chart_path: .../2026-W49.png`, `marker: "weekly-top-products:2026-W49"`, `preview: false`
Output: `{"status": "posted", "permalink": "https://acme.slack.com/archives/C0123/p1733500000000100"}`
