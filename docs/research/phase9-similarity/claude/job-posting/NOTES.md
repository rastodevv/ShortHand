# Notes: choices made instead of asking the user

skill-creator says to interview the user. No user was available, so these choices were made:

1. **Name:** `job-posting-bias-check`.
2. **Trigger scope:** any job posting, JD, careers-page copy, or recruiting ad the user wants checked or made more inclusive, even without the word "bias". Also when a hiring manager asks why a posting draws few applicants from a group.
3. **Categories covered:** gender, age, disability, race/national origin/language, culture fit and jargon, credential inflation, family status, religion, socioeconomic signals. Structural gaps (no salary range, no accommodation statement) are reported separately, not as findings.
4. **Output format:** Markdown report with a summary, a findings table (original quote, issue, severity, rewrite), other suggestions, and the full revised posting by default.
5. **Severity:** three levels (High / Medium / Low). High means likely unlawful or openly discriminatory in many jurisdictions.
6. **Genuine requirements:** kept, but rephrased as the task instead of a body or background trait. Rewrites never change pay, duties, or seniority.
7. **Legal stance:** jurisdiction-neutral, no statute citations, and a pointer to HR or legal for high-severity items. This is not legal advice.
8. **Language:** English postings only; the term lists are English.
9. **No scripts:** the check needs judgment about context, so a word-list script would over-flag. The term catalog lives in `references/bias-categories.md` and is loaded on demand to keep SKILL.md short.
10. **No test cases:** the comparison study asked to skip skill-creator's test, benchmark, and description-optimization loop, so there is no `evals/` folder.
