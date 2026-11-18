"""Shared controlled vocabularies for the Sanzhol math catalog, used by both
the Agent 1/Agent 2 pipeline validators and validate_draft_catalog.py, so the
two can't silently drift apart the way `unmapped_reason` once did between
them (see METHODOLOGY.md v1.2 changelog).
"""

SOURCE_LANGS = {"kk", "ru"}

SKILL_KINDS = {"conceptual", "procedural", "representational", "modelling", "reasoning"}

# METHODOLOGY.md §2.3's controlled vocabulary, plus the fixes already applied
# during PR #7's review (compose, decompose, name) and the additional terms
# the Grade 2 pilots actually use that §2.3 still doesn't list
# (find_missing, restore, substitute, apply) - flagged as a follow-up to add
# to METHODOLOGY.md §2.3 itself, same pattern as the earlier fix.
TASK_TYPES = {
    "compute", "simplify", "transform", "solve", "compare", "estimate", "convert",
    "construct", "measure", "represent", "read", "classify", "model", "prove",
    "verify", "count", "find_parameter", "compose", "decompose", "name",
    "find_missing", "restore", "substitute", "apply", "order", "decompose",
}

# §4.6's unmapped vocabulary.
UNMAPPED_REASONS = {
    "non_math", "needs_review", "open_project",
    "puzzle_or_game", "measurement_practical", "unusual_format",
}

TAXONOMY_LEVELS = {"grade", "topic", "subtopic"}

PAGE_ROLES = {"explanation", "exercise", "non_mathematical"}

# METHODOLOGY.md §11.2 - one entry per shape app.js's own renderer already knows how to
# draw and check. Required fields and the arithmetic identity each type must satisfy are
# enforced in validate_draft_exercises.py, not here.
# make_ten_steps and ten_frame were added in Milestone 2 at the product owner's request
# (worked "make 10" method for skill P60), with renderers built and tested in app.js.
EXERCISE_TYPES = {"choice", "visual", "input", "missing", "story", "make_ten_steps", "ten_frame"}
