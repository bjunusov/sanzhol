#!/usr/bin/env python3
"""Filter math-catalog/drafts/draft_skills.jsonl down to the skills Agent 3
(Exercise Designer) is allowed to build exercises for: status == "approved"
only (METHODOLOGY.md §11.4's pilot allowance), never pending_review,
rejected, needs_clarification, or duplicate_of.

Writes two files Agent 3's workflow uses:
  <out_dir>/approved-skills.json   - a JSON array of the full skill records,
                                      for Agent 3 to read (never anything else
                                      under math-catalog/drafts/)
  <out_dir>/approved-skill-ids.txt - one draft_id per line, for
                                      validate_draft_exercises.py's
                                      --known-skill-ids check

Exits 1 with an "::error::"-prefixed message (no file written) if the result
is empty - this is a real stopping condition, not something to silently pass
through as zero exercises. Standard library only.

Usage:
    python3 filter_approved_skills.py <draft_skills.jsonl> <out_dir> \
        [--max-skills N] [--skill-ids ID1,ID2,...]
"""
import json
import sys
import os


def main():
    args = sys.argv[1:]
    if len(args) < 2:
        print("usage: filter_approved_skills.py <draft_skills.jsonl> <out_dir> "
              "[--max-skills N] [--skill-ids ID1,ID2,...]", file=sys.stderr)
        sys.exit(2)
    in_path, out_dir = args[0], args[1]

    max_skills = None
    if "--max-skills" in args:
        max_skills = int(args[args.index("--max-skills") + 1])

    allowed_ids = None
    if "--skill-ids" in args:
        raw = args[args.index("--skill-ids") + 1].strip()
        if raw:
            allowed_ids = {s.strip() for s in raw.split(",") if s.strip()}

    skills = []
    with open(in_path, encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            skills.append(json.loads(line))

    approved = [s for s in skills if s.get("status") == "approved"]
    if allowed_ids is not None:
        before = len(approved)
        approved = [s for s in approved if s["draft_id"] in allowed_ids]
        unknown = allowed_ids - {s["draft_id"] for s in approved}
        if unknown:
            print(f"::warning::--skill-ids named {sorted(unknown)}, which are not "
                  f"approved skill ids in {in_path} (either not found, or not "
                  f"status: approved) - skipped")
        print(f"Restricted to --skill-ids: {before} approved skill(s) -> {len(approved)}")

    if max_skills is not None and len(approved) > max_skills:
        print(f"Capping at --max-skills {max_skills} (found {len(approved)} approved)")
        approved = approved[:max_skills]

    if not approved:
        print("::error::No approved skills found (status: approved) in "
              f"{in_path} after filtering - nothing for Agent 3 to do. "
              "Stopping before any paid API call is made.")
        sys.exit(1)

    os.makedirs(out_dir, exist_ok=True)
    with open(os.path.join(out_dir, "approved-skills.json"), "w", encoding="utf-8") as f:
        json.dump(approved, f, ensure_ascii=False, indent=2)
    with open(os.path.join(out_dir, "approved-skill-ids.txt"), "w", encoding="utf-8") as f:
        for s in approved:
            f.write(s["draft_id"] + "\n")

    print(f"Wrote {len(approved)} approved skill(s) to {out_dir}/approved-skills.json")


if __name__ == "__main__":
    main()
