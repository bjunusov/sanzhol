# Санжол Math Atomic Skill Catalog (work in progress)

A unified mathematics atomic skill catalog for Grades 1–11 in Kazakhstan, built for the four
Санжол agents (Curriculum Analyst, Skill Taxonomy Manager, Exercise Designer, App Developer).

**Status: pre-catalog.** Nothing here is final. All skill, concept and method IDs are
provisional (`P01`, `P02`, …) and will be renumbered to permanent `SNJ-M-000001…` /
`SNJ-MC-000001…` / `SNJ-MM-000001…` identifiers only after the methodology and pilot
classifications are approved.

## Contents

- **`METHODOLOGY.md`** — the classification methodology: entity types (concept / method /
  skill), record schemas, the rules for deciding whether two exercises share an atomic skill,
  duplicate-prevention workflow, and agent responsibilities.
- **`pilot/PILOT-01.md`** — first pilot: pages 4–7 of *Математика 2-сынып, 1-бөлім*
  (Оспанов и др., Атамұра 2022, Kazakh edition). Demonstrates the methodology on a small sample.
- **`pilot/PILOT-02.md`** — second pilot: pages 8–33 of the same textbook, Kazakh and Russian
  editions compared exercise by exercise. Flags every place where the two language editions are
  not mathematically equivalent, rather than assuming translations always share a skill.

## Next steps

1. Resolve the open questions listed at the end of each pilot document.
2. Approve (or amend) the methodology.
3. Begin issuing permanent IDs and creating the structured catalog files
   (`catalog/skills.jsonl`, `catalog/concepts.jsonl`, `catalog/methods.jsonl`,
   `catalog/prerequisites.jsonl`, `curriculum/*.jsonl`, `sources/*.jsonl` — see
   `METHODOLOGY.md` §8 for the planned layout).
