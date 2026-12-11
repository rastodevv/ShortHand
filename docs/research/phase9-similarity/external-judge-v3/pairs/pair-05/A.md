=== SKILL.md ===
---
name: pr-security-review
description: Reviews a pull request diff for security problems (leaked secrets and credentials, SQL/command/path injection, unsafe handling of user input, XSS, unsafe deserialization, missing auth checks, weak crypto) and returns a short list of findings, each with file and line. Use this whenever the user asks to security-review, audit, or "check for vulnerabilities" in a PR, diff, patch, branch, or set of changes, or pastes a diff and asks whether it is safe to merge, even if they don't say "security" outright but mention secrets, injection, sanitizing input, or "anything dangerous in here".
---

# PR security review

Review only what the pull request changes, find real security problems in it, and report them as a short list a reviewer can act on in a minute. The value of this skill is signal: one true finding with an exact location beats ten speculative warnings, because reviewers stop reading noisy reports.

## 1. Get the diff

Use whatever the user gave you, in this order:

1. A diff or patch pasted in the conversation, or a `.diff`/`.patch` file path.
2. A PR number or URL: `gh pr diff <number>` (if `gh` is available).
3. A branch: `git diff <base>...<branch>` (base defaults to `main`, then `master`).
4. Nothing specified: `git diff` plus `git diff --staged` in the current repo.

If none of these yields a diff, say so and ask for one rather than reviewing the whole repository. A whole-repo audit is a different, much larger job.

## 2. Work out line numbers

Report line numbers in the **new** version of the file, since that is where the reviewer will look and where PR comments attach. Compute them from each hunk header `@@ -a,b +c,d @@`: the first line of the hunk is line `c` of the new file; count `+` and ` ` (context) lines, skip `-` lines. Getting this wrong makes a finding useless, so recount for each finding rather than estimating. If the repo is available locally, confirm by reading the file at that line.

For a problem in a deleted line (for example, a removed auth check), cite the nearest new-file line and say the check was removed.

## 3. Review

Focus on added and modified lines. Read surrounding context (unchanged lines in the hunk, or the full file when available) to decide whether input is actually attacker-controlled and whether it is already validated, but do not report pre-existing problems in untouched code; they are out of scope for this PR.

Check for these, roughly in order of how often they matter:

- **Leaked secrets**: API keys, tokens, passwords, private keys, connection strings with credentials, `.env` files or key files added to the repo. Recognizable shapes include `AKIA...` (AWS), `ghp_`/`github_pat_` (GitHub), `sk-`/`sk_live_` (OpenAI, Stripe), `xox[bp]-` (Slack), `-----BEGIN ... PRIVATE KEY-----`, JWTs (`eyJ...`), and long high-entropy strings assigned to names like `secret`, `token`, `password`, `key`. Placeholders (`changeme`, `<your-key>`, `xxx`, values in clearly marked test fixtures) are not leaks; mention a fixture only if it looks like a real live key.
- **SQL / NoSQL injection**: queries built with string concatenation, f-strings, template literals, `format()`, or `+` using request data, instead of parameters or the ORM's safe API. Raw-query escape hatches (`raw()`, `execute()`, `$where`, `knex.raw`, `sequelize.query`) deserve a close look.
- **Command injection**: user input reaching `exec`, `system`, `popen`, `subprocess(..., shell=True)`, `child_process.exec`, backticks, `eval`, `Function()`.
- **Unsafe input handling**: missing validation at a trust boundary (request body, query, headers, file uploads, webhooks), path traversal (`../` reaching `open`, `readFile`, `send_file`), SSRF (user-supplied URLs fetched server-side), open redirects, mass assignment (binding whole request bodies to models), unbounded sizes.
- **XSS / output encoding**: `innerHTML`, `dangerouslySetInnerHTML`, `v-html`, `|safe`, `mark_safe`, disabled autoescaping, user data written into HTML or script without encoding.
- **Unsafe deserialization**: `pickle.loads`, `yaml.load` without SafeLoader, Java/PHP native deserialization, `Marshal.load` on untrusted data.
- **AuthN/AuthZ**: new endpoints without auth middleware, removed permission checks, object access by ID without an ownership check (IDOR), JWT verification disabled or `alg: none` accepted.
- **Crypto and transport**: MD5/SHA1 for passwords, hardcoded IVs or salts, `Math.random()` for tokens, `verify=False` / `rejectUnauthorized: false`, CORS `*` with credentials.
- **Sensitive data exposure**: secrets, tokens, or personal data written to logs or returned in error responses.

Anything else that is clearly a security bug counts too; the list guides attention, it is not a boundary.

Before reporting, ask of each candidate: can an attacker actually reach this with input they control, and is there no validation or safe API already handling it? If you cannot tell from the diff, you may still report it, but say what you could not confirm, and mark it Low confidence rather than inflating it.

## 4. Report

Keep it short. Sort by severity, highest first. Use this format:

```
## Security findings (N)

1. **[High] Hardcoded AWS secret key** — `src/config/aws.ts:14`
   `AWS_SECRET_ACCESS_KEY` is set to a literal key. Move it to an env var or secret manager and rotate the key, since it is now in git history.

2. **[High] SQL injection** — `api/users.py:42`
   `user_id` from the query string is interpolated into the SQL with an f-string. Use a parameterized query: `cursor.execute("... WHERE id = %s", (user_id,))`.

3. **[Medium] Path traversal** — `server/files.js:88-90`
   `req.params.name` is joined into a file path without normalizing or checking it stays under the uploads dir.
```

Rules for the list:

- One finding per distinct problem. If the same bug repeats in several places, list it once and give all locations (`a.py:10, a.py:31`).
- Each finding: severity, a short title, `path:line` (or `path:start-end`), then one or two sentences on why it is exploitable and the fix.
- Severity: **High** = directly exploitable or a live secret; **Medium** = exploitable under plausible conditions; **Low** = hardening or unconfirmed.
- Aim for at most about 10 findings. If there are more, keep the most severe and add one line saying how many lower-severity items were left out.
- Never repeat a full secret value in the report; show the variable name or the first few characters only, so the report itself does not leak it again.

If you find nothing, say so in one line (`No security findings in this diff.`) and, if useful, one line on what was in scope (for example, "Diff only touches docs and tests"). Do not pad an empty report with generic advice.

Do not post comments to the PR, push, or change code unless the user asks; this skill produces a report.
