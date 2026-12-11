# Choices made instead of asking the user

skill-creator says to interview the user. No user was available, so these were decided here:

- **Name**: `pr-security-review` (folder name `pr-security` was fixed by the task).
- **Input**: pasted diff or patch file first, then PR number via `gh pr diff`, then branch vs `main`/`master`, then the working tree's uncommitted changes. If there is no diff, ask for one rather than auditing the whole repo.
- **Scope**: only added or changed lines are reported; context is read only to judge whether input is attacker-controlled. Pre-existing issues are out of scope.
- **Line numbers**: new-file line numbers from hunk headers, because that is where reviewers and PR comments look. Removed checks are cited at the nearest new line.
- **Categories**: leaked secrets, SQL/NoSQL injection, command injection, unsafe input handling (validation, path traversal, SSRF, open redirect, mass assignment), XSS, unsafe deserialization, auth/authz, weak crypto/TLS, sensitive data in logs. The list guides attention but does not limit it.
- **"Short list"**: severity-sorted, High/Medium/Low, about 10 findings max, duplicates merged, 1-2 sentences each including the fix. An empty result is a single line.
- **Secrets in output**: the report never repeats a full secret value.
- **Side effects**: report only; no PR comments, pushes or code edits unless asked.
- **Bundled files**: none. The checklist fits in SKILL.md (~90 lines), so a references/ file or scripts would add loading cost without benefit. A regex secret scanner script was considered and skipped: the model recognizes key shapes from the listed prefixes, and a script would need per-platform upkeep.
- **Tests/evals**: skipped per the study rules (no test runs, no description optimization, no packaging).
