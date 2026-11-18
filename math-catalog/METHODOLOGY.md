# Санжол Mathematics Atomic Skill Catalog — Classification Methodology

Version: 1.2 (§10.1 schema fix — see §0 Changelog)
Scope: Mathematics, Grades 1–11, Republic of Kazakhstan
Languages: each skill is written in the language of the textbook it was read from
(kk or ru). Bilingual kk+ru text is never required up front — see §1a.

---

## 0. Changelog

### v1.2 (this revision)
A small, additive fix found while reviewing the GitHub Actions workflow that implements
this schema (PR #8): §10.1's draft record had no field for "this is an exercise page, but
it's a §4.6 case (puzzle, diagram that didn't map, measurement task, ...) rather than a
skill or a confirmed absence of exercises." The workflow had been carrying this as an
unofficial extra field (`unmapped_reason`) not defined here, which is exactly the kind of
schema drift this section exists to prevent. Added `unmapped_reason` to §10.1 as a normal
field (null unless a §4.6 reason applies), extended §10.2's table to cover it, and updated
the worked example. Nothing else changes; every record from v1.1 is still valid once this
one field is added as `null`.

### v1.1
Written after Agent 1's first real multi-page run (pages 1–25 of a Grade 2 Kazakh
textbook, 13 draft skills) surfaced gaps the pre-pilot version (v1.0) didn't cover.
Everything in v1.0 is kept unless noted below.

1. **Language (§1a, §3.1):** `title`/`definition`/`common_errors` no longer require both
   `kk` and `ru`. A skill is written once, in its source textbook's language. Bilingual
   text is added later, only when the same skill is independently confirmed from a
   textbook in the other language — and even then only after it passes §4.4, not
   automatically.
2. **Hierarchy (§3.1a, §10.1a, new):** `taxonomy_path` is no longer a free-text string. It
   is now a chain of real `taxonomy` node records (grade → topic → subtopic), so the
   hierarchy can be browsed and validated instead of only sorted as a string. §10.1a lets
   the Curriculum Analyst propose a new topic/subtopic (`draft_taxonomy_id`,
   `pending_review`) when none of the existing ones fit - reviewed the same way as a draft
   skill, never self-approved.
3. **Exercise coverage (§4.6):** made explicit that *every* exercise or page-level item
   touched in a run must produce exactly one record — mapped or unmapped — and the
   `unmapped` vocabulary was extended to name puzzles, diagrams, and measurement/practical
   tasks instead of forcing them all into `non_math`.
4. **Overlap vs. duplicate (§5.1a, new):** names the difference explicitly. Two skills
   that are related but differ in method are *overlap*, recorded and left open — never
   auto-merged. Only an identical signature (§4.4) is a true duplicate.
5. **Draft skill proposals (§10, new):** the JSON format the Curriculum Analyst (Agent 1)
   actually writes, with a stable `draft_id` and a `status` review lifecycle, reviewed by
   the Skill Taxonomy Manager (Agent 2) before anything is promoted to a permanent
   `SNJ-M-…` ID. This is new — v1.0 described the final catalog schema but not the
   draft stage that now produces it.
6. **Quality and uncertainty (§0a, new):** a short, prominent statement of the
   non-negotiable rule that already existed implicitly in §6 ("Curriculum Analyst...
   never does: create or edit skills"): never invent a page, exercise, or skill, and
   say so explicitly instead of guessing when unsure.

Source references, solving-method, and prerequisite requirements (§3.4, §3.3, §3.6) were
already covered in v1.0 and are unchanged, beyond the small locator clarification in
§3.6 for items with no exercise number.

---

## 0a. Non-negotiable quality rules

These apply to every agent, in every run, with no exception:

1. **Never invent a source.** A `locator` (textbook, page, exercise number) must point to
   something the agent actually read in that run. If an agent cannot verify where a skill
   came from, it does not guess — it sets `status: needs_clarification` and says why.
2. **Never invent a skill.** A skill is proposed only when the agent can point to a
   specific page (and exercise, when one exists) that demonstrates it. "This type of
   textbook usually has a skill like..." is not a basis for a proposal.
3. **Nothing is silently skipped.** Every page and every exercise an agent reads produces
   a record — mapped, "no exercises found," or `unmapped` with a reason (§4.6, §10).
4. **Uncertainty is reported, not resolved by guessing.** Low confidence, an ambiguous
   page, or a possible duplicate are all recorded explicitly (`confidence`,
   `uncertainty_note`, `overlap_candidates`) for a human or the Taxonomy Manager to decide.

---

## 1. Core principles

1. **Master catalog and sources are separate.** The master catalog defines concepts, methods
   and skills. Textbooks, exercises and their references live in a separate source store
   and point *into* the catalog. Catalog records never contain textbook data.
2. **IDs are permanent and never reused.** An ID is never reassigned, even after a merge or
   retirement. IDs carry no meaning: they do not encode grade, topic or official objective code.
3. **Concepts, methods and skills are different kinds of entity** (see §2).
4. **A new skill needs a structural reason** (§4). Numbers, wording, context, language,
   answer format and publisher never create a new skill.
5. **Official curriculum objectives are linked, not embedded.** They form their own entity
   set with their own codes and are joined to skills through a crosswalk.
6. **Nothing is deleted.** Records are deprecated or merged, and old references are redirected.

---

## 1a. Monolingual-first skills

A skill is authored in **one** language: whichever language the textbook it was read from
is written in. There is no requirement to produce the other language at the same time.

- `title`, `definition`, and each entry in `common_errors` carry only the key for the
  language actually used (`kk:` *or* `ru:`, not necessarily both).
- The skill record adds `source_language: kk | ru` so this is explicit without having to
  check which key is present.
- **Bilingual text is an enrichment, added later, never a precondition.** If a
  Grade 2 Russian textbook is processed afterwards and an exercise's signature matches an
  existing kk-only skill under the normal §4.4 tests (language is already a listed surface
  feature, §4.2), the Taxonomy Manager adds the `ru` text to the *same* skill record. If the
  tests do **not** match — most often because the method differs — the Russian material
  gets its own skill, not a forced translation of the Kazakh one.
- This does not relax §4.4 in any way: two language editions of "the same" exercise are
  still checked for mathematical equivalence (as Pilot 02 already does for kk/ru editions
  of the same textbook), not assumed equivalent because they are the same page number.

---

## 2. Entity types

| Entity | ID format | What it is | Assessable on its own? |
|---|---|---|---|
| **Concept** | `SNJ-MC-000001` | A mathematical object, property or relation (e.g. "common fraction", "linear equation", "parallel lines"). | No |
| **Method** | `SNJ-MM-000001` | A reusable solution procedure or reasoning technique (e.g. "reduction to a common denominator", "substitution", "discriminant formula"). | No |
| **Skill** | `SNJ-M-000001` | An atomic, assessable competency: performing a specific **task type** on specific **concept(s)** using a specific **method**, under defined **structural conditions**. | **Yes** |
| Official objective | source code, e.g. `5.1.2.4` + program edition | A learning objective from the Kazakhstan typical curriculum (типовая учебная программа / үлгілік оқу бағдарламасы). | n/a (external) |
| Textbook | `SRC-TB-0001` | A bibliographic source (one physical volume / part). | n/a |
| Exercise reference | `SRC-EX-0001-000001` | One exercise or sub-item in a textbook. | n/a |

The `SNJ-M-` series contains **skills only**. Each of the three catalog series (`SNJ-M`,
`SNJ-MC`, `SNJ-MM`) has its own counter, issued sequentially by the Skill Taxonomy Manager.
The first skill is `SNJ-M-000001`.

### 2.1 How the three relate

```
Concept(s) ──┐
             ├──►  SKILL = task type × concept(s) × method × structural conditions
Method ──────┘
                   SKILL ──(prerequisite)──► SKILL
```

- A **concept** answers *"what mathematical object is this about?"*
- A **method** answers *"how is it solved?"*
- A **prerequisite skill** answers *"what must the student already be able to do?"*

Prerequisites are always **skill → skill** edges. Concepts and methods are never
prerequisites themselves. If understanding a concept is required, that understanding is
expressed as a **conceptual skill** (§2.2), and the edge points to it.

### 2.2 Skill kinds

| `skill_kind` | Meaning | Example (title only) |
|---|---|---|
| `conceptual` | Recognise, define, represent, compare or classify a concept | Recognise a linear equation in one variable |
| `procedural` | Carry out a method to get a result | Solve ax + b = c |
| `representational` | Translate between representations (text ↔ symbols ↔ graph ↔ table ↔ drawing) | Build the graph of y = kx + b from its formula |
| `modelling` | Turn a real-world situation into a mathematical model | Write an equation for a motion word problem |
| `reasoning` | Justify, prove, check, or find a counterexample | Prove that two triangles are congruent (SAS) |

### 2.3 Task types (controlled vocabulary, extendable by the Taxonomy Manager)

`compute`, `simplify`, `transform`, `solve`, `compare`, `estimate`, `convert`, `construct`,
`measure`, `represent`, `read`, `classify`, `model`, `prove`, `verify`, `count`,
`find_parameter`, `compose`, `decompose`, `name`, `find_missing`, `restore`, `substitute`,
`apply`.

*(`compose`, `decompose`, and `name` were missing from the v1.0 list even though Pilot 01
already uses them — P02 `compose`, P03 `decompose`, P11 `name`. Added here so §10 drafts
built from real pilot skills, like this revision's own worked example, don't reference an
undeclared task_type. `find_missing`, `restore`, `substitute`, and `apply` were a second,
later gap: Pilot 02 (P21–P75) already uses all four — P17/P36 `find_missing`, P39/P44
`restore`, P46 `substitute`, P71 `apply` — found while materializing the Grade 2 pilot
content into real draft data. This list is now audited against both pilots' full skill
sets.)*

---

## 3. Record schemas

### 3.1 Skill (master catalog)

```yaml
skill_id: SNJ-M-000001
status: active                # draft | active | deprecated | merged
merged_into: null             # skill_id when status = merged
replaced_by: []               # skill_ids when a deprecated skill was split
version: 1                    # increments on any change to definition or scope
taxonomy_path: G2.NUMBERS_TO_100.PLACE_VALUE  # must resolve to a real subtopic node, §3.1a
source_language: kk           # kk | ru - the textbook language this skill was authored from
skill_kind: procedural
task_type: solve
concepts: [SNJ-MC-000010]
method: SNJ-MM-000004         # null for conceptual skills where no method applies
structural_conditions:        # the features that define this skill's boundaries
  - "variable appears on one side only"
  - "no brackets"
  - "coefficients: integers or common fractions"
title:                        # §1a: write only in source_language; add the other key
  kk: "..."                   # later only once independently confirmed, never required now
definition:
  kk: "..."
scope:
  includes: ["..."]
  excludes:                   # each exclusion names the neighbouring skill that covers it
    - { condition: "variable on both sides", skill: SNJ-M-0000xx }
cognitive_level: apply        # know | apply | reason
complexity: 2                 # 1–5, intrinsic to the skill, independent of grade
grade_typical: 6              # first taught in the KZ curriculum
common_errors:
  - { kk: "..." }             # same rule as title/definition - one language is enough
mastery_evidence: "≥3 of 4 items correct across varied coefficient types"
exemplar: "3x − 5 = 16"       # written for the catalog; never copied from a textbook
created: 2026-11-01
changelog: []
```

### 3.1a Taxonomy node (hierarchy)

Formalizes `taxonomy_path`: it is a chain of real node records, not a free-text string.

```yaml
taxonomy_id: TAX-0042
level: subtopic                # grade | topic | subtopic
grade: 2                       # set directly on grade-level nodes; subtopics inherit it
                                # from their ancestors - recorded here too for fast lookups
parent: TAX-0010                # null only for a grade-level node
slug: PLACE_VALUE                # short, stable, used to build taxonomy_path strings
title: "Орын мәні (ондық/бірлік құрамы)"  # editorial label; written by whoever maintains
                                           # the taxonomy, bilingual is fine here since it
                                           # is not sourced from one specific textbook page
order: 20                        # display order among siblings
status: active                  # active | deprecated
```

A skill's `taxonomy_path` is the dotted chain of ancestor `slug`s from its grade node down
to its subtopic node (e.g. `G2.NUMBERS_TO_100.PLACE_VALUE`). It must resolve to a real
`subtopic`-level node - the Skill Taxonomy Manager rejects a skill whose `taxonomy_path`
doesn't exist yet, rather than letting it live as an orphaned string. Reorganising the
tree (renaming a topic, moving a subtopic under a different topic) never changes a skill's
`skill_id`, matching the existing "navigation only" principle from v1.0.

### 3.2 Concept

```yaml
concept_id: SNJ-MC-000010
title: { kk: "...", ru: "..." }
definition: { kk: "...", ru: "..." }
broader: SNJ-MC-000002        # optional is-a / part-of hierarchy
status: active
```

### 3.3 Method

```yaml
method_id: SNJ-MM-000004
title: { kk: "...", ru: "..." }
description: { kk: "...", ru: "..." }   # the actual steps, in order - specific enough that
                                         # someone could follow them to solve an exercise,
                                         # not just a restatement of the method's title
applies_to_concepts: [SNJ-MC-000010, ...]
status: active
```

### 3.4 Prerequisite edge

```yaml
from: SNJ-M-000003            # the prerequisite
to:   SNJ-M-000001            # the dependent skill
strength: required            # required | supporting
rationale: { ru: "...", kk: "..." }
```

Rules: only **direct** prerequisites are stored, and the graph must stay acyclic. An edge
that is already implied through another path is rejected as redundant. A skill may not have
a prerequisite with a higher `grade_typical` unless a justification is recorded.

### 3.5 Official curriculum objective and crosswalk

```yaml
# objective
objective_code: "6.2.2.3"
program_edition: "<order / year of the typical curriculum>"
grade: 6
text: { kk: "...", ru: "..." }

# crosswalk (many-to-many)
skill_id: SNJ-M-000001
objective_code: "6.2.2.3"
program_edition: "..."
relation: covers              # covers | partially_covers | supports
```

### 3.6 Source store (kept separately from the catalog)

```yaml
# textbook
textbook_id: SRC-TB-0001
title: "..."
authors: [...]
publisher: "..."
year: 2021
edition: "..."
language: kk                  # kk | ru
grade: 6
part: 1
input_format: scan            # pdf_text | scan | text
file_ref: "sources/raw/SRC-TB-0001.pdf"

# exercise reference
exercise_id: SRC-EX-0001-000123
textbook_id: SRC-TB-0001
locator: { page: 87, section: "§4.3", number: "512", item: "в" }
# number: null when the item has no visible exercise number (a labelled diagram, a
# continuous explanatory passage, a page-level activity) - add a short "description"
# instead of inventing a number: { page: 23, number: null, description: "sector diagram
# above Lesson 15" }.
textbook_level: B             # the textbook's own A/B/C or similar level
surface:
  answer_format: open         # open | choice | fill | match | true_false | construct
  context: word_problem       # pure | word_problem | real_data | geometric_figure
  number_domain: fractions
extraction:
  method: ocr                 # text_layer | ocr | manual
  ocr_confidence: 0.94
  needs_review: false
text_ref: "sources/text/SRC-EX-0001-000123.txt"   # original text stored here only

# exercise → skill mapping
exercise_id: SRC-EX-0001-000123
skill_id: SNJ-M-000001
role: primary                 # primary | secondary
confidence: 0.9
mapped_by: curriculum_analyst
reviewed_by: skill_taxonomy_manager
catalog_release: 2026.11
```

**Two separate difficulty measures:**
- `skill.complexity` (1–5) describes how much the competency itself demands.
- `exercise.textbook_level` and `exercise.surface` describe how hard one particular
  exercise is. Easy and hard exercises can map to the same skill.

---

## 4. Rules for deciding whether two exercises are the same skill

### 4.1 The skill signature

Every exercise is reduced to a signature:

```
⟨ skill_kind, task_type, concept(s), method, structural_conditions ⟩
```

Two exercises **belong to the same skill if and only if their signatures match** and the
tests in §4.4 confirm it.

### 4.2 Features that NEVER create a new skill (surface features)

These are recorded on the exercise (`surface`) and never on the skill:

- the specific numbers, or larger numbers, when the procedure stays the same
- wording, story context, characters, units
- language (kk / ru)
- notation variants (`:` vs `÷`, `·` vs `×`, decimal comma)
- answer format (multiple choice, open, fill-in)
- textbook, publisher, edition, grade in which the exercise appears
- extra calculation load without a new step type
- the textbook's difficulty label (A/B/C)

### 4.3 Features that DO create a new skill (structural features)

| Change | Example |
|---|---|
| **Different method** | Quadratic by factoring vs. by discriminant vs. by Vieta's theorem |
| **New prerequisite needed** | Adding fractions with the same denominator vs. different denominators |
| **Structural condition changes the steps** | x on one side vs. on both sides; with vs. without brackets |
| **Inverse task** | Find p% of a number vs. find a number from its p% |
| **Different skill kind** | Recognise a linear function vs. graph it vs. model a situation with it |
| **Number domain changes the procedure** | Whole-number vs. negative-number addition (sign rules are new). *Not* 2-digit vs. 3-digit addition with regrouping (same procedure). |
| **Different diagnostic mistake** | Errors that need a different teacher correction |

### 4.4 Decision tests (applied in this order)

1. **Transfer test.** Can a student who has mastered exercise A solve B with no new
   knowledge or procedure? If not, the skills differ.
2. **Prerequisite test.** Do A and B have exactly the same direct prerequisite skills?
   If not, the skills differ.
3. **Method test.** Is the expected method the same? If a textbook explicitly asks for a
   different method ("solve by substitution"), the method in the signature changes.
   If any method is accepted, map to the method the section teaches and record the
   alternatives as `secondary`.
4. **Diagnosis test.** Would a failure on B be corrected in the same way as a failure on A?
   If not, the skills differ.
5. **Grain-size test.**
   - *Too coarse:* the skill can't be learned in about 1–2 lessons, or the Exercise Designer
     can't write 3–5 items for it that are interchangeable. Then split it.
   - *Too fine:* the skill can't be assessed on its own, or it never appears without a
     neighbouring skill and has no distinct error. Then merge it into that neighbour.
6. **Scope check.** Does the exercise fall inside an existing skill's `scope.includes` and
   outside its `excludes`? If so, reuse that skill.

### 4.5 Composite exercises

- Assign **one `primary` skill**: the step the exercise was placed in that section to practise.
- Assign **`secondary` skills** for the other steps it requires.
- Do **not** create combined skills such as "word problems solved by systems of equations".
  The only exception is when the integration itself is a taught method with its own
  characteristic errors. Such a skill then lists its component skills as prerequisites.

### 4.6 Exercises that cannot be mapped

**Every exercise and every page-level item an agent reads produces exactly one record -
mapped, or `unmapped` with a reason. None may be silently skipped or left out of the
output because they looked hard to classify.** If a requested page turns out to contain
no exercises at all, the agent states that plainly ("No exercises found on page N")
instead of omitting the page from its report.

`unmapped` reasons (extend this list rather than forcing something into `non_math`):

- `non_math` - reading instructions only, decorative illustrations, a cover or
  table-of-contents page.
- `needs_review` - the OCR is unclear, or the intent is genuinely unclear from the page.
- `open_project` - open-ended or project tasks that don't fit `modelling` or `reasoning`.
- `puzzle_or_game` - crosswords, mazes, anagram-style number-name puzzles (e.g. Pilot 02's
  p19 №8, a language puzzle on number names) - mathematical in theme but not an assessable
  skill as written.
- `measurement_practical` - hands-on/physical measurement tasks with no single checkable
  textbook answer (e.g. "measure your desk").
- `unusual_format` - anything else that doesn't fit the categories above (a format not yet
  seen). Record what the format actually is in a note; don't force it into `non_math`.

Not every unusual-looking item is unmapped: a diagram or chart can often still be read and
mapped normally (Pilot 02's p23 №5, a sector-diagram reading exercise, mapped cleanly to
existing skills). `unmapped` is for when a real attempt at mapping still fails, not a
shortcut for anything that isn't a plain word problem.

---

## 5. Duplicate prevention and catalog changes

### 5.1 Before creating a new skill
The Skill Taxonomy Manager must:
1. Search existing skills by taxonomy path, concept, method and the meaning of the definition (kk and ru).
2. Compare the candidate with its 3–5 nearest neighbours using §4.4, and record the result.
3. Write the scope boundaries **on both sides**: the new skill's `excludes` and each
   neighbour's `excludes` must point to each other.
4. Issue the next ID in the series. IDs are issued only by the Skill Taxonomy Manager.

### 5.1a Overlap is not duplication

Two skills can be *related* - same concept, same general topic, even the same textbook
section - without being the same skill. That is **overlap**, not duplication, and it is
never auto-merged:

- Record it as `overlap_candidates` on the newer skill (or draft proposal, §10):
  `{ skill_id, same_method: true|false, note }`.
- If `same_method` is `false` - the single most common case, per §4.3's "different method"
  rule - the skills **stay separate**. This needs no further action; it is the expected,
  correct outcome, not a pending task.
- Only when the full signature matches, confirmed by all of §4.4, is it a **duplicate**,
  and only then does §5.2's Merge operation apply.
- An agent proposing "these look like the same skill" is a candidate for the Taxonomy
  Manager to evaluate, not an instruction to merge. Merging is a decision the Taxonomy
  Manager records explicitly (§5.2), with the §4.4 trace kept for audit.

### 5.2 Change operations

| Operation | Effect |
|---|---|
| **Clarify** | Wording improves and the meaning is unchanged. `version` increments and the ID is kept. |
| **Merge** | A duplicate gets `status: merged, merged_into: <survivor>`. Mappings are redirected and the ID stays reserved. |
| **Split** | The old skill gets `status: deprecated, replaced_by: [new IDs]`. Every mapping must be re-assigned. |
| **Retire** | The skill gets `status: deprecated` with a reason. The ID stays reserved. |

Every change is recorded in `changelog` with a date, the agent and the reason.

### 5.3 Releases
The catalog is published in dated releases (`2026.11`, ...). The app works against a
release and never against a working draft. Each release contains a redirect table
(merged/deprecated ID → current ID).

---

## 6. Agent responsibilities

| Agent | Owns | Reads | Never does |
|---|---|---|---|
| **Curriculum Analyst** | Source store: textbook records, ingestion (PDF text layer / OCR for kk+ru scans / plain text), exercise references, *draft skill proposals* (§10, `status: pending_review`), *draft taxonomy node proposals* (§10.1a, new topics/subtopics, `status: pending_review`), *proposed* exercise→skill mappings, official objective records, *proposed* crosswalk links | Master catalog | Create or edit skills or taxonomy nodes; issue IDs; approve, reject, or promote its own (or anyone's) draft |
| **Skill Taxonomy Manager** | Master catalog: concepts, methods, skills, taxonomy tree, prerequisite graph, ID issuing, review of draft skill and taxonomy proposals (§10, §10.1a: `approved` / `rejected` / `needs_clarification` / `duplicate_of`) and all mappings and crosswalk links, merges and splits, releases | Everything | Copy textbook text into the catalog; promote a draft skill or taxonomy node to a permanent ID without a human sign-off (§10.3, §10.1a) |
| **Exercise Designer** | Original Санжол exercises (a separate store with its own IDs, `SNJ-EX-...`), tagged with skill IDs; grain-size feedback (reports skills that are too coarse or too fine) | Released catalog, mappings (to see how textbooks vary a skill) | Copy or lightly paraphrase textbook exercises; edit skills |
| **Санжол App Developer** | App data model, import of releases, resolution of redirects, use of the prerequisite graph for sequencing | Released catalog, crosswalk, Санжол exercises | Edit catalog data; depend on taxonomy paths or titles as keys |

**Workflow for one textbook section:**
Ingest → extract exercises → build a signature for each exercise → match against the
catalog (reuse an existing skill, or write a §10 draft proposal with `status:
pending_review`) → Taxonomy Manager runs the §4.4 tests on each draft → `approved`,
`rejected`, `needs_clarification`, or `duplicate_of` → a human approves promotion of
`approved` drafts to permanent IDs (§10) → add prerequisite edges → link official
objectives → validate the graph → release.

---

## 7. Handling source formats

| Format | Processing | Quality record |
|---|---|---|
| PDF with a text layer | Extract the text and keep the page coordinates | `extraction.method: text_layer` |
| Scanned PDF / images | OCR with Kazakh and Russian models; formulas reviewed separately | `ocr_confidence`; anything below 0.85, and any formula, is set to `needs_review` |
| Plain text | Used as is; page and number are provided by the user | `extraction.method: manual` |

Original exercise texts and page images stay in `sources/` and are used only for analysis.
They are never published inside the catalog or the app.

---

## 8. Planned repository layout

```
sanjol-math-catalog/
  METHODOLOGY.md
  catalog/                 # master catalog (Taxonomy Manager only)
    concepts.jsonl
    methods.jsonl
    skills.jsonl
    prerequisites.jsonl
    taxonomy.jsonl
    id_registry.jsonl      # every ID ever issued, including retired ones
  curriculum/
    objectives.jsonl
    crosswalk.jsonl
  drafts/                  # §10 - Curriculum Analyst writes here, never into catalog/
    draft_skills.jsonl
  sources/                 # separate from the catalog
    textbooks.jsonl
    exercises.jsonl
    mappings.jsonl
    raw/  text/
  schema/                  # JSON Schemas + validation scripts
  releases/
```

---

## 9. Pilot protocol (before any full textbook is processed)

1. The user provides a small sample: about 2–4 pages.
2. Each exercise is classified with a visible signature and decision trace (§4.4).
3. Output: proposed concepts, methods and draft skills (§10, written in the source
   textbook's language per §1a), prerequisite edges, exercise references and mappings,
   and links to official objectives where available.
4. The user reviews the result. The methodology is adjusted if needed, and only then do
   the catalog files and the ID sequence start (`SNJ-M-000001`).

---

## 10. Draft skill proposals (Curriculum Analyst → Skill Taxonomy Manager review)

v1.0 described only the final catalog schema (§3.1), as if a skill arrived there complete.
In practice the Curriculum Analyst (Agent 1) proposes it first, from one actual reading of
one actual textbook, and the Skill Taxonomy Manager (Agent 2) reviews it before anything
permanent is created. This section is that missing middle step.

### 10.1 Schema

```yaml
draft_id: DRAFT-2026-11-14-0007   # <date agent ran>-<sequence within that run>
                                  # stable once issued - never renumbered, even on rejection
status: pending_review           # pending_review | needs_clarification | approved |
                                  # rejected | duplicate_of | promoted
reviewed_by: null                # set by the Taxonomy Manager when status leaves
                                  # pending_review
review_notes: null
duplicate_of: null               # a skill_id, set only when status = duplicate_of
promoted_to: null                # the permanent SNJ-M-... ID, set only when status =
                                  # promoted (requires human approval - see §10.3)

source_language: kk               # kk | ru - must match the textbook actually read
textbook_id: SRC-TB-0001
locator: { page: 6, number: "2", item: "ә" }   # number: null per §3.6 when none exists
page_role: exercise               # explanation | exercise | non_mathematical
taxonomy_path: TAX-0010            # a real taxonomy_id (§3.1a), OR a draft_taxonomy_id
                                    # (§10.1a) when no existing topic/subtopic fits yet -
                                    # see the note below the example

proposed_skill:                   # null when page_role has nothing to propose (§10.2)
  skill_kind: representational
  task_type: compose
  concepts_text: ["екі таңбалы сан", "ондық-бірлік құрамы"]   # free text for now - not
                                                               # yet linked to catalog IDs
  method_text: "Ондықтар мен бірліктерден сан құру"
  structural_conditions: ["ондықтары модельде топталған", "бірлігі 0 болуы мүмкін"]
  title: "Ондықтар мен бірліктер санынан екі таңбалы санды жазу"
  definition: "..."
  common_errors: ["..."]

no_exercises_found: false         # true when page_role = exercise but none were present
unmapped_reason: null              # null when mapped/not-applicable, else one of §4.6's
                                   # vocabulary: non_math | needs_review | open_project |
                                   # puzzle_or_game | measurement_practical | unusual_format.
                                   # proposed_skill must be null whenever this is set.
overlap_candidates: []            # [{ skill_id, same_method: true|false, note }] - §5.1a;
                                   # never a merge instruction by itself
confidence: 0.85                  # 0-1
uncertainty_note: null            # REQUIRED (non-null) whenever confidence < 0.7, or
                                   # page_role / proposed_skill is in any way uncertain
created_by: agent1_curriculum_analyst
created_at: 2026-11-14T18:05:00Z
```

A skill proposal's `taxonomy_path` may be either a real, existing `taxonomy_id` chain
(§3.1a) or a `draft_taxonomy_id` from §10.1a below, when no existing topic/subtopic fits.
Referencing a draft node this way never approves it - see §10.1a.

### 10.1a Draft taxonomy node (proposing a new topic or subtopic)

§3.1a requires a skill's `taxonomy_path` to resolve to a real node, but the Curriculum
Analyst reads textbook pages before any human has necessarily built out the full topic
tree for that grade. This is how it proposes a **new** topic or subtopic without that
proposal being approved just by existing - the same `pending_review` pattern as §10.1,
applied to the hierarchy instead of to a skill:

```yaml
draft_taxonomy_id: DRAFT-TAX-2026-11-16-0001   # <date>-<sequence>, stable once issued
status: pending_review          # pending_review | needs_clarification | approved |
                                 # rejected | promoted
reviewed_by: null
review_notes: null
promoted_to: null                # the permanent taxonomy_id (§3.1a), once promoted

level: subtopic                  # topic | subtopic only - grade nodes (1-11) are fixed
                                  # and are never proposed by an agent
proposed_parent: TAX-0010         # an existing taxonomy_id, OR another draft_taxonomy_id
                                   # (a subtopic may be proposed under a topic that is
                                   # itself still pending_review)
proposed_slug: PLACE_VALUE
proposed_title: "Орын мәні (ондық/бірлік құрамы)"
rationale: "Қолданыстағы бөлімшелердің ешқайсысына сәйкес келмейтін дағды табылды."
created_by: agent1_curriculum_analyst
created_at: 2026-11-16T00:00:00Z
```

Rules, mirroring §10.3 exactly so there is only one pattern to remember:

- The Curriculum Analyst may only write `pending_review`. It never approves, rejects, or
  promotes its own (or anyone else's) taxonomy proposal - same restriction as §10.3 for
  skills, and for the same reason: proposing new structure is cheap and useful; deciding
  whether it's *actually* new (vs. a duplicate topic under a different name, or too narrow
  to be its own subtopic) needs the same review a skill gets.
- Referencing a `draft_taxonomy_id` from a skill proposal (§10.1) does **not** approve the
  taxonomy node. The skill stays linked to a *pending* location until the node itself is
  reviewed - it is not blocked waiting for that, but it is not final either.
- Promotion (issuing the permanent `taxonomy_id`) requires the same human approval as a
  skill's promotion (§10.3) - a topic/subtopic is structural for the whole catalog, not a
  single skill's property, so it deserves at least as much scrutiny.

### 10.2 What every page produces

Matching §0a and §4.6, a draft record is written for **every** page an agent reads, not
only the pages that yield a skill:

| `page_role` | `proposed_skill` | `no_exercises_found` | `unmapped_reason` |
|---|---|---|---|
| `exercise`, a skill found | the proposal | `false` | `null` |
| `exercise`, nothing found | `null` | `true` | `null` |
| `exercise`, a §4.6 case (puzzle, diagram that didn't map, measurement task, etc.) | `null` | `false` | the §4.6 reason |
| `explanation` (teaches a concept, no practice items) | the proposal, if the explanation itself demonstrates a distinct skill; otherwise `null` with a note | `false` | `null` |
| `non_mathematical` (cover, table of contents, decoration) | `null` | `false` | `null` (or `non_math` - either is acceptable, both mean the same thing here) |

A page's outcome must always be explained by exactly one of these three signals
(`proposed_skill` set, `no_exercises_found: true`, or `unmapped_reason` set) - leaving all
three at their "nothing happened" value (`null`/`false`/`null`) on an `exercise` or
`explanation` page is rejected as unexplained, the same silent-skip §4.6 already forbids.

### 10.3 Review lifecycle

- **`pending_review`** - the only status the Curriculum Analyst may write. It never sets
  any other status, and never promotes its own draft.
- **`needs_clarification`** - the Taxonomy Manager sets this when it cannot decide from
  the draft alone (missing context, ambiguous locator, unclear structural conditions).
  `review_notes` says what is missing. This returns to a human or to a follow-up
  Curriculum Analyst run with more source context - it does not advance on its own.
- **`approved`** - the Taxonomy Manager has run §4.4 against the catalog and the draft's
  own neighbours and found no issue. This does **not** create the catalog skill by itself.
- **`rejected`** - not a distinct, assessable skill (too coarse, too fine, or genuinely not
  mathematics per §4.6). `review_notes` is required. The record is kept, never deleted
  (Core Principle 6) - rejections are part of the audit trail.
- **`duplicate_of`** - the full §4.4 signature matches an existing skill exactly. Sets
  `duplicate_of: <skill_id>`. This is distinct from `overlap_candidates` (§5.1a), which is
  for related-but-different skills and is never auto-resolved this way.
- **`promoted`** - a permanent `SNJ-M-...` ID has been issued and `promoted_to` is set.

**Promotion requires an explicit human approval**, not just the Taxonomy Manager's own
`approved` status - flagged in §10.4 as a decision you may want to revisit once Agent 2's
review quality has a track record.

### 10.4 Decisions that need your approval

This methodology update makes a few calls that are reasonable defaults, not inevitable
ones. Worth confirming explicitly:

1. **Promotion gate (§10.3).** `approved` by Agent 2 is not enough on its own to mint a
   permanent ID - a human has to also sign off. This is the safest starting point but adds
   a manual step to every single skill. You may want to let Agent 2 promote on its own
   once you trust it, or keep the gate only for certain cases (e.g. anything below a
   confidence threshold).
2. **Bilingual enrichment stays opt-in (§1a).** A kk-only skill never gets `ru` text added
   automatically just because a Russian textbook exercise matches it later - someone has
   to confirm it reads naturally, not just mathematically equivalently. If you'd rather
   have Agent 2 add the translation automatically on a confirmed match, that's a small
   change to §1a.
3. **`taxonomy_path` now requires a real node (§3.1a), but Agent 1 can propose a new one
   (§10.1a).** For the very first run, before even the grade 2 node itself exists, someone
   still needs to seed that one root node manually. From then on, Agent 1 proposes new
   topics/subtopics itself via `draft_taxonomy_id` - it does not need to wait for a human
   to pre-build the tree, but every proposed node still needs the same review a skill
   gets (§10.1a) before it's promoted. Confirm this two-step (one manual seed, then
   agent-proposed from there) is what you want, rather than the whole tree being hand-built
   up front.

---

## 11. Draft exercise proposals (Exercise Designer → human review)

§6 already names the Exercise Designer's job: original Санжол exercises, tagged with
skill IDs, in their own store (permanent IDs `SNJ-EX-...`). This section is the missing
middle step for that role - the same `pending_review` pattern §10 gives the Curriculum
Analyst, applied to exercises instead of skills.

### 11.1 Schema

```yaml
draft_exercise_id: DRAFT-EX-2026-11-17-0001   # <date>-<sequence>, stable once issued
status: pending_review            # pending_review | needs_clarification | approved |
                                   # rejected | promoted
reviewed_by: null
review_notes: null
promoted_to: null                 # the permanent SNJ-EX-... ID, set only when promoted

skill_id: DRAFT-2026-11-17-0001   # the skill this exercise tests - a draft_id (§10.1) or,
                                   # once one exists, a permanent skill_id (§3.1). Must be
                                   # a skill a human has already approved (§11.4) - the
                                   # Exercise Designer never builds exercises for a skill
                                   # nobody has signed off on yet.

exercise_type: choice             # one of §11.2's controlled vocabulary
exercise:                         # shape depends on exercise_type - see §11.2. Field
                                   # names and types must match the app's own QUESTIONS
                                   # format exactly, so Agent 4 (§12) never has to
                                   # reshape anything, only copy it in.
  prompt: "Жауапты таңда"
  a: 2
  b: 3
  options: [4, 5, 6, 3]
  answer: 5

correctness_check: "a + b == answer"   # the arithmetic identity this exercise must
                                         # satisfy, written so a mechanical validator can
                                         # re-derive and check it (§11.2) - never trust
                                         # the model's own arithmetic unchecked
difficulty: 2                      # 1-5, editorial guidance only - not mechanically checked
created_by: agent3_exercise_designer
created_at: 2026-11-17T00:00:00Z
```

### 11.2 Exercise types (controlled vocabulary, extendable by the App Developer)

Five exercise types exist today, one per shape the app's own renderer already knows how
to draw and check (`app.js`, `renderQuestion`/`equationHTML`/`check`). Each type's
`exercise` object needs exactly these fields, and its own arithmetic identity -
`validate_draft_exercises.py` recomputes it and rejects any exercise that doesn't hold:

| `exercise_type` | Required fields | Identity checked |
|---|---|---|
| `choice` | `prompt, a, b, options[], answer` | `a + b == answer`, `answer` is one of `options` |
| `visual` | `prompt, a, b, item, options[], answer` | `a + b == answer`, `answer` is one of `options`, `item` is one visible character |
| `input` | `prompt, a, b, answer` | `a + b == answer` |
| `missing` | `prompt, a, total, options[], answer` | `a + answer == total`, `answer` is one of `options` |
| `story` | `prompt, text, options[], answer` | `answer` is one of `options` (no arithmetic identity to recompute - the story text itself must state it; `correctness_check` says what the human reviewer should verify by hand) |
| `make_ten_steps` | `prompt, a, b, complement, rest, answer` | `a + complement == 10`, `complement + rest == b`, `10 + rest == answer == a + b`; `complement`, `rest` in 1-9. The student fills `a + __ = 10`, then `10 + __ = __` |
| `ten_frame` | `prompt, a, b, item, fill_prompt, left_prompt, fill, left, answer` | same identity as `make_ten_steps` with `fill`/`left`. A ten-frame shows `a` items; the student answers `fill_prompt` (items to fill the frame) and `left_prompt` (items left over) |

`make_ten_steps` and `ten_frame` were added in Milestone 2 at the product owner's request, for
the "make 10" method (skill P60), with their renderers built and tested in `app.js` (§12.2).

A skill that doesn't fit any of these five (comparison, place-value representation,
anything not reducible to one addition fact) has no exercise type yet. The Exercise
Designer does not invent a sixth shape on its own - it writes a
`draft_exercise_type_proposal` instead, the same `pending_review` pattern as §10.1a's
taxonomy proposals, and skips that skill this run:

```yaml
draft_exercise_type_id: DRAFT-EXTYPE-2026-11-17-0001
status: pending_review
reviewed_by: null
review_notes: null
promoted_to: null                  # the type's name, once the App Developer has actually
                                    # built a renderer for it (§12.2) and a human has
                                    # confirmed it - never set by the Exercise Designer
proposed_type_name: compare
proposed_shape: { prompt: str, a: int, b: int, answer: "lt | eq | gt" }
proposed_render_notes: "two numbers either side of a blank comparison symbol; three
  option buttons: <, =, >"
rationale: "needed for P-series number-comparison skills; no existing type covers
  anything but addition facts"
created_by: agent3_exercise_designer
created_at: 2026-11-17T00:00:00Z
```

Promoting a type proposal means the App Developer (§12) has actually written and tested
the rendering code for it - a type is never "approved" on paper alone the way a skill or
taxonomy node can be.

### 11.3 Review lifecycle

Same five states as §10.3, read for exercises instead of skills: `pending_review` (the
Exercise Designer's only output status), `needs_clarification`, `approved` (correct,
clear, actually tests the named skill - still not a permanent ID), `rejected`
(`review_notes` required, record kept per Core Principle 6), `promoted` (a permanent
`SNJ-EX-...` ID issued, `promoted_to` set - requires the same explicit human approval as
§10.3, never done by any agent on its own).

### 11.4 Pilot allowance - building from `approved` skills, not yet promoted ones

§6 says the Exercise Designer reads the "released catalog" - meaning, strictly, only
skills that already carry a permanent `SNJ-M-...` ID. No skill has one yet (§10.4 keeps
promotion a manual, human step, and none has been done). Waiting for full promotion
before testing whether the whole Agent 1→2→3→4 pipeline even works end to end would mean
testing nothing for a long time.

So, as a deliberate, reversible pilot allowance: the Exercise Designer (Agent 3) may
build draft exercises from a draft skill record whose own `status` a human has set to
`approved` - not `pending_review`, and this is never the Exercise Designer's own call to
make. This is strictly for testing the pipeline shape; a production Exercise Designer run
should wait for promoted skills, same as §6 says, once promotion is actually happening
regularly.

---

## 12. App integration (Санжол App Developer → human review)

§6 already names this role too: app data model, import of releases, sequencing - and
explicitly bars it from depending on taxonomy paths or titles as keys, or from editing
catalog data. This section says what it actually produces while skills aren't released
yet either (§11.4's same pilot allowance applies here).

### 12.1 What Agent 4 produces

A pull request, never self-merged, that:
- reads only `approved` draft exercises (§11.3) - never a `pending_review` one, never
  writes exercise content itself;
- registers them with the app's exercise registry instead of editing app code: for each
  skill, one new file `exercises/SET-<skill_id>-<NN>.json` holding the exercises (each with
  its `draft_exercise_id` as `id` and its `exercise_type` as `type`, every approved field
  copied exactly), plus one new entry in `data/exercise-registry.json` linking that file to
  the skill's stable `skill_id` (never a title or taxonomy path). It never edits or removes
  an existing entry or file, and never touches `app.js`, `index.html`, `style.css` or `js/`;
- is checked mechanically before the PR opens (`validate_exercise_registry.py`): the skill
  ID exists in `data/learning-path.json`, the file path is `exercises/<set_id>.json`, no
  set or exercise ID is duplicated, and every registered exercise matches what was approved;
- is skipped entirely, with no paid API call and no PR, when the exact same batch is
  already registered. A batch that is only partly registered, or registered with different
  content, stops the run for a human to resolve.

### 12.2 New exercise types stay a human decision

If a batch of approved exercises uses an `exercise_type` the app doesn't render yet
(§11.2's `draft_exercise_type_proposal`), Agent 4 does not improvise a rendering for it.
It leaves those exercises out of the PR and says so plainly, listing which
`draft_exercise_id`s were skipped and why. A new renderer is built and tested as app code
in a separate, human-reviewed change (as `make_ten_steps` and `ten_frame` were in
Milestone 2), and only then can Agent 4 register exercises of that type.

Either way, nothing merges without a human looking at it first - same rule as every other
PR in this project.
