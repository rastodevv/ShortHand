---
name: job-posting-bias-review
description: >-
  Reviews job-posting text for potentially biased or exclusionary wording and suggests neutral, job-relevant rewrites. Use when a user wants an employment ad checked for inclusive language without changing its legitimate requirements.
---

# Job Posting Bias Review

Take a job posting as input and return specific language concerns with neutral rewrites that preserve the intended, job-relevant meaning.

## Input

- `job_posting` (string, required): The text to review. If missing or empty, ask the user to provide it; do not fabricate a review.
- `context` (string, optional): Role-specific information that clarifies genuine requirements, such as essential duties, schedule, or qualifications. Use only to interpret wording; do not assume unstated facts.

## Procedure

1. Read the entire posting, including headings, requirements, benefits, and application instructions.
2. Look for wording that could unnecessarily signal preference for or exclusion of people based on protected or personal traits, or that relies on stereotypes or vague cultural fit. Consider, among other things, gender- or age-coded terms, disability-related assumptions, nationality or native-language requirements, class-coded proxies, unnecessarily rigid degree/years-of-experience requirements, and physical or schedule demands not clearly tied to the work.
3. Flag only specific wording for which there is a plausible concern in context. Quote the smallest useful excerpt and explain the possible effect without claiming the author intended discrimination.
4. Suggest a concise neutral rewrite for each concern. Preserve the legitimate skill, duty, qualification, or availability requirement; use observable, job-related criteria where possible. If context is insufficient, state the assumption or offer a conditional rewrite rather than inventing a requirement.
5. Do not treat every energetic or informal phrase as biased by default. Do not infer a person's identity, intent, or legal compliance from the wording.
6. If no wording merits a flag, return an empty `issues` list and say so in `overall_note`.

## Rules

- Review language, not the employer's motives or the legality of the posting. Do not give legal conclusions.
- Do not remove a genuine essential function or qualification solely to make wording sound inclusive; clarify it in neutral, specific terms instead.
- Distinguish a possible exclusionary signal from a definite one. Keep explanations proportionate and avoid asserting that a phrase harms or excludes everyone in a group.
- Make rewrites faithful to the posting. Do not add pay, benefits, flexibility, accommodations, or other promises not supplied by the user.
- Do not rewrite the entire posting unless asked; focus on each identified concern.

## Output

Return exactly these fields:

- `issues` (array of objects): One item per concern, with `excerpt` (string, exact wording from the posting), `concern` (string, why it may be biased or exclusionary in context), and `neutral_rewrite` (string, a meaning-preserving alternative).
- `overall_note` (string): A brief overall assessment, including when no issues were found. This is a language review, not a legal assessment.

## Example

Input: `job_posting`: "We're looking for a young, energetic rockstar. Must be a native English speaker and have 10 years of experience with a tool released 3 years ago."

Output:

{
  "issues": [
    {
      "excerpt": "young, energetic rockstar",
      "concern": "‘Young’ can signal an age preference, while ‘rockstar’ is vague and does not describe job-related performance.",
      "neutral_rewrite": "Motivated professional who can [name the role-specific outcomes or responsibilities]."
    },
    {
      "excerpt": "Must be a native English speaker",
      "concern": "Native-speaker status is not the same as job-relevant communication ability and can unnecessarily signal a nationality or language-background preference.",
      "neutral_rewrite": "Able to communicate in English at the level needed for [specific job tasks]."
    },
    {
      "excerpt": "10 years of experience with a tool released 3 years ago",
      "concern": "The stated duration appears inconsistent with the tool's release date and may screen out qualified applicants without measuring the needed skill.",
      "neutral_rewrite": "Demonstrated proficiency with [tool], such as through relevant projects or work experience."
    }
  ],
  "overall_note": "These are wording concerns only; confirm the role's actual requirements before adopting the rewrites."
}