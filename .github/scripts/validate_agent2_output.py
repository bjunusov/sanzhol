#!/usr/bin/env python3
"""Validate Agent 2's structured taxonomy-review JSON.

Standard library only - no network access, no paid API calls. Exits 0 if the
file is valid; exits 1 and prints one or more "::error::"-prefixed lines
describing every problem found.

Crucially, this also cross-checks every draft_id a finding references against
the actual draft_skills in the Agent 1 input it reviewed, so a hallucinated
ID (one that doesn't exist in the thing being reviewed) is rejected, not just
a well-formed-looking one.

Run directly for local/offline testing:
    python3 validate_agent2_output.py <agent2_output.json> <agent1_input.json>
"""
import json
import sys

FINDING_TYPES = {
    "duplicate", "overlap", "atomicity_too_coarse", "atomicity_too_fine",
    "taxonomy_placement", "prerequisite_issue", "method_difference", "other",
}
RECOMMENDED_ACTIONS = {
    "merge_candidate", "keep_separate", "split_candidate", "reclassify_taxonomy",
    "add_prerequisite", "needs_human_review", "no_action_needed",
}
SOURCE_LANGS = {"kk", "ru"}

TOP_LEVEL_REQUIRED_KEYS = {
    "schema_version", "generated_at", "methodology_version", "reviewed_artifact",
    "reviewer", "findings",
}
REVIEWED_ARTIFACT_REQUIRED_KEYS = {"run_id", "artifact_name", "pdf_filename", "page_range"}
FINDING_REQUIRED_KEYS = {
    "finding_id", "finding_type", "draft_ids", "recommended_action", "reasoning",
    "confidence", "status", "reviewed_by", "created_by", "created_at",
}


def validate(doc, known_draft_ids=None):
    errors = []

    def err(msg):
        errors.append(msg)

    if not isinstance(doc, dict):
        return ["top level is not a JSON object"]

    missing = TOP_LEVEL_REQUIRED_KEYS - doc.keys()
    if missing:
        err(f"missing top-level keys: {sorted(missing)}")

    ra = doc.get("reviewed_artifact")
    if not isinstance(ra, dict):
        err("reviewed_artifact must be an object")
    else:
        missing_ra = REVIEWED_ARTIFACT_REQUIRED_KEYS - ra.keys()
        if missing_ra:
            err(f"reviewed_artifact missing keys: {sorted(missing_ra)}")
        for k in ("run_id", "artifact_name"):
            if not ra.get(k):
                err(f"reviewed_artifact.{k} must be a non-empty string - Agent 2 must "
                    f"record exactly which run/artifact it reviewed (artifacts are not "
                    f"permanent, so this is the only durable record of the source)")

    findings = doc.get("findings")
    if not isinstance(findings, list):
        err("findings must be a list")
        findings = []

    seen_ids = set()
    for i, f in enumerate(findings):
        where = f"findings[{i}]"
        if not isinstance(f, dict):
            err(f"{where} is not an object")
            continue

        missing_f = FINDING_REQUIRED_KEYS - f.keys()
        if missing_f:
            err(f"{where} missing keys: {sorted(missing_f)}")
            continue

        fid = f["finding_id"]
        if not fid or not isinstance(fid, str):
            err(f"{where}.finding_id must be a non-empty string")
        elif fid in seen_ids:
            err(f"{where}.finding_id '{fid}' is a duplicate within this file")
        else:
            seen_ids.add(fid)

        if f["finding_type"] not in FINDING_TYPES:
            err(f"{where}.finding_type must be one of {sorted(FINDING_TYPES)}, got {f['finding_type']!r}")

        if f["recommended_action"] not in RECOMMENDED_ACTIONS:
            err(f"{where}.recommended_action must be one of {sorted(RECOMMENDED_ACTIONS)}, "
                f"got {f['recommended_action']!r}")

        draft_ids = f["draft_ids"]
        if not isinstance(draft_ids, list) or len(draft_ids) == 0:
            err(f"{where}.draft_ids must be a non-empty list - every recommendation must "
                f"reference the draft skill(s) it's about")
        else:
            for did in draft_ids:
                if not isinstance(did, str) or not did:
                    err(f"{where}.draft_ids contains a non-string/empty entry: {did!r}")
                elif known_draft_ids is not None and did not in known_draft_ids:
                    err(f"{where}.draft_ids references '{did}', which does not exist in "
                        f"the Agent 1 input being reviewed - looks invented")

        reasoning = f["reasoning"]
        if not isinstance(reasoning, str) or len(reasoning.strip()) < 15:
            err(f"{where}.reasoning must be a real explanation (at least ~15 characters), "
                f"not empty or a placeholder")

        confidence = f["confidence"]
        if not isinstance(confidence, (int, float)) or not (0 <= confidence <= 1):
            err(f"{where}.confidence must be a number between 0 and 1, got {confidence!r}")

        # Agent 2's own findings are recommendations, never final decisions - mirrors
        # Agent 1's §10.3 pending_review discipline one level up (requirement: "keep
        # all decisions provisional; never automatically approve, merge, delete, or
        # promote").
        if f["status"] != "pending_review":
            err(f"{where}.status must be 'pending_review' - Agent 2 recommends, it never "
                f"finalizes its own review - got {f['status']!r}")
        if f["reviewed_by"] is not None:
            err(f"{where}.reviewed_by must be null - got {f['reviewed_by']!r}")

        if f["recommended_action"] in ("merge_candidate", "split_candidate") and len(draft_ids) < 2 \
                and f["recommended_action"] == "merge_candidate":
            err(f"{where}: recommended_action is 'merge_candidate' but draft_ids has fewer "
                f"than 2 entries - a merge needs at least two skills")

    return errors


def main():
    if len(sys.argv) < 2:
        print("usage: validate_agent2_output.py <agent2_output.json> [agent1_input.json]", file=sys.stderr)
        sys.exit(2)
    path = sys.argv[1]
    agent1_path = sys.argv[2] if len(sys.argv) > 2 else None

    try:
        with open(path, encoding="utf-8") as f:
            doc = json.load(f)
    except OSError as e:
        print(f"::error::could not open {path}: {e}")
        sys.exit(1)
    except json.JSONDecodeError as e:
        print(f"::error::{path} is not valid JSON: {e}")
        sys.exit(1)

    known_draft_ids = None
    if agent1_path:
        try:
            with open(agent1_path, encoding="utf-8") as f:
                a1 = json.load(f)
            known_draft_ids = {
                r.get("draft_id") for r in (a1.get("draft_skills") or [])
                if isinstance(r, dict) and r.get("draft_id")
            }
        except (OSError, json.JSONDecodeError) as e:
            print(f"::warning::could not read {agent1_path} to cross-check draft_ids ({e}) - "
                  f"skipping that check this run.")

    errors = validate(doc, known_draft_ids)
    if errors:
        for e in errors:
            print(f"::error::{e}")
        print(f"::error::{len(errors)} problem(s) found - rejecting this output.")
        sys.exit(1)

    print(f"OK: {path} is valid - {len(doc.get('findings', []))} finding(s).")
    sys.exit(0)


if __name__ == "__main__":
    main()
