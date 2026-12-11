=== SKILL.md ===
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


=== references/bias-categories.md ===
# Bias categories for job postings

Each category lists why the pattern excludes people, example terms, and neutral alternatives. The term lists are illustrative, not exhaustive: look for the same pattern in other words. Context decides whether a term is a problem (see "Judgment rules" in SKILL.md).

## Contents
1. Gender
2. Age
3. Disability and ableist language
4. Race, ethnicity, national origin, and language
5. Culture fit, jargon, and insider language
6. Credentials and experience inflation
7. Family status, caregiving, and personal life
8. Religion
9. Socioeconomic and background signals
10. Structural issues

---

## 1. Gender

**Why:** Research on job ads (Gaucher, Friesen and Kay, 2011) found that ads heavy in masculine-coded words made women less likely to find the job appealing and feel they belong, without making men more interested. Gendered nouns and pronouns signal who the employer pictures in the role.

| Pattern | Examples | Neutral alternatives |
|---|---|---|
| Gendered titles | salesman, chairman, foreman, waitress, cameraman, craftsman | salesperson, chair, supervisor, server, camera operator, artisan |
| Gendered pronouns | "he will manage", "his team" | "you will manage", "your team", "they" |
| Group address | guys, manpower, man-hours | team, everyone, workforce, staff hours |
| Masculine-coded words (flag when clustered) | aggressive, dominant, competitive, fearless, ninja, rockstar, crush, decisive, assertive, headstrong, driven | proactive, effective, motivated, skilled, achieve, confident |
| Feminine-coded words (flag when clustered; less common in practice) | nurturing, sensitive, gentle, sympathetic | supportive, attentive, considerate |
| Explicit preference | "ideal for a woman", "female receptionist" | remove |

Tip: if the posting is lopsided, rebalance with words about collaboration, support, and learning rather than stripping every coded word.

## 2. Age

**Why:** Age requirements and proxies screen out older (and sometimes younger) applicants and are prohibited in many jurisdictions.

| Pattern | Examples | Neutral alternatives |
|---|---|---|
| Direct age | "aged 25-35", "young", "youthful", "mature" | remove |
| Generational proxies | digital native, millennial, Gen Z, "young and dynamic team" | comfortable with modern tools; dynamic team |
| Graduation proxies | recent graduate, "graduated within the last 3 years", class of 20XX | entry-level; 0-2 years of experience |
| Experience caps | "no more than 5 years of experience", overqualified | state the level: "mid-level (about 3-5 years)" as a guide, not a cap |
| Energy coding | high-energy, fresh, "keep up with a young team" | fast-paced environment, motivated |

## 3. Disability and ableist language

**Why:** Requirements describing how a body does a task, rather than the task itself, exclude people who could do the work with or without accommodation. Ableist idioms are casually hurtful.

| Pattern | Examples | Neutral alternatives |
|---|---|---|
| Body-specific requirements | must be able to stand/walk/see/hear, able-bodied, "must have a valid driver's license" when travel is incidental | describe the task: "move between job sites", "review visual designs", "travel to client sites (about 20% of time)" |
| Physical requirements not tied to the job | "lift 50 lb" for an office role | remove, or state the real task and frequency |
| Communication modality | "excellent verbal communication" when written is fine | "communicate clearly with clients" |
| Ableist idioms | crazy, insane, lame, blind spot, tone-deaf, "OCD about detail", sanity check | intense, unexpected, weak, gap, out of touch, detail-oriented, quick check |
| Health and fitness | "in good health", "no medical conditions" | remove |

Suggest adding an accommodation line if missing: "We provide reasonable accommodations throughout the hiring process. Contact [email] to request one."

## 4. Race, ethnicity, national origin, and language

**Why:** Language and origin requirements often act as proxies for national origin or race, and rarely match what the job needs.

| Pattern | Examples | Neutral alternatives |
|---|---|---|
| Native-speaker requirement | native English speaker, mother tongue, "no accent" | "fluent in English (written and spoken)"; specify the level the job actually needs |
| Origin or citizenship (when not legally required) | "locals only", "must be [nationality]", "US citizens only" when sponsorship is the real issue | "must be authorized to work in [country]"; "we are unable to sponsor visas for this role" |
| Appearance and hair | "professional appearance" used to police hairstyles, "clean-cut" | "follows the company dress code" or remove |
| Name or photo requests | "attach a photo", "full name and nationality" | remove |

## 5. Culture fit, jargon, and insider language

**Why:** Vague fit language lets interviewers hire people like themselves and tells outsiders they won't belong. Bro-culture and slang signal a narrow in-group.

| Pattern | Examples | Neutral alternatives |
|---|---|---|
| Fit | culture fit, "one of the guys", "beer-loving team", "work hard, play hard" | culture add; describe the values: "we value open feedback and ownership" |
| Hype jargon | rockstar, ninja, guru, wizard, hacker, crush it, 10x | skilled, expert, experienced, achieve |
| Insider acronyms and slang | unexplained internal tools or acronyms | spell out or describe |
| Extreme commitment | "work is your life", "always on", "hustle" | describe actual hours and on-call expectations |

## 6. Credentials and experience inflation

**Why:** Requiring degrees or specific pedigrees the work does not need screens out capable people, disproportionately from lower-income and underrepresented groups. People from underrepresented groups are also less likely to apply unless they meet every listed requirement, so long must-have lists cost applicants.

| Pattern | Examples | Neutral alternatives |
|---|---|---|
| Unneeded degree | "Bachelor's degree required" for skills-based work | "Bachelor's degree or equivalent practical experience" |
| Elite pedigree | "top-tier university", "Ivy League", "from a FAANG company" | describe the skill: "experience building large-scale distributed systems" |
| Inflated years | "10+ years of React" | describe the skill level and scope |
| Long must-have list | 15 required bullets | split into "Required" (3-6 items) and "Nice to have" |

## 7. Family status, caregiving, and personal life

**Why:** These exclude parents and caregivers (more often women) and can be unlawful.

| Pattern | Examples | Neutral alternatives |
|---|---|---|
| Availability absolutes | "available 24/7", "no family commitments", "free to relocate at any time" | state real expectations: "occasional evening work during launches" |
| Marital or family questions | marital status, number of children, pregnancy | remove |
| Unnecessary travel or hours | "frequent travel" when travel is rare | give the share: "travel about 10% of the time" |

## 8. Religion

**Why:** Unnecessary religious requirements or scheduling absolutes exclude people of particular faiths.

| Pattern | Examples | Neutral alternatives |
|---|---|---|
| Faith preference (outside genuinely religious employers) | "Christian values", "must share our faith" | describe the values directly, or remove |
| Absolute weekend or holiday availability | "must work every Saturday, no exceptions" | "schedule includes weekend shifts; we work with you on scheduling needs" |

## 9. Socioeconomic and background signals

**Why:** These filter out people by resources or past circumstances rather than ability.

| Pattern | Examples | Neutral alternatives |
|---|---|---|
| Unpaid or costly entry | "unpaid internship", "must own a car" when not needed, "bring your own laptop" | state pay; remove or provide equipment |
| Blanket background exclusions | "no criminal record" for roles where it isn't relevant | "a background check relevant to this role may be required" (and check local fair-chance laws) |
| Address or commute screens | "must live within 10 miles" | "role is based in [city], on-site 3 days a week" |
| Unexplained employment gaps | "no gaps in employment" | remove |

## 10. Structural issues (report under "Other suggestions", not as findings)

- No salary range (ranges improve applicant diversity and are legally required in some places).
- No equal-opportunity or accommodation statement.
- No mention of flexible or remote options when they exist.
- Very long posting where the real requirements are hard to find.
