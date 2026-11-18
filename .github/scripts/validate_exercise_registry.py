#!/usr/bin/env python3
"""Validate data/exercise-registry.json and the exercise files it points to
(docs/ARCHITECTURE.md, METHODOLOGY.md §12).

Checks, for every exercise set in the registry:
- set_id is unique; status is one of pending_review / approved / demo;
- every skill_id exists in data/learning-path.json (skills are linked by ID only);
- a "json" set's source is exactly exercises/<set_id>.json, the file exists and
  parses, and its set_id / skill_id / question ids / types / count match the entry;
- exercise IDs are unique across the whole registry (no exercise in two sets);
- a "builtin" set is only the original demo lesson (source app.js#<NAME>).

With --approved <approved-exercises.json> (Agent 4's input) it also checks that
every approved exercise is registered under its own skill_id, in an "approved"
set, with its content (prompt, numbers, options, answer, wording) exactly as
approved.

With --check-registered <approved-exercises.json> it only answers: is this exact
batch already registered? Prints already=true / already=false (and appends it to
$GITHUB_OUTPUT when that is set). Exits 1 if the batch is partly registered or
registered with different content - that is a conflict for a human to resolve.

Standard library only. Usage (from the repository root):
    python3 .github/scripts/validate_exercise_registry.py
    python3 .github/scripts/validate_exercise_registry.py --approved agent4-input/approved-exercises.json
    python3 .github/scripts/validate_exercise_registry.py --check-registered agent4-input/approved-exercises.json
"""
import json
import os
import sys

REGISTRY = os.path.join("data", "exercise-registry.json")
LEARNING_PATH = os.path.join("data", "learning-path.json")
SET_KEYS = {"set_id", "title", "status", "format", "source", "skill_ids", "question_types", "question_count"}
STATUSES = {"pending_review", "approved", "demo"}


def load_json(path, errors):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        errors.append(f"{path} does not exist")
    except json.JSONDecodeError as e:
        errors.append(f"{path} is not valid JSON: {e}")
    return None


def known_skill_ids(errors):
    data = load_json(LEARNING_PATH, errors) or {"grades": []}
    return {k["skill_id"] for g in data["grades"] for t in g["topics"] for s in t["sections"] for k in s["skills"]}


def question_content(q):
    """The exercise object as approved: everything except the engine's id/type keys."""
    return {k: v for k, v in q.items() if k not in ("id", "type")}


def load_sets(errors):
    """Validate the registry and return {set_id: (entry, questions_by_id)}."""
    reg = load_json(REGISTRY, errors)
    if reg is None:
        return {}
    sets = reg.get("exercise_sets")
    if not isinstance(sets, list):
        errors.append(f"{REGISTRY}: exercise_sets must be a list")
        return {}
    skills = known_skill_ids(errors)
    out, owner = {}, {}
    for i, entry in enumerate(sets):
        where = f"{REGISTRY} exercise_sets[{i}]"
        missing = SET_KEYS - entry.keys()
        if missing:
            errors.append(f"{where} missing keys: {sorted(missing)}")
            continue
        sid = entry["set_id"]
        where = f"{REGISTRY} set {sid}"
        if sid in out:
            errors.append(f"{where}: duplicate set_id")
            continue
        if entry["status"] not in STATUSES:
            errors.append(f"{where}: status {entry['status']!r} not one of {sorted(STATUSES)}")
        for skill_id in entry["skill_ids"]:
            if skill_id not in skills:
                errors.append(f"{where}: skill_id {skill_id!r} is not in {LEARNING_PATH}")

        questions = {}
        if entry["format"] == "builtin":
            if entry["status"] != "demo" or not str(entry["source"]).startswith("app.js#"):
                errors.append(f"{where}: format 'builtin' is only for the demo lesson (status demo, source app.js#NAME)")
        elif entry["format"] == "json":
            expected = f"exercises/{sid}.json"
            if entry["source"] != expected:
                errors.append(f"{where}: source must be {expected!r}, got {entry['source']!r}")
            elif not entry["skill_ids"]:
                errors.append(f"{where}: a json set must list at least one skill_id")
            else:
                data = load_json(expected, errors)
                if data is not None:
                    if data.get("set_id") != sid:
                        errors.append(f"{expected}: set_id {data.get('set_id')!r} does not match the registry ({sid!r})")
                    if data.get("skill_id") not in entry["skill_ids"]:
                        errors.append(f"{expected}: skill_id {data.get('skill_id')!r} is not in the entry's skill_ids")
                    qs = data.get("questions") or []
                    for q in qs:
                        qid = q.get("id")
                        if not qid:
                            errors.append(f"{expected}: every question needs its exercise id")
                        elif qid in questions:
                            errors.append(f"{expected}: duplicate question id {qid!r}")
                        questions[qid] = q
                    if [q.get("id") for q in qs] != entry.get("exercise_ids", [q.get("id") for q in qs]):
                        errors.append(f"{where}: exercise_ids do not match the question ids in {expected}")
                    if [q.get("type") for q in qs] != entry["question_types"]:
                        errors.append(f"{where}: question_types do not match {expected}")
                    if len(qs) != entry["question_count"]:
                        errors.append(f"{where}: question_count {entry['question_count']} but {expected} has {len(qs)}")
        else:
            errors.append(f"{where}: unknown format {entry['format']!r}")

        for qid in questions:
            if qid in owner:
                errors.append(f"exercise id {qid!r} is registered twice: in {owner[qid]} and {sid}")
            owner[qid] = sid
        out[sid] = (entry, questions)
    return out


def find(sets, exercise_id):
    for sid, (entry, questions) in sets.items():
        if exercise_id in questions:
            return entry, questions[exercise_id]
    return None, None


def matches(rec, entry, q):
    return (entry is not None and rec["skill_id"] in entry["skill_ids"]
            and q.get("type") == rec["exercise_type"] and question_content(q) == rec["exercise"])


def check_approved(sets, approved, errors):
    for rec in approved:
        eid = rec["draft_exercise_id"]
        entry, q = find(sets, eid)
        if entry is None:
            errors.append(f"approved exercise {eid} is not registered in any set")
        elif not matches(rec, entry, q):
            errors.append(f"approved exercise {eid}: registered skill, type or content differs from what was approved")
        elif entry["status"] != "approved":
            errors.append(f"approved exercise {eid} is in set {entry['set_id']} whose status is {entry['status']!r}, not 'approved'")


def main():
    args = sys.argv[1:]
    errors = []
    sets = load_sets(errors)

    if "--check-registered" in args:
        approved = load_json(args[args.index("--check-registered") + 1], errors) or []
        found = [(rec, *find(sets, rec["draft_exercise_id"])) for rec in approved]
        registered = [f for f in found if f[1] is not None]
        if errors:
            pass
        elif not registered:
            already = "false"
        elif len(registered) == len(approved) and all(matches(r, e, q) for r, e, q in registered):
            waiting = sorted({e["set_id"] for _, e, _ in registered if e["status"] != "approved"})
            if waiting:
                errors.append(f"These exercises are registered in {', '.join(waiting)}, but the set is not marked "
                              f"'approved' in the registry yet. Update that set's status in a reviewed change; "
                              f"Agent 4 never edits existing entries.")
            else:
                already = "true"
            print("This exact batch is already registered in: "
                  + ", ".join(sorted({e["set_id"] for _, e, _ in registered})))
        else:
            errors.append("Some of these exercises are already registered, but not as this exact batch "
                          "(different content, skill, or only part of the batch). A human must resolve this.")
        if not errors:
            print(f"already={already}")
            if os.environ.get("GITHUB_OUTPUT"):
                with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as f:
                    f.write(f"already={already}\n")
    elif "--approved" in args:
        approved = load_json(args[args.index("--approved") + 1], errors) or []
        if not errors:
            check_approved(sets, approved, errors)

    if errors:
        for e in errors:
            print(f"::error::{e}")
        print(f"::error::{len(errors)} problem(s) found in the exercise registry.")
        sys.exit(1)
    if "--check-registered" not in args:
        print(f"OK: {len(sets)} exercise set(s) in {REGISTRY} - skill IDs, file paths and exercise IDs all valid.")


if __name__ == "__main__":
    main()
