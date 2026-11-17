#!/usr/bin/env python3
"""Filter math-catalog/drafts/draft_exercises.jsonl down to the exercises
Agent 4 (App Developer) is allowed to wire into the app: status ==
"approved" AND draft_exercise_id in the explicit --exercise-ids list.

Unlike Agent 3's skill filter, there is no "first N" default here - Agent 4
changes real app code, so every run must name exactly which exercises it may
touch (METHODOLOGY.md §12.1). An empty or missing --exercise-ids is a usage
error, not "use everything approved".

Writes <out_dir>/approved-exercises.json - a JSON array of the full exercise
records, for Agent 4 to read and for validate_app_integration.py to check
its output against afterwards.

Exits 1 with an "::error::"-prefixed message (no file written) if the named
ids don't all resolve to approved exercises. Standard library only.

Usage:
    python3 filter_approved_exercises.py <draft_exercises.jsonl> <out_dir> \
        --exercise-ids ID1,ID2,...
"""
import json
import sys
import os


def main():
    args = sys.argv[1:]
    if len(args) < 2 or "--exercise-ids" not in args:
        print("usage: filter_approved_exercises.py <draft_exercises.jsonl> <out_dir> "
              "--exercise-ids ID1,ID2,...", file=sys.stderr)
        sys.exit(2)
    in_path, out_dir = args[0], args[1]
    raw_ids = args[args.index("--exercise-ids") + 1].strip()
    wanted_ids = [s.strip() for s in raw_ids.split(",") if s.strip()]

    if not wanted_ids:
        print("::error::--exercise-ids was empty - Agent 4 must be told exactly which "
              "exercises to wire in; it is never given 'all approved' implicitly.")
        sys.exit(1)

    exercises = []
    with open(in_path, encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            exercises.append(json.loads(line))

    by_id = {e["draft_exercise_id"]: e for e in exercises}

    selected = []
    problems = []
    for eid in wanted_ids:
        rec = by_id.get(eid)
        if rec is None:
            problems.append(f"{eid}: not found in {in_path}")
        elif rec.get("status") != "approved":
            problems.append(f"{eid}: status is {rec.get('status')!r}, not 'approved'")
        else:
            selected.append(rec)

    if problems:
        for p in problems:
            print(f"::error::{p}")
        print(f"::error::{len(problems)} of {len(wanted_ids)} requested exercise id(s) "
              f"are not usable - stopping before any paid API call is made.")
        sys.exit(1)

    os.makedirs(out_dir, exist_ok=True)
    with open(os.path.join(out_dir, "approved-exercises.json"), "w", encoding="utf-8") as f:
        json.dump(selected, f, ensure_ascii=False, indent=2)

    print(f"Wrote {len(selected)} approved exercise(s) to {out_dir}/approved-exercises.json")


if __name__ == "__main__":
    main()
