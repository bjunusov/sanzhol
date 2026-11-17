# Example: §10 draft skill proposals, in Kazakh

**What this is:** a worked example of the §10 draft-proposal JSON format introduced in
METHODOLOGY.md v1.1, so it's concrete rather than abstract.

**What this is not:** output from Agent 1's recent 25-page / 13-skill run. This file has
no access to that run's actual results (no tool here can read a GitHub Actions job
summary after the fact), so building the example from it would mean guessing at skill
names and page numbers - exactly what §0a forbids. Instead, this reuses two skills
(`P02`, `P03`) that are already written and already under review in
`math-catalog/pilot/PILOT-01.md` §5, converting their *existing, real* page references and
definitions into the new schema. Nothing below is invented; it is a reformatting of
already-reviewed content.

---

## Example 1 — composing a two-digit number from tens and ones (P02)

Source: `PILOT-01.md`, Lesson 2, p6 №2 - a tree diagram showing "2 онд. 8 бірл." that the
student writes and reads as a number, including the "6 онд. 0 бірл." case.

```yaml
draft_id: DRAFT-EXAMPLE-0001
status: pending_review
reviewed_by: null
review_notes: null
duplicate_of: null
promoted_to: null

source_language: kk
textbook_id: SRC-TB-0001
locator: { page: 6, number: "2", item: null }
page_role: exercise

proposed_skill:
  skill_kind: representational
  task_type: compose
  concepts_text: ["ондық", "бірлік", "екі таңбалы сан", "разряд"]
  method_text: "Разрядтық құрам: ондықтар мен бірліктерден сан құру"
  structural_conditions:
    - "ондықтары модельде (сызба/сурет) алдын ала топталған"
    - "бірлігі 0 болуы мүмкін (мыс. 6 онд. 0 бірл. = 60)"
  title: "Ондықтар мен бірліктер санынан екі таңбалы санды жазу"
  definition: >
    Берілген ондықтар мен бірліктер саны бойынша (модель, сурет, сызба немесе
    «a онд. b бірл.» жазбасы) сәйкес екі таңбалы санды жазу, оның ішінде бірліктері 0
    болатын жағдай.
  common_errors:
    - "60 орнына 6 деп жазу"
    - "«3 онд. 8 бірл.» үшін 308 деп жазу"
    - "цифрларды ауыстырып жазу"

no_exercises_found: false
unmapped_reason: null
overlap_candidates:
  - skill_id: "P03 (provisional - PILOT-01.md §5)"
    same_method: false
    note: >
      P03 кері бағытта жұмыс істейді: санды берілген жағдайда ондық/бірлік санын
      анықтау. Әдіс бағыты қарама-қарсы болғандықтан бөлек дағды ретінде қалады,
      біріктірілмейді (§5.1a).
confidence: 0.95
uncertainty_note: null
created_by: agent1_curriculum_analyst
created_at: 2026-11-14T00:00:00Z
```

## Example 2 — "No exercises found" page

Illustrates §10.2 for a page classified `explanation` where the model found no distinct,
assessable skill worth proposing (it would rather say so than invent one, per §0a).

```yaml
draft_id: DRAFT-EXAMPLE-0002
status: pending_review
reviewed_by: null
review_notes: null
duplicate_of: null
promoted_to: null

source_language: kk
textbook_id: SRC-TB-0001
locator: { page: 2, number: null, description: "exercise legend / icon key" }
page_role: non_mathematical

proposed_skill: null
no_exercises_found: false
unmapped_reason: null
overlap_candidates: []
confidence: 1.0
uncertainty_note: null
created_by: agent1_curriculum_analyst
created_at: 2026-11-14T00:00:00Z
```

Page 2 of this textbook is the icon legend (purpose/work-mode symbols), already recorded
in `PILOT-01.md` §1 as surface metadata, not as skills - so it is correctly a
`non_mathematical` page with no proposal, rather than being left out of the output.

---

## What a review decision looks like

The Skill Taxonomy Manager (Agent 2) would review `DRAFT-EXAMPLE-0001` against existing
catalog neighbours using §4.4, then update it in place - for example:

```yaml
status: approved
reviewed_by: agent2_skill_taxonomy_manager
review_notes: >
  Signature confirmed distinct from the proposed P03 overlap (opposite direction,
  §4.3 "inverse task"). No existing catalog skill matches. Ready for promotion.
```

Promotion to a permanent `SNJ-M-...` ID is a separate, human-approved step (§10.3,
§10.4 item 1) - `approved` alone does not create the catalog record.
