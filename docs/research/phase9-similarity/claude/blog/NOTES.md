# Author notes (choices made instead of asking the user)

- Skill name `blog`, matching the required folder name (skill-creator: folder name = skill name).
- Single SKILL.md, no scripts/references: the skill only orchestrates four existing skills, so there is no deterministic code or large reference material worth bundling.
- Pass criteria: use seo-audit's own verdict/threshold if it gives one; otherwise pass = no critical/high issues and score >= 80/100. Ambiguous or failed audit = fail (fail closed).
- No auto-fix-and-retry loop on failure: the user asked to get the audit notes back instead of publishing.
- Default publish status `publish` (user asked to publish); `draft` if the user says draft/review/schedule.
- Only the topic is required; keyword, audience, length, category/tags are inferred and listed in the final report instead of asked.
- Stage outputs saved as files in `blog-<topic-slug>/` (research.md, post.md, audit.md) so each step uses the previous step's real output and the user can inspect them.
- Thin research stops the pipeline before writing.
- Skipped per instructions: test cases, evals, benchmark, description optimization, packaging.
