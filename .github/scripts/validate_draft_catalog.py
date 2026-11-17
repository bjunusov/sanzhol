#!/usr/bin/env python3
"""Validate math-catalog/drafts/*.jsonl and math-catalog/catalog/taxonomy.jsonl
for internal consistency against METHODOLOGY.md §3.1a/§10.1/§10.1a.

Standard library only - no network access, no paid API calls. Exits 0 if
everything is valid; exits 1 and prints one or more "::error::"-prefixed
lines describing every problem found, in the same style as
validate_agent1_output.py / validate_agent2_output.py.

Usage:
    python3 validate_draft_catalog.py <math-catalog-dir>
    (expects <dir>/catalog/taxonomy.jsonl and <dir>/drafts/*.jsonl)
"""
import json
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from catalog_vocab import (
    SOURCE_LANGS, SKILL_KINDS, TASK_TYPES, UNMAPPED_REASONS, TAXONOMY_LEVELS,
)

# METHODOLOGY.md §10.3's full review lifecycle for a draft skill.
SKILL_STATUSES = {
    "pending_review", "needs_clarification", "approved", "rejected",
    "duplicate_of", "promoted",
}

DRAFT_SKILL_REQUIRED_KEYS = {
    "draft_id", "status", "reviewed_by", "review_notes", "duplicate_of", "promoted_to",
    "source_language", "textbook_id", "locator", "page_role", "proposed_skill",
    "no_exercises_found", "unmapped_reason", "overlap_candidates", "confidence",
    "uncertainty_note", "created_by", "created_at", "taxonomy_path",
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
TAXONOMY_NODE_REQUIRED_KEYS = {
    "taxonomy_id", "level", "grade", "parent", "slug", "title", "order", "status",
}
CONCEPT_REF_REQUIRED_KEYS = {"concept_id", "ru", "kk"}
METHOD_REF_REQUIRED_KEYS = {"method_id", "ru", "kk"}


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
                errors.append(f"{path}:{i+1} is not valid JSON: {e}")
    return records, errors


def validate(base_dir):
    errors = []

    def err(msg):
        errors.append(msg)

    taxonomy_path = os.path.join(base_dir, "catalog", "taxonomy.jsonl")
    draft_skills_path = os.path.join(base_dir, "drafts", "draft_skills.jsonl")
    draft_tax_path = os.path.join(base_dir, "drafts", "draft_taxonomy_proposals.jsonl")
    concepts_path = os.path.join(base_dir, "drafts", "pilot_concepts_reference.jsonl")
    methods_path = os.path.join(base_dir, "drafts", "pilot_methods_reference.jsonl")

    taxonomy_nodes, e = load_jsonl(taxonomy_path); errors.extend(e)
    draft_skills, e = load_jsonl(draft_skills_path); errors.extend(e)
    draft_tax, e = load_jsonl(draft_tax_path); errors.extend(e)
    concepts, e = load_jsonl(concepts_path); errors.extend(e)
    methods, e = load_jsonl(methods_path); errors.extend(e)

    # --- SNJ- promotion check (hard stop: nothing in drafts/ may be promoted) ---
    for path, records in [(draft_skills_path, draft_skills), (draft_tax_path, draft_tax)]:
        for i, rec in enumerate(records):
            for k, v in rec.items():
                if isinstance(v, str) and v.startswith("SNJ-"):
                    err(f"{path}[{i}].{k} contains a permanent SNJ- id ('{v}') - "
                        f"nothing in drafts/ may be promoted by this validator's rules")

    # --- taxonomy.jsonl: exactly the one human-seeded grade node ---
    taxonomy_ids = set()
    if len(taxonomy_nodes) != 1:
        err(f"{taxonomy_path} should contain exactly one record (the human-seeded "
            f"grade node) - found {len(taxonomy_nodes)}")
    for i, node in enumerate(taxonomy_nodes):
        missing = TAXONOMY_NODE_REQUIRED_KEYS - node.keys()
        if missing:
            err(f"{taxonomy_path}[{i}] missing keys: {sorted(missing)}")
            continue
        if node["level"] != "grade":
            err(f"{taxonomy_path}[{i}].level must be 'grade' - got {node['level']!r}")
        if node["parent"] is not None:
            err(f"{taxonomy_path}[{i}].parent must be null for a grade node")
        taxonomy_ids.add(node["taxonomy_id"])

    # --- draft_taxonomy_proposals.jsonl ---
    draft_tax_ids = set()
    for i, node in enumerate(draft_tax):
        where = f"{draft_tax_path}[{i}]"
        missing = DRAFT_TAXONOMY_REQUIRED_KEYS - node.keys()
        if missing:
            err(f"{where} missing keys: {sorted(missing)}")
            continue
        did = node["draft_taxonomy_id"]
        if did in draft_tax_ids:
            err(f"{where}.draft_taxonomy_id '{did}' is a duplicate")
        draft_tax_ids.add(did)
        if node["status"] != "pending_review":
            err(f"{where}.status must be 'pending_review' - got {node['status']!r}")
        if node["reviewed_by"] is not None:
            err(f"{where}.reviewed_by must be null")
        if node["promoted_to"] is not None:
            err(f"{where}.promoted_to must be null")
        if node["level"] not in ("topic", "subtopic"):
            err(f"{where}.level must be 'topic' or 'subtopic' (never 'grade') - got {node['level']!r}")

    # Parent graph: resolves to the grade node or another draft node, and is acyclic.
    all_tax_node_ids = taxonomy_ids | draft_tax_ids
    for i, node in enumerate(draft_tax):
        if "proposed_parent" not in node:
            continue
        if node["proposed_parent"] not in all_tax_node_ids:
            err(f"{draft_tax_path}[{i}].proposed_parent '{node['proposed_parent']}' "
                f"does not resolve to the grade node or another taxonomy proposal")

    def has_cycle():
        parent_of = {n["draft_taxonomy_id"]: n.get("proposed_parent") for n in draft_tax
                     if "draft_taxonomy_id" in n}
        for start in parent_of:
            seen = set()
            cur = start
            while cur in parent_of:
                if cur in seen:
                    return start
                seen.add(cur)
                cur = parent_of[cur]
        return None

    cyc = has_cycle()
    if cyc:
        err(f"draft_taxonomy_proposals.jsonl has a cycle in its parent graph starting at {cyc}")

    # --- pilot_concepts_reference.jsonl / pilot_methods_reference.jsonl ---
    concept_ids = set()
    for i, c in enumerate(concepts):
        missing = CONCEPT_REF_REQUIRED_KEYS - c.keys()
        if missing:
            err(f"{concepts_path}[{i}] missing keys: {sorted(missing)}")
            continue
        if c["concept_id"] in concept_ids:
            err(f"{concepts_path}[{i}].concept_id '{c['concept_id']}' is a duplicate")
        concept_ids.add(c["concept_id"])
        if not c["ru"] or not c["kk"]:
            err(f"{concepts_path}[{i}] ('{c['concept_id']}') must have non-empty ru and kk text")

    method_ids = set()
    for i, m in enumerate(methods):
        missing = METHOD_REF_REQUIRED_KEYS - m.keys()
        if missing:
            err(f"{methods_path}[{i}] missing keys: {sorted(missing)}")
            continue
        if m["method_id"] in method_ids:
            err(f"{methods_path}[{i}].method_id '{m['method_id']}' is a duplicate")
        method_ids.add(m["method_id"])
        if not m["ru"] or not m["kk"]:
            err(f"{methods_path}[{i}] ('{m['method_id']}') must have non-empty ru and kk text")

    # --- draft_skills.jsonl ---
    seen_draft_ids = set()
    for i, rec in enumerate(draft_skills):
        where = f"{draft_skills_path}[{i}]"
        missing = DRAFT_SKILL_REQUIRED_KEYS - rec.keys()
        if missing:
            err(f"{where} missing keys: {sorted(missing)}")
            continue

        did = rec["draft_id"]
        if not did or not isinstance(did, str):
            err(f"{where}.draft_id must be a non-empty string")
        elif did in seen_draft_ids:
            err(f"{where}.draft_id '{did}' is a duplicate")
        else:
            seen_draft_ids.add(did)

        status = rec["status"]
        if status not in SKILL_STATUSES:
            err(f"{where}.status must be one of {sorted(SKILL_STATUSES)} (§10.3) - "
                f"got {status!r}")

        # §10.3's lifecycle: pending_review is the only status with no reviewer yet.
        # Everything else means a Taxonomy Manager (or, as a documented pilot
        # allowance, a human directly via the review page) has looked at it.
        if status == "pending_review":
            if rec["reviewed_by"] is not None:
                err(f"{where}.reviewed_by must be null while status is 'pending_review'")
        elif rec["reviewed_by"] is None:
            err(f"{where}.reviewed_by must be set once status leaves 'pending_review' "
                f"(got status {status!r} with reviewed_by: null)")

        if status == "rejected" and not rec["review_notes"]:
            err(f"{where}.review_notes is required when status is 'rejected' (§10.3)")

        if status == "duplicate_of":
            if not rec["duplicate_of"]:
                err(f"{where}.duplicate_of must be set when status is 'duplicate_of'")
        elif rec["duplicate_of"] is not None:
            err(f"{where}.duplicate_of must be null unless status is 'duplicate_of'")

        if status == "promoted":
            if not rec["promoted_to"]:
                err(f"{where}.promoted_to must be set when status is 'promoted'")
        elif rec["promoted_to"] is not None:
            err(f"{where}.promoted_to must be null unless status is 'promoted'")

        if rec["source_language"] not in SOURCE_LANGS:
            err(f"{where}.source_language must be one of {sorted(SOURCE_LANGS)}")
        elif (rec["source_language"] == "kk" and rec["textbook_id"] != "SRC-TB-0001") or \
             (rec["source_language"] == "ru" and rec["textbook_id"] != "SRC-TB-0002"):
            err(f"{where}.source_language ({rec['source_language']!r}) does not match "
                f"textbook_id ({rec['textbook_id']!r})")

        if rec["page_role"] not in ("explanation", "exercise", "non_mathematical"):
            err(f"{where}.page_role is invalid: {rec['page_role']!r}")

        tp = rec["taxonomy_path"]
        if tp not in all_tax_node_ids:
            err(f"{where}.taxonomy_path '{tp}' does not resolve to the grade node or "
                f"any draft taxonomy proposal")

        confidence = rec["confidence"]
        if not isinstance(confidence, (int, float)) or not (0 <= confidence <= 1):
            err(f"{where}.confidence must be a number between 0 and 1")
        elif confidence < 0.7 and not rec["uncertainty_note"]:
            err(f"{where}: confidence {confidence} < 0.7 but uncertainty_note is empty")

        ps = rec["proposed_skill"]
        if not isinstance(ps, dict):
            err(f"{where}.proposed_skill must be an object")
            continue
        missing_ps = PROPOSED_SKILL_REQUIRED_KEYS - ps.keys()
        if missing_ps:
            err(f"{where}.proposed_skill missing keys: {sorted(missing_ps)}")
            continue
        if ps["skill_kind"] not in SKILL_KINDS:
            err(f"{where}.proposed_skill.skill_kind invalid: {ps['skill_kind']!r}")
        if ps["task_type"] not in TASK_TYPES:
            err(f"{where}.proposed_skill.task_type invalid: {ps['task_type']!r}")
        if not ps["title"] or not ps["definition"]:
            err(f"{where}.proposed_skill must have non-empty title and definition")

        if not isinstance(rec["overlap_candidates"], list):
            err(f"{where}.overlap_candidates must be a list")

    return errors, len(draft_skills), len(draft_tax)


def main():
    if len(sys.argv) != 2:
        print("usage: validate_draft_catalog.py <math-catalog-dir>", file=sys.stderr)
        sys.exit(2)
    base_dir = sys.argv[1]

    errors, n_skills, n_tax = validate(base_dir)
    if errors:
        for e in errors:
            print(f"::error::{e}")
        print(f"::error::{len(errors)} problem(s) found - rejecting this catalog.")
        sys.exit(1)

    print(f"OK: {n_skills} draft skill(s), {n_tax} draft taxonomy proposal(s) - all valid.")
    sys.exit(0)


if __name__ == "__main__":
    main()
