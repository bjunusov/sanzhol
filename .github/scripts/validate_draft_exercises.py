#!/usr/bin/env python3
"""Validate math-catalog/drafts/draft_exercises.jsonl and
draft_exercise_type_proposals.jsonl against METHODOLOGY.md §11.

Standard library only - no network access, no paid API calls. Exits 0 if
everything is valid; exits 1 and prints one or more "::error::"-prefixed
lines describing every problem found, same style as validate_draft_catalog.py.

Each exercise's own arithmetic identity (§11.2's table) is recomputed here,
not trusted from the model's output - this is the mechanical check that
catches a wrong answer before a human ever sees it.

Usage:
    python3 validate_draft_exercises.py <math-catalog-dir> [--known-skill-ids <path>]

<math-catalog-dir> is expected to contain drafts/draft_exercises.jsonl and
drafts/draft_exercise_type_proposals.jsonl. --known-skill-ids, if given, is a
path to a text file of one skill/draft id per line; when given, every
exercise's skill_id must appear in it (used in CI to confirm every exercise
really points at a real, approved skill).
"""
import json
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from catalog_vocab import EXERCISE_TYPES

DRAFT_EXERCISE_REQUIRED_KEYS = {
    "draft_exercise_id", "status", "reviewed_by", "review_notes", "promoted_to",
    "skill_id", "exercise_type", "exercise", "correctness_check", "difficulty",
    "created_by", "created_at",
}
DRAFT_EXERCISE_TYPE_REQUIRED_KEYS = {
    "draft_exercise_type_id", "status", "reviewed_by", "review_notes", "promoted_to",
    "proposed_type_name", "proposed_shape", "proposed_render_notes", "rationale",
    "created_by", "created_at",
}

# §11.2's table: required exercise fields and the identity to recompute.
EXERCISE_TYPE_SPECS = {
    "choice": {"fields": {"prompt", "a", "b", "options", "answer"}},
    "visual": {"fields": {"prompt", "a", "b", "item", "options", "answer"}},
    "input": {"fields": {"prompt", "a", "b", "answer"}},
    "missing": {"fields": {"prompt", "a", "total", "options", "answer"}},
    "story": {"fields": {"prompt", "text", "options", "answer"}},
    "make_ten_steps": {"fields": {"prompt", "a", "b", "complement", "rest", "answer"}},
    "ten_frame": {"fields": {"prompt", "a", "b", "item", "fill_prompt", "left_prompt", "fill", "left", "answer"}},
}


def load_jsonl(path):
    records = []
    if not os.path.exists(path):
        return records, [f"{path} does not exist"]
    errors = []
    with open(path, encoding="utf-8") as f:
        for i, line in enumerate(f):
            line = line.strip()
            if not line:
                continue
            try:
                records.append(json.loads(line))
            except json.JSONDecodeError as e:
                errors.append(f"{path}:{i + 1} is not valid JSON: {e}")
    return records, errors


def check_identity(where, exercise_type, exercise, err):
    """Recompute §11.2's arithmetic identity. Never trust the model's answer."""
    try:
        if exercise_type in ("choice", "visual"):
            a, b, answer = exercise["a"], exercise["b"], exercise["answer"]
            if a + b != answer:
                err(f"{where}: {a} + {b} != {answer} (exercise_type={exercise_type})")
            if answer not in exercise["options"]:
                err(f"{where}.exercise.answer ({answer!r}) is not one of options {exercise['options']!r}")
        elif exercise_type == "input":
            a, b, answer = exercise["a"], exercise["b"], exercise["answer"]
            if a + b != answer:
                err(f"{where}: {a} + {b} != {answer} (exercise_type=input)")
        elif exercise_type == "missing":
            a, total, answer = exercise["a"], exercise["total"], exercise["answer"]
            if a + answer != total:
                err(f"{where}: {a} + {answer} != {total} (exercise_type=missing)")
            if answer not in exercise["options"]:
                err(f"{where}.exercise.answer ({answer!r}) is not one of options {exercise['options']!r}")
        elif exercise_type in ("make_ten_steps", "ten_frame"):
            # Both show the "make 10" method: a + first = 10, then 10 + second = answer.
            first, second = ("complement", "rest") if exercise_type == "make_ten_steps" else ("fill", "left")
            a, b, answer = exercise["a"], exercise["b"], exercise["answer"]
            f, s = exercise[first], exercise[second]
            if a + f != 10:
                err(f"{where}: {a} + {f} != 10 ({first} must complete a to 10)")
            if f + s != b:
                err(f"{where}: {f} + {s} != {b} ({first} + {second} must equal b)")
            if 10 + s != answer or a + b != answer:
                err(f"{where}: 10 + {s} and {a} + {b} must both equal answer {answer}")
            if not (1 <= f <= 9 and 1 <= s <= 9):
                err(f"{where}: {first} and {second} must each be 1-9 (the sum must cross 10)")
        elif exercise_type == "story":
            if exercise["answer"] not in exercise["options"]:
                err(f"{where}.exercise.answer ({exercise['answer']!r}) is not one of "
                    f"options {exercise['options']!r}")
    except (TypeError, KeyError) as e:
        err(f"{where}: could not check the arithmetic identity for exercise_type "
            f"{exercise_type!r} - {e}")


def validate(base_dir, known_skill_ids=None):
    errors = []

    def err(msg):
        errors.append(msg)

    exercises_path = os.path.join(base_dir, "drafts", "draft_exercises.jsonl")
    types_path = os.path.join(base_dir, "drafts", "draft_exercise_type_proposals.jsonl")

    exercises, e = load_jsonl(exercises_path); errors.extend(e)
    types, e = load_jsonl(types_path); errors.extend(e)

    seen_type_ids = set()
    for i, rec in enumerate(types):
        where = f"{types_path}[{i}]"
        missing = DRAFT_EXERCISE_TYPE_REQUIRED_KEYS - rec.keys()
        if missing:
            err(f"{where} missing keys: {sorted(missing)}")
            continue
        tid = rec["draft_exercise_type_id"]
        if tid in seen_type_ids:
            err(f"{where}.draft_exercise_type_id '{tid}' is a duplicate")
        seen_type_ids.add(tid)
        if rec["status"] != "pending_review":
            err(f"{where}.status must be 'pending_review' - got {rec['status']!r}")
        if rec["reviewed_by"] is not None:
            err(f"{where}.reviewed_by must be null")
        if rec["promoted_to"] is not None:
            err(f"{where}.promoted_to must be null - a type proposal is only promoted "
                f"once the App Developer has actually built and tested its renderer (§12.2)")

    seen_exercise_ids = set()
    for i, rec in enumerate(exercises):
        where = f"{exercises_path}[{i}]"
        missing = DRAFT_EXERCISE_REQUIRED_KEYS - rec.keys()
        if missing:
            err(f"{where} missing keys: {sorted(missing)}")
            continue

        eid = rec["draft_exercise_id"]
        if not eid or not isinstance(eid, str):
            err(f"{where}.draft_exercise_id must be a non-empty string")
        elif eid in seen_exercise_ids:
            err(f"{where}.draft_exercise_id '{eid}' is a duplicate")
        else:
            seen_exercise_ids.add(eid)

        if rec["status"] != "pending_review":
            err(f"{where}.status must be 'pending_review' (the Exercise Designer must "
                f"never set any other status) - got {rec['status']!r}")
        if rec["reviewed_by"] is not None:
            err(f"{where}.reviewed_by must be null")
        if rec["promoted_to"] is not None:
            err(f"{where}.promoted_to must be null")

        if not rec["skill_id"] or not isinstance(rec["skill_id"], str):
            err(f"{where}.skill_id must be a non-empty string")
        elif known_skill_ids is not None and rec["skill_id"] not in known_skill_ids:
            err(f"{where}.skill_id '{rec['skill_id']}' is not in the known/approved "
                f"skill id list - an exercise must point at a skill a human has "
                f"approved (§11.4)")

        etype = rec["exercise_type"]
        if etype not in EXERCISE_TYPES:
            err(f"{where}.exercise_type invalid: {etype!r}")
            continue

        exercise = rec["exercise"]
        if not isinstance(exercise, dict):
            err(f"{where}.exercise must be an object")
            continue
        spec = EXERCISE_TYPE_SPECS[etype]
        missing_fields = spec["fields"] - exercise.keys()
        if missing_fields:
            err(f"{where}.exercise (type={etype}) missing fields: {sorted(missing_fields)}")
            continue
        check_identity(where, etype, exercise, err)

        difficulty = rec["difficulty"]
        if not isinstance(difficulty, int) or not (1 <= difficulty <= 5):
            err(f"{where}.difficulty must be an integer 1-5, got {difficulty!r}")

    return errors, len(exercises), len(types)


def main():
    if len(sys.argv) < 2:
        print("usage: validate_draft_exercises.py <math-catalog-dir> "
              "[--known-skill-ids <path>]", file=sys.stderr)
        sys.exit(2)
    base_dir = sys.argv[1]
    known_skill_ids = None
    if "--known-skill-ids" in sys.argv:
        idx = sys.argv.index("--known-skill-ids")
        with open(sys.argv[idx + 1], encoding="utf-8") as f:
            known_skill_ids = {line.strip() for line in f if line.strip()}

    errors, n_exercises, n_types = validate(base_dir, known_skill_ids)
    if errors:
        for e in errors:
            print(f"::error::{e}")
        print(f"::error::{len(errors)} problem(s) found - rejecting this batch.")
        sys.exit(1)

    print(f"OK: {n_exercises} draft exercise(s), {n_types} exercise-type proposal(s) - "
          f"all valid.")
    sys.exit(0)


if __name__ == "__main__":
    main()
