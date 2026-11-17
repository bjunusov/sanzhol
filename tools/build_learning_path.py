#!/usr/bin/env python3
"""Build the app's learning-path data from the Atomic Skills catalog.

Reads (never writes) math-catalog/:
  catalog/taxonomy.jsonl                  - the grade root(s)
  drafts/draft_taxonomy_proposals.jsonl   - draft topics and subtopics
  drafts/draft_skills.jsonl               - draft atomic skills

Writes data/learning-path.json - the only catalog-derived file the app loads.

Rules this script enforces (METHODOLOGY.md §1, §6, §12):
- Skills are keyed by ID, never by title or taxonomy path text.
  skill_id = promoted_to (the permanent SNJ-M-... ID) once promoted, else draft_id.
  The draft_id is always kept too, so a skill keeps its link after promotion.
- Every record's review status is carried through unchanged. The app decides
  what to show (draft skills appear only in development mode, labelled "Жоба").
- Nothing is invented: a field missing in the catalog stays null in the output.

Standard library only. Usage (from the repository root):
    python3 tools/build_learning_path.py
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CATALOG = os.path.join(ROOT, "math-catalog")
OUT = os.path.join(ROOT, "data", "learning-path.json")

# Bibliographic labels for the textbook IDs used by the drafts (from PILOT-01/02.md).
TEXTBOOKS = {
    "SRC-TB-0001": "Математика 2-сынып, 1-бөлім (Атамұра, 2022, қазақша)",
    "SRC-TB-0002": "Математика. 2 класс, Часть 1 (Атамұра, 2022, орысша)",
}


def read_jsonl(path):
    with open(path, encoding="utf-8") as f:
        return [json.loads(line) for line in f if line.strip()]


def locator_key(skill):
    loc = skill.get("locator") or {}
    page = loc.get("page")
    # Skills with no page (inferred prerequisites) go first in their section:
    # they are prerequisites of what follows.
    return (page if page is not None else -1, str(loc.get("number") or ""), str(loc.get("item") or ""))


def main():
    grades = read_jsonl(os.path.join(CATALOG, "catalog", "taxonomy.jsonl"))
    tax = read_jsonl(os.path.join(CATALOG, "drafts", "draft_taxonomy_proposals.jsonl"))
    skills = read_jsonl(os.path.join(CATALOG, "drafts", "draft_skills.jsonl"))

    topics = [t for t in tax if t["level"] == "topic"]
    subtopics = [t for t in tax if t["level"] == "subtopic"]
    errors = []

    def skill_record(s):
        p = s["proposed_skill"]
        loc = s.get("locator") or {}
        return {
            "skill_id": s.get("promoted_to") or s["draft_id"],
            "draft_id": s["draft_id"],
            "status": s["status"],
            "title": p.get("title"),
            "definition": p.get("definition"),
            "skill_kind": p.get("skill_kind"),
            "task_type": p.get("task_type"),
            "concepts": p.get("concepts_text") or [],
            "method": p.get("method_text"),
            "language": s.get("source_language"),
            "source": {
                "textbook_id": s.get("textbook_id"),
                "textbook": TEXTBOOKS.get(s.get("textbook_id")),
                "page": loc.get("page"),
                "number": loc.get("number"),
                "item": loc.get("item"),
            },
            "confidence": s.get("confidence"),
            "uncertainty_note": s.get("uncertainty_note"),
        }

    out_grades = []
    used = set()
    for g in sorted(grades, key=lambda g: g.get("order", 0)):
        out_topics = []
        for t in topics:
            if t["proposed_parent"] != g["taxonomy_id"]:
                continue
            sections = []
            for st in subtopics:
                if st["proposed_parent"] != t["draft_taxonomy_id"]:
                    continue
                members = sorted(
                    (s for s in skills if s.get("taxonomy_path") == st["draft_taxonomy_id"]),
                    key=locator_key,
                )
                used.update(s["draft_id"] for s in members)
                sections.append({
                    "section_id": st.get("promoted_to") or st["draft_taxonomy_id"],
                    "status": st["status"],
                    "title": st["proposed_title"],
                    "skills": [skill_record(s) for s in members],
                })
            out_topics.append({
                "topic_id": t.get("promoted_to") or t["draft_taxonomy_id"],
                "status": t["status"],
                "title": t["proposed_title"],
                "skill_count": sum(len(s["skills"]) for s in sections),
                "sections": sections,
            })
        out_grades.append({
            "grade": g["grade"],
            "taxonomy_id": g["taxonomy_id"],
            "title": g["title"],
            "status": g["status"],
            "skill_count": sum(t["skill_count"] for t in out_topics),
            "topics": out_topics,
        })

    # Nothing is silently skipped (METHODOLOGY.md §0a.3).
    orphans = [s["draft_id"] for s in skills if s["draft_id"] not in used]
    if orphans:
        errors.append(f"{len(orphans)} skill(s) not reachable from any grade/topic/subtopic: {orphans}")
    ids = [s.get("promoted_to") or s["draft_id"] for s in skills]
    if len(ids) != len(set(ids)):
        errors.append("duplicate skill IDs in the catalog")
    if errors:
        for e in errors:
            print("ERROR:", e, file=sys.stderr)
        sys.exit(1)

    data = {
        "schema_version": 1,
        "generated_by": "tools/build_learning_path.py",
        "note": "Generated file - do not edit by hand. Re-run the builder after the catalog changes.",
        "skill_total": len(skills),
        "grades": out_grades,
    }
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
        f.write("\n")
    total = sum(g["skill_count"] for g in out_grades)
    print(f"OK: wrote {os.path.relpath(OUT, ROOT)} - {len(out_grades)} grade(s), "
          f"{sum(len(g['topics']) for g in out_grades)} topic(s), {total} skill(s).")


if __name__ == "__main__":
    main()
