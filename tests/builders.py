"""Small builders for test inputs: valid by default, so each test changes one thing."""

import copy

import yaml


# -------- Skills: a valid SKILL.md with Input and Output sections --------
def skill(
    name="demo-skill",
    description="Does a thing. Use when the user asks for it.",
    inputs=(),
    outputs=(),
    body_extra="",
    header_extra="",
):
    lines = ["---", f"name: {name}", f"description: {description}"]
    if header_extra:
        lines.append(header_extra)
    lines += ["---", "", f"# {name}", "", "## Input", ""]
    lines += [f"- `{field}` (string, required)" for field in inputs]
    lines += ["", "## Output", ""] + [f"- `{field}` (string)" for field in outputs]
    return "\n".join(lines) + "\n" + body_extra


# -------- Workflows: a valid two-step plan (read, then an approved external send) --------
BASE_PLAN = {
    "schema_version": "skillflow/v1",
    "id": "demo-flow",
    "inputs": {"notes": {"type": "string", "required": True}},
    "steps": [
        {
            "id": "clean",
            "skill": "cleaner",
            "goal": "Clean the notes.",
            "with": {"notes": {"$ref": "inputs#/notes"}},
            "effect": "read",
            "done_when": "Notes are grouped by project.",
        },
        {
            "id": "send",
            "skill": "sender",
            "goal": "Send the cleaned notes.",
            "needs": ["clean"],
            "with": {"text": {"$ref": "steps/clean/output#/notes"}},
            "effect": "external",
            "approval": True,
            "done_when": "The send tool returned a message id.",
        },
    ],
    "outputs": {"message_id": {"$ref": "steps/send/output#/message_id"}},
}

SAFE_SENDER = (
    "Before sending, skip it if the marker shows it was already sent. Supports preview mode."
)


def plan():
    return copy.deepcopy(BASE_PLAN)


def workflow(plan_dict=None, name="demo-flow"):
    plan_yaml = yaml.safe_dump(plan_dict or plan(), sort_keys=False)
    header = f"---\nname: {name}\ndescription: Cleans and sends notes. Use when asked to.\n---\n"
    return f"{header}\n# Demo flow\n\n```yaml\n{plan_yaml}```\n"


def subskills():
    return {
        "cleaner": skill("cleaner", inputs=["notes"], outputs=["notes"]),
        "sender": skill("sender", inputs=["text"], outputs=["message_id"], body_extra=SAFE_SENDER),
    }
