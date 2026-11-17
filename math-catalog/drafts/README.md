# Grade 2 draft catalog - provenance and ledger

This folder turns the already-reviewed classification work in `math-catalog/pilot/
PILOT-01.md` and `PILOT-02.md` into real, structured, machine-validated data -
following `METHODOLOGY.md` v1.2 §10 (draft skill proposals) and §10.1a (draft
taxonomy proposals). **Nothing here is approved.** Every record is
`status: pending_review`, `reviewed_by: null`, `promoted_to: null` - the Skill
Taxonomy Manager (Agent 2, or a human) still has to review every one of these
before anything gets a permanent `SNJ-M-...` ID. Validate with:

```
python3 .github/scripts/validate_draft_catalog.py math-catalog
```

## What this is, and isn't

- **Transcription, not new classification.** Every skill, concept, method,
  confidence score, exclusion, and uncertainty note below is copied from the
  pilots - nothing was reclassified or newly judged. Where the pilots
  themselves flagged doubt (low confidence, "granularity to be confirmed",
  an F0x language-edition flag), that doubt is carried over verbatim.
- **One record per unique skill, not per exercise occurrence.** The pilots
  define each skill once (§4/§5 "Proposed skills"); the full exercise↔skill
  mapping table (which exercise maps to which skill, with what role) is a
  `sources/mappings.jsonl` concern (§3.6) - out of scope here, left for a
  future pass. Each skill's `locator` cites its first documented *primary*
  occurrence only.
- **68 skills total**: P01-P20 (Pilot 01, pages 1-7) + 48 of P21-P75 (Pilot 02,
  pages 8-33; the sparse gaps P27-30/P67-68/P73 were never assigned in the
  pilots at all, so there is nothing to materialize for them).

## Language

Kazakh-first, per METHODOLOGY.md §1a: every skill is `source_language: kk`
(textbook `SRC-TB-0001`) **except three** that only ever appear in a
Russian-edition mapping cell with no Kazakh counterpart at that locator:

| Skill | Why ru-sourced |
|---|---|
| P49 | Flag F03 - Russian edition asks a combinatorics question; the Kazakh edition has an unrelated logic-table task (P48) at the same exercise |
| P50 | Flag F03 - same exercise, the Russian edition's second sub-question ("all but five left") |
| P62 | Flag F14 - Russian edition asks an "increase by n" word problem; the Kazakh edition instead has the student compose an inverse problem (P61) at the same exercise |

A few skills (P61 in particular) are evidenced at *both* a Kazakh and a later
Russian locator - the canonical locator chosen is always the first one found,
reading the pilots top to bottom; the other occurrence is noted in that
skill's `uncertainty_note` for a future `sources/mappings.jsonl` pass to pick up.

## Taxonomy

`math-catalog/catalog/taxonomy.jsonl` contains exactly **one** record: the
Grade 2 root node (`TAX-0001`). This is the one deliberate exception to the
draft lifecycle in this whole pass - METHODOLOGY.md §10.1a is explicit that a
grade node is fixed and never proposed by an agent, and §10.4 names this exact
bootstrapping gap. Nothing else is promoted; no skill, concept, or method got
a permanent ID.

`math-catalog/drafts/draft_taxonomy_proposals.jsonl` holds 7 topics and 12
subtopics (19 records), `status: pending_review` like everything else,
grouped strictly from the pilots' own lesson structure - nothing invented
beyond how the textbook itself organizes these lessons:

- **NUMBERS_TO_100**: Place value; Counting and order
- **COMPARISON**: Number comparison
- **EXPRESSIONS_EQUATIONS**: Order of operations; Equations
- **ADDITION_SUBTRACTION_TO_100**: No regrouping; Crossing ten
- **WORD_PROBLEMS**: Simple problems; Part-whole and inverse problems
- **MEASUREMENT**: Length and units; Time
- **REASONING_AND_LOGIC**: Patterns and logic problems

## Known gaps in METHODOLOGY.md this pass ran into (not fixed here, flagged for a follow-up)

Found while transcribing - these are inconsistencies already in the
methodology document itself, not something this data introduces:

1. **`taxonomy_path` is referenced in §10.1's prose** ("a skill proposal's
   `taxonomy_path` may be either...") **but is missing from both the §10.1
   YAML example and `validate_agent1_output.py`'s required-keys set.** Added
   it here at the top level of each draft record (matching where §3.1 places
   it on the permanent schema) so the taxonomy actually connects to anything.
   Same gap-then-fix pattern as `unmapped_reason` (PR #9) and the
   `compose`/`decompose`/`name` task types (PR #7's review).
2. **§2.3's task-type vocabulary is still missing `find_missing`, `restore`,
   `substitute`, and `apply`** - all four are used by real, already-reviewed
   pilot skills (P17/P36, P39/P44, P46, P71). Added to
   `.github/scripts/catalog_vocab.py` for this validator; §2.3 itself should
   get the same small addition in a future METHODOLOGY.md PR.

## Ledger (pilot ID -> draft ID -> canonical locator)

| Pilot ID | Draft ID | Locator (page / number / item) |
|---|---|---|
| P01 | DRAFT-2026-11-17-0001 | p4 No2 а |
| P02 | DRAFT-2026-11-17-0002 | p4 No2 ә |
| P03 | DRAFT-2026-11-17-0003 | p5 No9 |
| P04 | DRAFT-2026-11-17-0004 | p5 No9 |
| P05 | DRAFT-2026-11-17-0005 | p6 No3 а,ә |
| P06 | DRAFT-2026-11-17-0006 | p7 No5 |
| P07 | DRAFT-2026-11-17-0007 | p5 No5 а |
| P08 | DRAFT-2026-11-17-0008 | p5 No5 ә |
| P09 | DRAFT-2026-11-17-0009 | p4 No2 б |
| P10 | DRAFT-2026-11-17-0010 | p5 No4 |
| P11 | DRAFT-2026-11-17-0011 | p7 No4 ә |
| P12 | DRAFT-2026-11-17-0012 | p4 No2 а |
| P13 | DRAFT-2026-11-17-0013 | p7 No4 а |
| P14 | DRAFT-2026-11-17-0014 | none - prerequisite-only in the sample |
| P15 | DRAFT-2026-11-17-0015 | p5 No7 |
| P16 | DRAFT-2026-11-17-0016 | p5 No7 |
| P17 | DRAFT-2026-11-17-0017 | p7 No8 |
| P18 | DRAFT-2026-11-17-0018 | p7 No6 а,ә |
| P19 | DRAFT-2026-11-17-0019 | p7 No7 |
| P20 | DRAFT-2026-11-17-0020 | p4 No1 |
| P21 | DRAFT-2026-11-17-0021 | p8 No2 |
| P22 | DRAFT-2026-11-17-0022 | p9 No5 |
| P23 | DRAFT-2026-11-17-0023 | p9 No6 |
| P24 | DRAFT-2026-11-17-0024 | p9 No7 |
| P25 | DRAFT-2026-11-17-0025 | p9 No9 |
| P26 | DRAFT-2026-11-17-0026 | p11 No4 |
| P31 | DRAFT-2026-11-17-0027 | p11 No9 |
| P32 | DRAFT-2026-11-17-0028 | p12 No2 |
| P33 | DRAFT-2026-11-17-0029 | p13 No5 |
| P34 | DRAFT-2026-11-17-0030 | p13 No8 |
| P35 | DRAFT-2026-11-17-0031 | p14 No2 |
| P36 | DRAFT-2026-11-17-0032 | p15 No7 |
| P37 | DRAFT-2026-11-17-0033 | p16 No1 |
| P38 | DRAFT-2026-11-17-0034 | p16 No2 |
| P39 | DRAFT-2026-11-17-0035 | p17 No4 |
| P40 | DRAFT-2026-11-17-0036 | p18 No1 |
| P41 | DRAFT-2026-11-17-0037 | p18 No3 |
| P42 | DRAFT-2026-11-17-0038 | p11 No4 |
| P43 | DRAFT-2026-11-17-0039 | p11 No4 |
| P44 | DRAFT-2026-11-17-0040 | p19 No4 |
| P45 | DRAFT-2026-11-17-0041 | p20 No1 |
| P46 | DRAFT-2026-11-17-0042 | p21 No4 |
| P47 | DRAFT-2026-11-17-0043 | p21 No6 |
| P48 | DRAFT-2026-11-17-0044 | p21 No9 (kk) |
| P49 | DRAFT-2026-11-17-0045 | p21 No9 а (ru) |
| P50 | DRAFT-2026-11-17-0046 | p21 No9 б (ru) |
| P51 | DRAFT-2026-11-17-0047 | p22 No1 |
| P52 | DRAFT-2026-11-17-0048 | p22 No4 |
| P53 | DRAFT-2026-11-17-0049 | p23 No5 |
| P54 | DRAFT-2026-11-17-0050 | p23 No5 |
| P55 | DRAFT-2026-11-17-0051 | p23 No6 |
| P56 | DRAFT-2026-11-17-0052 | p23 No6 (kk only, see uncertainty_note) |
| P57 | DRAFT-2026-11-17-0053 | p24 No1 |
| P58 | DRAFT-2026-11-17-0054 | p29 No6 а |
| P59 | DRAFT-2026-11-17-0055 | p25 No6 |
| P60 | DRAFT-2026-11-17-0056 | p26 No2 |
| P61 | DRAFT-2026-11-17-0057 | p26 No4 а (also seen ru p28 No4, see uncertainty_note) |
| P62 | DRAFT-2026-11-17-0058 | p26 No4 б (ru) |
| P63 | DRAFT-2026-11-17-0059 | p27 No6 |
| P64 | DRAFT-2026-11-17-0060 | p27 No6 |
| P65 | DRAFT-2026-11-17-0061 | p28 No2 |
| P66 | DRAFT-2026-11-17-0062 | p28 No2 |
| P69 | DRAFT-2026-11-17-0063 | p29 No8 ә (kk only) |
| P70 | DRAFT-2026-11-17-0064 | p30 No1 |
| P71 | DRAFT-2026-11-17-0065 | p30 No2 |
| P72 | DRAFT-2026-11-17-0066 | p30 No3 |
| P74 | DRAFT-2026-11-17-0067 | p33 No7 ә (kk only) |
| P75 | DRAFT-2026-11-17-0068 | p18 No2 (secondary occurrence only - never appears as primary in the sample) |

Draft IDs are stable once issued and are never renumbered, even if a future
review rejects or merges the skill they refer to (METHODOLOGY.md §10.1).
