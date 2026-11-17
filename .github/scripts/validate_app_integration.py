#!/usr/bin/env python3
"""Validate Agent 4's app-integration manifest against the approved
exercises it was given (METHODOLOGY.md §12).

Agent 4 is allowed to restructure app.js freely (new lessons, a multi-lesson
PATH, new rendering code for a new exercise type) - but it must never alter
an exercise's own content (prompt, numbers, options, answer) while wiring it
in. This script enforces that mechanically: every approved exercise must
appear in the manifest exactly once, and the manifest's copy of its
`exercise` object must be byte-for-byte identical (as JSON-comparable data,
not text) to the one Agent 3 wrote and a human approved.

This does NOT check that the edited app.js actually renders correctly or
that the manifest matches what's really in app.js - that's what the
"node --check app.js" syntax step and human review of the diff are for.
This only checks that the CONTENT Agent 4 says it wired in matches what it
was approved to wire in.

Standard library only - no network access, no paid API calls.

Usage:
    python3 validate_app_integration.py <approved-exercises.json> <manifest.json>
"""
import json
import sys


def main():
    if len(sys.argv) != 3:
        print("usage: validate_app_integration.py <approved-exercises.json> <manifest.json>",
              file=sys.stderr)
        sys.exit(2)
    approved_path, manifest_path = sys.argv[1], sys.argv[2]

    with open(approved_path, encoding="utf-8") as f:
        approved = json.load(f)
    with open(manifest_path, encoding="utf-8") as f:
        manifest = json.load(f)

    errors = []
    approved_by_id = {e["draft_exercise_id"]: e for e in approved}

    if not isinstance(manifest, list):
        print("::error::manifest must be a JSON array")
        sys.exit(1)

    seen_ids = set()
    for i, entry in enumerate(manifest):
        where = f"manifest[{i}]"
        if not isinstance(entry, dict) or "draft_exercise_id" not in entry or "wired_as" not in entry:
            errors.append(f"{where} must be an object with draft_exercise_id and wired_as")
            continue
        eid = entry["draft_exercise_id"]
        if eid in seen_ids:
            errors.append(f"{where}: draft_exercise_id '{eid}' wired in more than once")
        seen_ids.add(eid)

        original = approved_by_id.get(eid)
        if original is None:
            errors.append(f"{where}: draft_exercise_id '{eid}' is not one of the "
                           f"approved exercises this run was given - Agent 4 may only "
                           f"wire in exercises it was explicitly handed")
            continue

        if entry["wired_as"] != original["exercise"]:
            errors.append(
                f"{where}: wired_as for '{eid}' does not match the approved exercise "
                f"content exactly.\n  approved: {json.dumps(original['exercise'], ensure_ascii=False)}\n"
                f"  wired as: {json.dumps(entry['wired_as'], ensure_ascii=False)}"
            )

    missing = set(approved_by_id) - seen_ids
    if missing:
        errors.append(f"{sorted(missing)} were approved and given to this run but never "
                       f"appear in the manifest - either wire them in or say explicitly "
                       f"why they were skipped (§12.2) instead of silently dropping them")

    if errors:
        for e in errors:
            print(f"::error::{e}")
        print(f"::error::{len(errors)} problem(s) found - rejecting this app-integration run.")
        sys.exit(1)

    print(f"OK: {len(manifest)} exercise(s) wired in, content matches exactly what was approved.")
    sys.exit(0)


if __name__ == "__main__":
    main()
