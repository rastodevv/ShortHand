=== SKILL.md ===
---
name: release-notes
description: Turns a list of merged pull request titles into release notes written for end users, not developers. It drops internal-only changes, groups the rest under plain headings (New, Improved, Fixed, plus action-required items) and rewrites each one as a user-facing benefit. Use this skill whenever the user pastes or points to merged PRs, a PR list, a changelog dump, `git log --merges` output or conventional-commit titles and wants release notes, a "what's new" post, update notes, an app store "What's New" text or a customer-facing changelog, even if they don't say "release notes".
---

# Release notes from merged PR titles

PR titles are written by developers for reviewers: "fix(auth): handle null refresh token in SSO callback". End users want to know what changed for them: "Fixed an issue that could sign you out unexpectedly when using single sign-on." This skill does that translation, then drops what users can't see and groups the rest so the notes are quick to scan.

## Input

Expect one PR per line, in any of these shapes. Handle them all without asking the user to reformat:

- Plain titles: `Add dark mode toggle to settings`
- Conventional commits: `feat(editor): support markdown tables`
- With numbers, authors or labels: `#482 Fix crash on export (@sam) [bug]`
- Raw `git log` or `gh pr list` output

If the user also gives a product name, version, date or audience, use them. If not, use a generic heading (see Output) and keep going. Asking first slows the user down, and they can fill a placeholder in seconds.

## Workflow

### 1. Sort out what users can see

For each PR, decide whether an end user would notice the change. Leave out changes they would not notice, because they make the notes longer and hide the real changes:

- CI, build, release tooling, linting, formatting
- Tests, refactors, code moves, renames, type fixes
- Dependency bumps (`chore(deps): bump lodash`, Dependabot/Renovate titles), unless the title says it fixes a security issue or a bug users hit
- Internal docs, READMEs, contributor guides
- Reverted PRs, and the original PR they revert (they cancel out)
- Work on features that aren't released yet (feature flags, "WIP", "scaffold", "behind flag")

When you can't tell, keep the item and flag it (step 5) rather than silently dropping it. A missing feature in the notes costs more than one extra line the author deletes.

### 2. Merge related PRs

Several PRs often add up to one user-facing change ("Add CSV export", "Fix CSV export encoding", "Add CSV export button to toolbar"). Write that as one item. Users care about the result, not about how many PRs it took.

### 3. Group

Use these sections, in this order, and skip any that are empty:

1. **Action required**: breaking changes, removed features, changed defaults, required migrations or re-logins. Put these first because they can hurt a user who misses them. Signals: `!` in a conventional-commit type, `BREAKING`, "remove", "drop support", "deprecate", "rename" of a setting or option users see.
2. **New**: things users can do now that they could not do before (`feat`, "add", "introduce", "support").
3. **Improved**: existing things that work better: faster, clearer, easier (`perf`, "improve", "update", "redesign", visible `refactor`s).
4. **Fixed**: bugs users could have hit (`fix`, "resolve", "crash", "error", "broken").
5. **Security**: only if there are user-relevant security fixes. Keep these short and don't describe how the issue could be exploited.

Prefix tags are only hints. Classify by what the user experiences: a `fix:` that adds a missing option is really "New", and a `feat:` that only speeds up a page is "Improved".

Within a section, put the changes that affect the most users first.

### 4. Rewrite each item for end users

- **Lead with what the user can now do or no longer suffers**, not what the code does. "You can now export reports as CSV", not "Implemented CSV serializer".
- **Use the product's own words**, the names of screens, buttons and settings users see, never class names, endpoints, file paths, flags or ticket IDs.
- **Use plain verbs and second person.** "You can now…", "X now loads faster", "Fixed an issue where…". One sentence per item, two at most.
- **Fixes describe the symptom** the user saw ("the app could freeze when opening large files"), not the cause ("race condition in file loader").
- **Don't invent details.** A title only tells you so much. Don't make up numbers ("3x faster"), platforms or behaviour that the title doesn't support. If the title is too vague to rewrite truthfully, write a cautious version and flag it.
- **Leave out PR numbers, authors and labels** in the user-facing text. They mean nothing to end users.
- Keep the tone calm and factual. No marketing hype ("revolutionary", "blazing fast") and no apologies.

### 5. Show the author what you decided

After the notes, add a short section separated by a horizontal rule, clearly meant for the person publishing, not for users. It lets them check your judgement in seconds instead of re-reading every PR:

- **Left out (internal):** the PR titles you dropped, on one compact list.
- **Please check:** items where you guessed (vague titles, unclear audience, possible breaking change), each with the original title and the question.

Skip either list if it is empty. If the user asks for the notes only, leave the whole section out.

## Output

Default to Markdown in this shape:

```markdown
# What's new in [Product] [version]

[Optional one-sentence summary of the biggest change(s), only if there is a clear headline.]

## Action required
- ...

## New
- ...

## Improved
- ...

## Fixed
- ...

---

**For the author (not part of the notes)**

Left out (internal): ...
Please check: ...
```

Use the product name and version if known; otherwise write `# What's new` with no placeholders. Adapt the format when the user asks for something else: plain text for an app store "What's New" box (keep it short; app stores limit length), HTML, a Slack or email announcement, or a single flat list for very small releases (three items or fewer don't need headings).

If nothing in the list is user-facing, say so plainly and suggest a one-line note such as "Behind-the-scenes improvements to stability and performance", instead of padding the notes.

## Example

**Input:**

```
#812 feat(export): add CSV export for reports
#815 fix(export): wrong encoding for non-ASCII characters in CSV
#809 chore(deps): bump axios from 1.6.0 to 1.7.2
#811 fix: app crashes when opening a project with no tasks
#806 perf(dashboard): lazy-load charts
#804 ci: cache node_modules in GitHub Actions
#802 feat!: remove legacy v1 API tokens
#810 refactor(auth): extract session service
#807 Update onboarding copy
```

**Output:**

```markdown
# What's new

## Action required
- Legacy (v1) API tokens no longer work. If you use them in scripts or integrations, create a new token in your account settings.

## New
- You can now export reports as CSV files, including names and text in any language.

## Improved
- The dashboard opens faster, because charts now load as you scroll to them.
- Clearer wording in the getting-started steps for new accounts.

## Fixed
- Fixed a crash when opening a project that had no tasks.

---

**For the author (not part of the notes)**

Left out (internal): #809 bump axios, #804 CI caching, #810 extract session service

Please check:
- #802: I assumed tokens are replaced in account settings. Correct the location if it differs.
- #807: I assumed "onboarding copy" means the getting-started steps users see.
```

Note what happened: #812 and #815 became one item, the breaking change moved to the top in plain words with what to do, and the three internal PRs were left out of the notes but listed for the author.
