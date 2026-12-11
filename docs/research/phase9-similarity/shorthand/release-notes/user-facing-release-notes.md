---
name: user-facing-release-notes
description: >-
  Turns merged pull request titles into clear, grouped release notes focused on user-visible outcomes. Use when a user provides a list of merged pull request titles and wants release notes for customers or end users.
---

# User-Facing Release Notes

This skill takes merged pull request titles and returns concise release notes grouped by user-facing theme or feature.

## Input

- `pr_titles` (array of strings, required): Titles of merged pull requests. If missing or empty, ask the user to provide them; do not invent changes.
- `release_label` (string, optional): Release name or version to use as the heading. Omit the heading if not provided.
- `product_context` (string, optional): Brief context to help interpret product terms or the audience. Use only to clarify the supplied titles, not to infer unlisted changes.

## Procedure

1. Read all titles and identify distinct user-visible changes. Ignore PR numbers, branch names, conventional-commit prefixes, and implementation details unless they are essential to a user's understanding.
2. Group related changes under a small number of plain-language headings, such as **New features**, **Improvements**, and **Fixes**. Use headings that fit the actual changes; omit empty groups.
3. Rewrite each item as a brief statement of what a user can now do, what works better, or what problem is fixed. Lead with the benefit or outcome, not the implementation.
4. Be conservative: use only facts supported by the titles and provided context. When a title is vague, keep the wording neutral and no more specific than the title allows; do not guess at benefits, affected plans, platforms, or availability.
5. Combine duplicates or closely related changes without losing distinct user outcomes. Exclude purely internal maintenance or refactoring when no user impact is stated. If all titles are internal or too vague to turn into trustworthy notes, say so in the notes rather than fabricate user-facing claims.
6. Return polished, scannable Markdown. Add the optional release label as a top-level heading, then use grouped headings and concise bullets. Do not add an introduction, conclusion, or claims not grounded in the inputs.

## Rules

- Address end users in plain language; avoid developer terminology, PR references, and implementation detail.
- Do not claim a change is faster, safer, available to everyone, or otherwise beneficial unless the input supports that claim.
- Preserve important qualifiers and limitations stated in the titles or context.
- Do not create notes for changes that are not represented by the supplied merged PR titles.

## Output

Return exactly these fields:

- `release_notes` (string): End-user-facing release notes in Markdown, grouped by theme or feature.

## Example

Input:

- `pr_titles`: ["Add dark mode setting", "Fix export failing for large reports", "Refactor report worker"]
- `release_label`: "April update"

Output:

- `release_notes`:
  ```markdown
  # April update

  ## New features
  - Choose dark mode in settings for a darker interface.

  ## Fixes
  - Export large reports without the export failing.
  ```