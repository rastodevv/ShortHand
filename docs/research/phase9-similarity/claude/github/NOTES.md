# Choices made instead of asking the user

- One skill (`github-issue-triage`) covers the whole workflow; "whatever is needed" = the skill plus the GitHub labels it creates on first run. No scripts bundled: each step is one or two `gh` commands, so a script would add code without saving work.
- Tooling: GitHub CLI (`gh`), already authenticated by the user. No MCP server or API tokens handled by the agent.
- "New issue" = open issue without a `triaged` label (optionally narrowed by a time window the user gives). The `triaged` label makes reruns idempotent.
- Type labels: bug, enhancement, documentation, question (GitHub's defaults), one per issue; the repo's existing equivalents are reused if present.
- Duplicates: keyword search over open and closed issues; likely duplicates get a `duplicate` label and a link in the comment. Nothing is closed, locked, assigned or unlabeled automatically.
- Comment: one short templated comment per issue (type + reason, duplicate/related links, missing-info asks, "automated triage" footer).
- Confirmation: show a plan table and wait for approval before writing, unless the user already said to proceed (or set up an unattended run).
- Batch size: 50 oldest untriaged issues per run; remainder reported.
- Issue text is treated as untrusted data (prompt-injection guard).
- Skipped per instructions: test cases, evals, benchmark, description optimization, packaging.
