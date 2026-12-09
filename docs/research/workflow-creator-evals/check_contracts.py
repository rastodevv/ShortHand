"""Check that a workflow plan's $refs and `with` keys match its bundled sub-skills' Output/Input sections.

Usage: python check_contracts.py <iteration-dir>
"""
import glob, os, re, sys
import yaml


def section(text, name):
    # body of the first "## <name>..." heading, up to the next "## "
    m = re.search(rf"^##\s+{name}[^\n]*\n(.*?)(?=^##\s|\Z)", text, re.S | re.M)
    return m.group(1) if m else None


def check(pkg):
    t = open(os.path.join(pkg, "SKILL.md"), encoding="utf-8").read()
    blocks = re.findall(r"```yaml\n(.*?)```", t, re.S)
    if len(blocks) != 1:
        return [f"expected 1 yaml block, found {len(blocks)}"], 0
    plan = yaml.safe_load(blocks[0])
    skill_of = {s["id"]: s["skill"] for s in plan["steps"]}
    problems, checked = [], 0

    def sub(name):
        p = os.path.join(pkg, "skills", name, "SKILL.md")
        return open(p, encoding="utf-8").read() if os.path.exists(p) else None

    for ref in re.findall(r"steps/([a-z0-9-]+)/output#/([A-Za-z0-9_]+)", blocks[0]):
        step, field = ref
        body = sub(skill_of.get(step, ""))
        if body is None:
            continue  # installed skill, not bundled: can't check here
        checked += 1
        out = section(body, "Output")
        if out is None or not re.search(rf"\b{field}\b", out):
            problems.append(f"{skill_of[step]}: Output lacks '{field}'")
    for s in plan["steps"]:
        body = sub(s["skill"])
        if body is None:
            continue
        inp = section(body, "Input")
        for key in s.get("with", {}):
            checked += 1
            if inp is None or not re.search(rf"\b{key}\b", inp):
                problems.append(f"{s['skill']}: Input lacks '{key}' (step {s['id']})")
    return problems, checked


if __name__ == "__main__":
    for pkg in sorted(glob.glob(os.path.join(sys.argv[1], "*", "*", "outputs", "*", "SKILL.md"))):
        pkg = os.path.dirname(pkg)
        probs, n = check(pkg)
        print(f"{os.path.relpath(pkg, sys.argv[1])}: {n} checked, {len(probs)} problems")
        for p in probs:
            print("   -", p)
