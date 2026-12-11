# Choices made instead of asking the user

- Name `meeting-report`, matching the folder name.
- Output: Markdown in the chat reply (no file), so it can be pasted into email or chat.
- Exactly the three requested sections; no "Next steps" or "Decisions" sections added.
- Title "Weekly report - week of <date>": meeting date from notes, else the current Monday.
- "Short" means one line per item and about 15 bullets at most.
- Owners shown only when the notes name them; nothing invented (dates, owners, causes).
- Unclear status goes to In progress; a blocked item appears only under Blockers.
- Empty section shows "- None reported."; unplaceable items listed in one line after the report.
- Report written in the language of the notes.
- No scripts, references or evals: the task is pure text transformation and the test loop was skipped by instruction.
