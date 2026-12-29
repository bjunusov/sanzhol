# Subjects (Math, Physics, later Chemistry / Kazakh)

The site has a **subject level**. Math is the default and works exactly as before.

## How it works
- `practice/subjects.js` lists the subjects. A subject is shown to students and teachers only when `live: true`.
- The current subject is stored in the browser (`sanzhol.subject`). Students switch on the home screen, teachers in the teacher bar.
- Every page loads its three **structure files** through `SZ.p("index.json")`, `SZ.p("curriculum.json")`, `SZ.p("curriculum-map.json")`:
  - math: `practice/content/index.json`, `curriculum.json`, `curriculum-map.json` (unchanged)
  - other subject `<id>`: `practice/content/<id>/index.json`, `curriculum.json`, `curriculum-map.json`
- **Skill generators** live in `practice/content/<id>/skills/<skill-id>.json`. In the subject's `index.json` the `file` of a skill is **relative to `practice/content/`**, e.g. `"file": "physics/skills/ph01-1.json"`.
- Skill ids must be **unique across subjects** (progress is saved by id). Use a prefix: physics `ph…`, chemistry `ch…`, Kazakh `kz…`. Never change an id once used.
- Same formats as math: `content/SKILL-FORMAT.md`, `content/SORTING-FORMAT.md`. Physics sorting goes in `content/physics/sorting.json` (ids only, never question text; rule 1 of CLAUDE.md).

## To switch a subject on
1. Fill `content/<id>/index.json` (grades, topics, groups, skills with difficulty 1-5), `curriculum.json` (grade → chapters → sections → skill ids) and `curriculum-map.json`.
2. Run the checks for that subject (the tools read math by default; set `SZ_SUBJECT=<id>` once the tools support it, or point them at the subject folder).
3. Set `live: true` for the subject in `practice/subjects.js` and merge.

## Known gaps (math only for now)
- `studio.js` (Content Studio) edits math only.
- `results.js` reads `content/skills/<id>.json` for math only.
- Progress, XP, level and badges are shared across subjects.
