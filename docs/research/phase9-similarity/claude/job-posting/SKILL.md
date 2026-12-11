---
name: job-posting-bias-check
description: Reviews a job posting, job ad, or job description for biased or exclusionary language (gendered wording, age signals, ableist requirements, culture-fit jargon, unnecessary credentials, nationality or language barriers, and similar) and gives a neutral rewrite for every problem found. Use this whenever the user shares or pastes a job posting, JD, role description, careers-page copy, or recruiting ad and asks to check it, review it, make it more inclusive, de-bias it, remove gendered language, or "make it appeal to more candidates", even if they never say the word "bias". Also use when a hiring manager asks why a posting gets few applicants from some group.
---

# Job posting bias check

Find wording in a job posting that could discourage qualified people from applying or signal that some groups are unwelcome, then offer a neutral rewrite for each finding. The goal is a posting that describes the real job and the real requirements, so the employer gets more qualified applicants and less legal risk.

## Workflow

1. **Get the text.** Use the posting the user pasted or the file they pointed to. If there is no posting, ask for it. Note any context they gave (country, industry, whether a requirement is genuinely needed).
2. **Read it once for meaning.** Understand what the job actually involves before flagging anything. A word is only a problem relative to the job: "lift 50 lb" is fine for a warehouse role and exclusionary for a desk role.
3. **Scan by category.** Go through the categories in `references/bias-categories.md`. Read that file the first time you run this skill in a session; it holds example terms, why each pattern excludes people, and neutral alternatives.
4. **Decide severity for each finding:**
   - **High**: likely unlawful or openly discriminatory in many jurisdictions (stated age ranges, "young", gender or nationality preferences, "native English speaker", "recent graduate" as a requirement, "must be able-bodied", photo or marital-status requests).
   - **Medium**: clearly skews who applies (stacks of masculine-coded words, "digital native", physical requirements not tied to the job, degree requirements the work does not need, "culture fit").
   - **Low**: mild or wording-level (single coded words, jargon, "guys", overly long must-have lists).
5. **Write a rewrite for every finding.** Keep the employer's actual meaning. If the original hides a real requirement, state the requirement directly instead of deleting it ("young and energetic" becomes "comfortable in a fast-paced environment"; "must have a driver's license" for an office role becomes "reliable way to travel to client sites" or is removed if travel is not needed).
6. **Report** using the format below.

## Judgment rules

- **Flag the pattern, explain the effect.** Say who the wording may put off and why, in one sentence. Users act on findings they understand.
- **Don't over-flag.** Ordinary words like "lead", "strong communicator", or "analytical" are not problems on their own. Gender-coded words matter mostly when they cluster or when the balance of the posting tilts heavily one way. A report full of trivial flags buries the real ones.
- **Respect genuine requirements.** If a requirement is a bona fide part of the job (a commercial license for a driver, lifting for a mover, fluency in a specific language for a translator), do not ask to remove it. Instead suggest phrasing it as the task ("regularly lifts boxes up to 25 kg") and, where it fits, add an accommodation line.
- **Don't change the job.** Rewrites fix wording, not pay, duties, or seniority. If you notice a missing salary range or missing accommodation statement, mention it once under "Other suggestions" rather than as a finding.
- **Not legal advice.** When a finding is high severity, you can say it may breach anti-discrimination law in many places, and suggest the user check with HR or legal for their jurisdiction. Do not cite specific statutes unless you are sure of them.
- **Quote exactly.** Each finding quotes the original text verbatim so the user can find it.

## Output format

Use this structure:

```markdown
# Job posting review: [job title]

**Summary:** [1-2 sentences: overall tone, number of findings by severity, the most important fix.]

## Findings

| # | Original text | Issue | Severity | Suggested rewrite |
|---|---------------|-------|----------|-------------------|
| 1 | "..." | [category]: [who it may exclude and why] | High | "..." |

## Other suggestions
- [Optional: missing salary range, missing accommodation or equal-opportunity statement, must-have list that could be split into required vs. nice-to-have.]

## Revised posting
[The full posting with every rewrite applied, original structure kept.]
```

Order findings by severity, then by position in the posting. Include the revised posting by default because it is what the user will copy; skip it only if the user asks for findings alone or the posting is very long and they asked for a quick check.

If the posting has no real problems, say so plainly, list any low-severity polish items, and skip the revised posting.

## Example

Input excerpt: "We're looking for a young, aggressive rockstar developer who is a digital native and a native English speaker. Must be a recent graduate."

| # | Original text | Issue | Severity | Suggested rewrite |
|---|---------------|-------|----------|-------------------|
| 1 | "young" | Age: excludes older applicants outright | High | remove; describe the work pace if that was the intent |
| 2 | "native English speaker" | National origin: excludes fluent non-native speakers | High | "fluent in written and spoken English" |
| 3 | "recent graduate" | Age: proxy for age | High | "0-2 years of professional experience" or remove |
| 4 | "digital native" | Age: implies a generation | Medium | "comfortable learning new software tools" |
| 5 | "aggressive" | Gender-coded (masculine): may discourage women | Low | "proactive" |
| 6 | "rockstar" | Jargon, masculine-coded: vague and off-putting | Low | "skilled" |
