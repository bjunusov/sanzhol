#!/usr/bin/env python3
"""Validate Agent 1's structured draft-classification JSON (METHODOLOGY.md §10 / §10.1a).

Standard library only - no network access, no paid API calls. Exits 0 if the
file is valid; exits 1 and prints one or more "::error::"-prefixed lines
(picked up by GitHub Actions) describing every problem found, not just the
first one.

Run directly for local/offline testing:
    python3 validate_agent1_output.py <path-to-json> [--expect-page-range 1-3]
"""
import json
import sys
import re

SOURCE_LANGS = {"kk", "ru"}
PAGE_ROLES = {"explanation", "exercise", "non_mathematical"}
# §4.6's unmapped vocabulary. null means "mapped, or not applicable".
UNMAPPED_REASONS = {
    "non_math", "needs_review", "open_project",
    "puzzle_or_game", "measurement_practical", "unusual_format",
}
SKILL_KINDS = {"conceptual", "procedural", "representational", "modelling", "reasoning"}
# §2.3, including the compose/decompose/name fix from PR #7's review and the
# find_missing/restore/substitute/apply fix found while materializing the
# Grade 2 draft catalog.
TASK_TYPES = {
    "compute", "simplify", "transform", "solve", "compare", "estimate", "convert",
    "construct", "measure", "represent", "read", "classify", "model", "prove",
    "verify", "count", "find_parameter", "compose", "decompose", "name",
    "find_missing", "restore", "substitute", "apply",
}
TAXONOMY_LEVELS = {"topic", "subtopic"}

DRAFT_SKILL_REQUIRED_KEYS = {
    "draft_id", "status", "reviewed_by", "review_notes", "duplicate_of", "promoted_to",
    "source_language", "textbook_id", "locator", "page_role", "taxonomy_path",
    "proposed_skill", "no_exercises_found", "unmapped_reason", "overlap_candidates",
    "confidence", "uncertainty_note", "created_by", "created_at",
}
PROPOSED_SKILL_REQUIRED_KEYS = {
    "skill_kind", "task_type", "concepts_text", "method_text",
    "structural_conditions", "title", "definition", "common_errors",
}
DRAFT_TAXONOMY_REQUIRED_KEYS = {
    "draft_taxonomy_id", "status", "reviewed_by", "review_notes", "promoted_to",
    "level", "proposed_parent", "proposed_slug", "proposed_title", "rationale",
    "created_by", "created_at",
}
TOP_LEVEL_REQUIRED_KEYS = {
    "schema_version", "generated_at", "methodology_version", "textbook_id",
    "pdf_filename", "page_range", "source_language", "draft_skills",
    "draft_taxonomy_proposals",
}


def parse_page_range(page_range):
    """'1-3' -> {1,2,3}; '5' -> {5}. Returns None if unparseable."""
    m = re.fullmatch(r"(\d+)-(\d+)", page_range.strip())
    if m:
        a, b = int(m.group(1)), int(m.group(2))
        if a <= b:
            return set(range(a, b + 1))
        return None
    m = re.fullmatch(r"(\d+)", page_range.strip())
    if m:
        return {int(m.group(1))}
    return None


def validate(doc, expect_page_range=None):
    errors = []

    def err(msg):
        errors.append(msg)

    if not isinstance(doc, dict):
        return ["top level is not a JSON object"]

    missing = TOP_LEVEL_REQUIRED_KEYS - doc.keys()
    if missing:
        err(f"missing top-level keys: {sorted(missing)}")

    top_source_lang = doc.get("source_language")
    if top_source_lang not in SOURCE_LANGS:
        err(f"top-level source_language must be one of {sorted(SOURCE_LANGS)}, got {top_source_lang!r}")

    draft_skills = doc.get("draft_skills")
    if not isinstance(draft_skills, list):
        err("draft_skills must be a list")
        draft_skills = []
    elif len(draft_skills) == 0:
        err("draft_skills is empty - every page read must produce at least one record (§10.2)")

    draft_taxonomy = doc.get("draft_taxonomy_proposals")
    if not isinstance(draft_taxonomy, list):
        err("draft_taxonomy_proposals must be a list")
        draft_taxonomy = []

    seen_draft_ids = set()
    observed_pages = set()

    for i, rec in enumerate(draft_skills):
        where = f"draft_skills[{i}]"
        if not isinstance(rec, dict):
            err(f"{where} is not an object")
            continue

        missing = DRAFT_SKILL_REQUIRED_KEYS - rec.keys()
        if missing:
            err(f"{where} missing keys: {sorted(missing)}")
            continue

        draft_id = rec["draft_id"]
        if not draft_id or not isinstance(draft_id, str):
            err(f"{where}.draft_id must be a non-empty string")
        elif draft_id in seen_draft_ids:
            err(f"{where}.draft_id '{draft_id}' is a duplicate within this file")
        else:
            seen_draft_ids.add(draft_id)

        # §10.3: Agent 1 (Curriculum Analyst) may only ever write pending_review,
        # and never set reviewed_by/promoted_to itself. This is requirement 7
        # enforced mechanically, not just by prompt instruction.
        if rec["status"] != "pending_review":
            err(f"{where}.status must be 'pending_review' (Agent 1 must never set any "
                f"other status) - got {rec['status']!r}")
        if rec["reviewed_by"] is not None:
            err(f"{where}.reviewed_by must be null when written by Agent 1 - got {rec['reviewed_by']!r}")
        if rec["promoted_to"] is not None:
            err(f"{where}.promoted_to must be null when written by Agent 1 - got {rec['promoted_to']!r}")

        if rec["source_language"] not in SOURCE_LANGS:
            err(f"{where}.source_language must be one of {sorted(SOURCE_LANGS)}, got {rec['source_language']!r}")
        elif rec["source_language"] != top_source_lang:
            err(f"{where}.source_language ({rec['source_language']!r}) does not match "
                f"the top-level source_language ({top_source_lang!r})")

        if rec["page_role"] not in PAGE_ROLES:
            err(f"{where}.page_role must be one of {sorted(PAGE_ROLES)}, got {rec['page_role']!r}")

        taxonomy_path = rec["taxonomy_path"]
        if not taxonomy_path or not isinstance(taxonomy_path, str):
            err(f"{where}.taxonomy_path must be a non-empty string (a real taxonomy_id or "
                f"a draft_taxonomy_id - §3.1a/§10.1a), got {taxonomy_path!r}")

        locator = rec["locator"]
        page_num = None
        if not isinstance(locator, dict) or "page" not in locator:
            err(f"{where}.locator must be an object with at least a 'page' key")
        else:
            page_num = locator.get("page")
            if not isinstance(page_num, int):
                err(f"{where}.locator.page must be an integer, got {page_num!r}")
            else:
                observed_pages.add(page_num)

        unmapped_reason = rec["unmapped_reason"]
        if unmapped_reason is not None and unmapped_reason not in UNMAPPED_REASONS:
            err(f"{where}.unmapped_reason must be null or one of {sorted(UNMAPPED_REASONS)}, "
                f"got {unmapped_reason!r}")

        no_exercises_found = rec["no_exercises_found"]
        if not isinstance(no_exercises_found, bool):
            err(f"{where}.no_exercises_found must be true/false")

        proposed_skill = rec["proposed_skill"]
        if proposed_skill is not None:
            if not isinstance(proposed_skill, dict):
                err(f"{where}.proposed_skill must be an object or null")
            else:
                missing_ps = PROPOSED_SKILL_REQUIRED_KEYS - proposed_skill.keys()
                if missing_ps:
                    err(f"{where}.proposed_skill missing keys: {sorted(missing_ps)}")
                else:
                    if proposed_skill["skill_kind"] not in SKILL_KINDS:
                        err(f"{where}.proposed_skill.skill_kind invalid: {proposed_skill['skill_kind']!r}")
                    if proposed_skill["task_type"] not in TASK_TYPES:
                        err(f"{where}.proposed_skill.task_type invalid: {proposed_skill['task_type']!r}")
            if no_exercises_found is True:
                err(f"{where}: no_exercises_found is true but proposed_skill is not null")

        # §10.2: an "exercise" page must say something - a skill, "no exercises
        # found", or a named unmapped reason. Silence is not an allowed outcome.
        if rec["page_role"] == "exercise" and proposed_skill is None \
                and no_exercises_found is not True and unmapped_reason is None:
            err(f"{where}: page_role is 'exercise' but proposed_skill is null, "
                f"no_exercises_found is not true, and unmapped_reason is null - "
                f"this page's outcome is unexplained (§4.6/§10.2)")

        confidence = rec["confidence"]
        if not isinstance(confidence, (int, float)) or not (0 <= confidence <= 1):
            err(f"{where}.confidence must be a number between 0 and 1, got {confidence!r}")
        else:
            uncertainty_note = rec["uncertainty_note"]
            if confidence < 0.7 and not uncertainty_note:
                err(f"{where}: confidence {confidence} < 0.7 but uncertainty_note is empty "
                    f"(required by §10.1)")

        if not isinstance(rec["overlap_candidates"], list):
            err(f"{where}.overlap_candidates must be a list")

    for i, rec in enumerate(draft_taxonomy):
        where = f"draft_taxonomy_proposals[{i}]"
        if not isinstance(rec, dict):
            err(f"{where} is not an object")
            continue
        missing = DRAFT_TAXONOMY_REQUIRED_KEYS - rec.keys()
        if missing:
            err(f"{where} missing keys: {sorted(missing)}")
            continue
        if rec["status"] != "pending_review":
            err(f"{where}.status must be 'pending_review' - got {rec['status']!r}")
        if rec["reviewed_by"] is not None:
            err(f"{where}.reviewed_by must be null - got {rec['reviewed_by']!r}")
        if rec["promoted_to"] is not None:
            err(f"{where}.promoted_to must be null - got {rec['promoted_to']!r}")
        if rec["level"] not in TAXONOMY_LEVELS:
            err(f"{where}.level must be one of {sorted(TAXONOMY_LEVELS)} (never 'grade' - "
                f"grade nodes are fixed, not proposed) - got {rec['level']!r}")

    # Page coverage: every page actually requested must appear in at least one record.
    want_pages = expect_page_range and parse_page_range(expect_page_range)
    if want_pages:
        missing_pages = want_pages - observed_pages
        if missing_pages:
            err(f"requested pages {sorted(missing_pages)} have no draft_skills record at "
                f"all - every requested page must produce one (§4.6/§10.2)")

    return errors


def main():
    if len(sys.argv) < 2:
        print("usage: validate_agent1_output.py <path.json> [--expect-page-range 1-3]", file=sys.stderr)
        sys.exit(2)
    path = sys.argv[1]
    expect_page_range = None
    if "--expect-page-range" in sys.argv:
        idx = sys.argv.index("--expect-page-range")
        expect_page_range = sys.argv[idx + 1]

    try:
        with open(path, encoding="utf-8") as f:
            raw = f.read()
    except OSError as e:
        print(f"::error::could not open {path}: {e}")
        sys.exit(1)

    try:
        doc = json.loads(raw)
    except json.JSONDecodeError as e:
        print(f"::error::{path} is not valid JSON: {e}")
        sys.exit(1)

    errors = validate(doc, expect_page_range)
    if errors:
        for e in errors:
            print(f"::error::{e}")
        print(f"::error::{len(errors)} problem(s) found - rejecting this output.")
        sys.exit(1)

    print(f"OK: {path} is valid - {len(doc.get('draft_skills', []))} draft skill record(s), "
          f"{len(doc.get('draft_taxonomy_proposals', []))} taxonomy proposal(s).")
    sys.exit(0)


if __name__ == "__main__":
    main()
