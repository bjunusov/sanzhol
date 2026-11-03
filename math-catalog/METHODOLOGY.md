# Санжол Mathematics Atomic Skill Catalog — Classification Methodology

Version: 1.0 (approved direction, pre-pilot)
Scope: Mathematics, Grades 1–11, Republic of Kazakhstan
Languages: Kazakh (kk) and Russian (ru) for all names and definitions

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
`measure`, `represent`, `read`, `classify`, `model`, `prove`, `verify`, `count`, `find_parameter`.

---

## 3. Record schemas

### 3.1 Skill (master catalog)

```yaml
skill_id: SNJ-M-000001
status: active                # draft | active | deprecated | merged
merged_into: null             # skill_id when status = merged
replaced_by: []               # skill_ids when a deprecated skill was split
version: 1                    # increments on any change to definition or scope
taxonomy_path: EQN.LIN.ONE_VAR   # navigation only; may be reorganised without changing the ID
skill_kind: procedural
task_type: solve
concepts: [SNJ-MC-000010]
method: SNJ-MM-000004         # null for conceptual skills where no method applies
structural_conditions:        # the features that define this skill's boundaries
  - "variable appears on one side only"
  - "no brackets"
  - "coefficients: integers or common fractions"
title:
  kk: "..."
  ru: "..."
definition:
  kk: "..."
  ru: "..."
scope:
  includes: ["..."]
  excludes:                   # each exclusion names the neighbouring skill that covers it
    - { condition: "variable on both sides", skill: SNJ-M-0000xx }
cognitive_level: apply        # know | apply | reason
complexity: 2                 # 1–5, intrinsic to the skill, independent of grade
grade_typical: 6              # first taught in the KZ curriculum
common_errors:
  - { kk: "...", ru: "..." }
mastery_evidence: "≥3 of 4 items correct across varied coefficient types"
exemplar: "3x − 5 = 16"       # written for the catalog; never copied from a textbook
created: 2026-11-01
changelog: []
```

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
description: { kk: "...", ru: "..." }   # the steps of the procedure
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

- **Non-mathematical tasks** (reading instructions only, drawing decorations) are marked
  `unmapped: non_math`.
- **Ambiguous tasks** (the OCR is unclear or the intent is unclear) are marked
  `needs_review` and are not mapped until resolved.
- **Open-ended or project tasks** are mapped to `modelling` or `reasoning` skills where
  possible. Otherwise they are marked `unmapped: open_project`.

---

## 5. Duplicate prevention and catalog changes

### 5.1 Before creating a new skill
The Skill Taxonomy Manager must:
1. Search existing skills by taxonomy path, concept, method and the meaning of the definition (kk and ru).
2. Compare the candidate with its 3–5 nearest neighbours using §4.4, and record the result.
3. Write the scope boundaries **on both sides**: the new skill's `excludes` and each
   neighbour's `excludes` must point to each other.
4. Issue the next ID in the series. IDs are issued only by the Skill Taxonomy Manager.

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
| **Curriculum Analyst** | Source store: textbook records, ingestion (PDF text layer / OCR for kk+ru scans / plain text), exercise references, *proposed* exercise→skill mappings, official objective records, *proposed* crosswalk links | Master catalog | Create or edit skills; issue IDs |
| **Skill Taxonomy Manager** | Master catalog: concepts, methods, skills, prerequisite graph, ID issuing, review of all mappings and crosswalk links, merges and splits, releases | Everything | Copy textbook text into the catalog |
| **Exercise Designer** | Original Санжол exercises (a separate store with its own IDs, `SNJ-EX-...`), tagged with skill IDs; grain-size feedback (reports skills that are too coarse or too fine) | Released catalog, mappings (to see how textbooks vary a skill) | Copy or lightly paraphrase textbook exercises; edit skills |
| **Санжол App Developer** | App data model, import of releases, resolution of redirects, use of the prerequisite graph for sequencing | Released catalog, crosswalk, Санжол exercises | Edit catalog data; depend on taxonomy paths or titles as keys |

**Workflow for one textbook section:**
Ingest → extract exercises → build a signature for each exercise → match against the
catalog (reuse an existing skill or propose a new one) → Taxonomy Manager runs the §4.4 tests
→ create skills or approve mappings → add prerequisite edges → link official objectives →
validate the graph → release.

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
3. Output: proposed concepts, methods and skills (kk + ru), prerequisite edges, exercise
   references and mappings, and links to official objectives where available.
4. The user reviews the result. The methodology is adjusted if needed, and only then do
   the catalog files and the ID sequence start (`SNJ-M-000001`).
