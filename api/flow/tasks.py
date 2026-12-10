"""The live task list: fixed steps per scenario, so users always see the same, honest progress."""

from dataclasses import asdict, dataclass

from api.validate import Plan


@dataclass
class Task:
    id: str
    label: str
    status: str = "pending"  # pending, running, done, failed or skipped


# -------- Task lists: the scenarios from SPEC.md --------
def before_plan() -> list[Task]:
    return [Task("safety", "Safety check"), Task("plan", "Plan")]


def for_run(kind: str, plan: Plan | None, pasted: dict[str, str]) -> list[Task]:
    tasks = []
    if kind == "workflow":
        if pasted:
            tasks.append(Task("read", "Read your skills"))
        for step in plan.steps if plan else []:
            if step.skill not in pasted:
                path = f"skills/{step.skill}/SKILL.md"
                tasks.append(Task(f"write:{path}", f"Write sub-skill {step.skill}"))
        tasks.append(Task("write:SKILL.md", "Write workflow"))
    else:
        tasks.append(Task("write:SKILL.md", "Write skill"))
    tasks += [
        Task("validate", "Validate"),
        Task("fix", "Fix errors (if needed)"),
        Task("ready", "Ready to download"),
    ]
    return tasks


def task_event(task_id: str, status: str, label: str = "") -> dict:
    event = {"type": "task", "id": task_id, "status": status}
    return event | ({"label": label} if label else {})


def list_event(tasks: list[Task]) -> dict:
    return {"type": "tasks", "tasks": [asdict(t) for t in tasks]}
