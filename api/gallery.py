"""Build the website's gallery of ready-made skills from a study run. No paid calls.

    python -m api.gallery v4

Takes Shorthand's packages from docs/research/phase9-similarity/shorthand-<version>/, keeps only
those that pass every rule and need nothing the user must already have, and writes them with a
manifest to frontend/public/gallery/ (served at /gallery/).
"""

import json
import shutil
import sys

from api.config import BASE_DIR
from api.eval.similarity import RESEARCH, STUDY, description, rule_errors, shorthand_package
from api.validate.frontmatter import parse_skill

OUT = BASE_DIR / "frontend" / "public" / "gallery"
SKIP = {"blog"}  # it chains four skills the user must already have installed


def build(version: str) -> list[dict]:
    shutil.rmtree(OUT, ignore_errors=True)
    OUT.mkdir(parents=True)
    tasks = json.loads((STUDY / "tasks.json").read_text("utf-8"))
    entries = []
    for task in tasks:
        if task["id"] in SKIP:
            continue
        where = f"phase9-similarity/shorthand-{version}/{task['id']}"
        report = json.loads((RESEARCH / where / "report.json").read_text("utf-8"))
        main, files = shorthand_package(where)
        if sum(rule_errors(report["kind"], main, files).values()):
            continue  # only skills that pass every rule go in the gallery
        package = RESEARCH / where / report["delivered"]
        shutil.copy(package, OUT / package.name)
        entries.append(
            {
                "name": parse_skill(main)[0]["name"],
                "description": description(main),
                "kind": report["kind"],
                "file": package.name,
                "files": ["SKILL.md", *sorted(files)],
                "request": task["request"],
            }
        )
    (OUT / "manifest.json").write_text(json.dumps(entries, indent=2), "utf-8")
    return entries


if __name__ == "__main__":
    for entry in build(sys.argv[1] if len(sys.argv) > 1 else "v4"):
        print(entry["file"], len(entry["files"]), "file(s)")
