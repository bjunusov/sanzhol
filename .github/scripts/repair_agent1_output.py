#!/usr/bin/env python3
"""Repair trivial, purely-mechanical formatting problems in Agent 1's or Agent
2's JSON output before it goes through the matching strict validator
(validate_agent1_output.py / validate_agent2_output.py). Shared because both
outputs are the same kind of thing (an array of pending_review records with a
confidence field and free-text explanation fields) - the file-level fixes
(BOM, Markdown fence) and the per-record fixes apply the same way to Agent 1's
draft_skills/draft_taxonomy_proposals and Agent 2's findings.

This script is deliberately narrow. It fixes things like a stray Markdown code
fence Claude's Write tool left around the JSON, or a number written as the
string "0.65" instead of 0.65. It NEVER:
  - changes a confidence value's magnitude (only its type, if it was a string
    containing the exact same number) - never raises a confidence score to make
    validation pass.
  - invents, edits, or removes an uncertainty_note, title, definition, rationale,
    or any other content field. A missing or empty uncertainty_note on a
    low-confidence record is a REAL gap that needs a human (or a better Agent 1
    run) to fix - this script reports it and leaves it exactly as Agent 1 wrote
    it, so the strict validator still rejects it.
  - adds, removes, or reorders draft_skills / draft_taxonomy_proposals entries.

Every change it makes is printed, so nothing is fixed silently. Exits 0
always (repair itself never fails the job - the validator run against its
output is what decides pass/fail). Standard library only - no network, no
paid API calls.

Usage:
    python3 repair_agent1_output.py <input.json> <output.json>
"""
import json
import re
import sys


def strip_markdown_fence(text):
    """Claude's Write tool occasionally wraps file content in a ```json ... ```
    fence out of habit. If the whole file is exactly one such fence, unwrap it.
    Leaves anything else untouched - this only matches a fence that spans the
    entire file, not fences appearing inside a JSON string value."""
    m = re.fullmatch(r"\s*```(?:json)?\s*\n(.*?)\n```\s*", text, re.DOTALL)
    if m:
        return m.group(1), True
    return text, False


def strip_bom(text):
    if text.startswith("﻿"):
        return text[1:], True
    return text, False


def coerce_numeric_string(value, field_path, changes):
    """'0.65' -> 0.65, but only if it parses to a plausible confidence value.
    Never changes a value that is already a number."""
    if isinstance(value, str):
        try:
            f = float(value)
        except ValueError:
            return value
        if 0 <= f <= 1:
            changes.append(f"{field_path}: coerced string {value!r} to number {f} "
                            f"(same value, fixed type only)")
            return f
    return value


def coerce_boolean_string(value, field_path, changes):
    if isinstance(value, str):
        low = value.strip().lower()
        if low in ("true", "false"):
            b = low == "true"
            changes.append(f"{field_path}: coerced string {value!r} to boolean {b}")
            return b
    return value


def normalize_blank_string(value, field_path, changes):
    """'' or whitespace-only -> null. Does NOT invent content, and does not
    change whether the field counts as "missing" to the validator - '' was
    already falsy. This only makes the file's own representation consistent."""
    if isinstance(value, str) and value.strip() == "":
        changes.append(f"{field_path}: normalized blank string to null "
                        f"(still counts as missing - no explanation was invented)")
        return None
    return value


def repair_record(rec, path, changes):
    if not isinstance(rec, dict):
        return rec
    if "confidence" in rec:
        rec["confidence"] = coerce_numeric_string(rec["confidence"], f"{path}.confidence", changes)
    if "no_exercises_found" in rec:
        rec["no_exercises_found"] = coerce_boolean_string(
            rec["no_exercises_found"], f"{path}.no_exercises_found", changes)
    if "uncertainty_note" in rec:
        rec["uncertainty_note"] = normalize_blank_string(
            rec["uncertainty_note"], f"{path}.uncertainty_note", changes)
    if "review_notes" in rec:
        rec["review_notes"] = normalize_blank_string(
            rec["review_notes"], f"{path}.review_notes", changes)
    return rec


def repair(raw_text):
    changes = []
    text = raw_text
    text, bom_stripped = strip_bom(text)
    if bom_stripped:
        changes.append("stripped a leading UTF-8 BOM")
    text, fence_stripped = strip_markdown_fence(text)
    if fence_stripped:
        changes.append("stripped a Markdown code fence wrapped around the whole file")

    try:
        doc = json.loads(text)
    except json.JSONDecodeError as e:
        # Not a mechanical problem we can safely guess at - leave it as-is and
        # let the validator report the real JSON error.
        changes.append(f"could not parse as JSON after BOM/fence stripping ({e}) - "
                        f"passing through unchanged for the validator to report")
        return raw_text, changes

    if isinstance(doc, dict):
        # Agent 1's shape.
        for i, rec in enumerate(doc.get("draft_skills") or []):
            repair_record(rec, f"draft_skills[{i}]", changes)
        # draft_taxonomy_proposals records don't have confidence/no_exercises_found,
        # but review_notes can still be blank-string vs null.
        for i, rec in enumerate(doc.get("draft_taxonomy_proposals") or []):
            if isinstance(rec, dict) and "review_notes" in rec:
                rec["review_notes"] = normalize_blank_string(
                    rec["review_notes"], f"draft_taxonomy_proposals[{i}].review_notes", changes)
        # Agent 2's shape (review findings). Same narrow rules: confidence's
        # type may be coerced (never its value), and a blank reasoning/notes
        # string is normalized to null - it is never filled in with invented
        # text, so a genuinely empty reasoning still fails validation
        # afterwards, exactly as it should.
        for i, rec in enumerate(doc.get("findings") or []):
            if not isinstance(rec, dict):
                continue
            if "confidence" in rec:
                rec["confidence"] = coerce_numeric_string(
                    rec["confidence"], f"findings[{i}].confidence", changes)
            if "reasoning" in rec:
                rec["reasoning"] = normalize_blank_string(
                    rec["reasoning"], f"findings[{i}].reasoning", changes)

    return json.dumps(doc, ensure_ascii=False, indent=2), changes


def main():
    if len(sys.argv) != 3:
        print("usage: repair_agent1_output.py <input.json> <output.json>", file=sys.stderr)
        sys.exit(2)
    in_path, out_path = sys.argv[1], sys.argv[2]

    try:
        with open(in_path, encoding="utf-8") as f:
            raw = f.read()
    except OSError as e:
        print(f"Nothing to repair - could not open {in_path}: {e}")
        sys.exit(0)

    repaired_text, changes = repair(raw)

    with open(out_path, "w", encoding="utf-8") as f:
        f.write(repaired_text)

    if changes:
        print(f"Repair pass made {len(changes)} purely mechanical fix(es):")
        for c in changes:
            print(f"  - {c}")
        print("No mathematical content, confidence value, or explanation was invented or changed.")
    else:
        print("Repair pass found nothing to fix - passing the file through unchanged.")
    sys.exit(0)


if __name__ == "__main__":
    main()
