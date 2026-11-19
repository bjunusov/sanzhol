# Санжол app architecture (Milestones 1–2)

Plain HTML/CSS/JavaScript, no build step. Run with `npm start`, open http://localhost:5173.

## Three separate layers

```
math-catalog/  ──(tools/build_learning_path.py)──▶  data/learning-path.json   ◀── js/path.js
 Atomic Skills                                       grades → topics →             (screens)
 (source of truth,                                   sections → skills                 │
  never edited by the app)                                                             │ "what exercises
                                                                                       │  does skill X have?"
exercises/*  ──(listed in)──▶  data/exercise-registry.json  ◀── js/registry.js ◀───────┘
 exercise content               skill_id → exercise sets         loaders per format
                                                                        │ questions
                                                                        ▼
                                                     app.js  (exercise engine: lesson screen,
                                                              hearts, XP, feedback, mascot)
                                                                        │ result
                                                                        ▼
                                                     js/progress.js (per set / per skill, by ID)
```

| Layer | Files | Knows about |
|---|---|---|
| Catalog | `math-catalog/` | nothing in the app |
| Learning path | `tools/build_learning_path.py`, `data/learning-path.json`, `js/path.js` | skills by `skill_id`; asks the registry for exercises |
| Exercise registry | `data/exercise-registry.json`, `exercises/`, `js/registry.js` | which sets serve which `skill_id`s, and how to load each format |
| Engine | `app.js` | how to play a list of questions; nothing about grades or skills |
| Content loading | `js/content.js` (+ `js/registry.js` loaders) | downloads the learning path, registry and question files |
| Progress | `js/progress.js` | XP, lessons done, results by set ID and skill ID |
| Storage | `js/storage.js` | where progress is saved (this browser for now) |

The screens (`app.js`, `js/path.js`) never call `fetch` or `localStorage`: they ask
`SanzholContent` / `SanzholRegistry` for content and `SanzholProgress` for progress.

## Stable IDs

- `skill_id` = the permanent `SNJ-M-…` ID once a skill is promoted, otherwise its `draft_id`.
  `draft_id` is always kept as well. Titles and taxonomy paths are never used as keys.
- Exercise sets have their own `set_id`. One skill can have many sets; one set can list several skills.

## Review labels and what students see

`config.js` sets `mode`:
- `review` (current, the product owner's private preview): every skill is shown, labelled
  «Жоба» (still under review) or «Бекітілді» (approved, awaiting a permanent SNJ-M ID), plus a
  teacher/developer panel. Exercise sets still awaiting review are playable here.
- `student`: a skill appears only once it has a permanent `SNJ-M-…` ID **and** at least one
  exercise set with `status: "approved"`. Today no skill has a permanent ID, so students see only
  the demo lesson.

## Adding exercises (no change to the path code)

1. The exercises are reviewed first as records in `math-catalog/drafts/draft_exercises.jsonl`
   (METHODOLOGY.md §11).
2. Put the content in `exercises/SET-<skill_id>-<NN>.json` as
   `{ "set_id", "skill_id", "questions": [ { "id": <draft_exercise_id>, "type": <exercise_type>, ...exercise } ] }`.
   Question shapes: `choice`, `visual`, `input`, `missing`, `story`, `make_ten_steps`, `ten_frame`.
3. Add one entry to `data/exercise-registry.json`: `set_id`, `title`, `status`, `format: "json"`,
   `source`, `skill_ids`, `exercise_ids`, `question_types`, `question_count`, optional `recovery`.
4. Check it: `python3 .github/scripts/validate_exercise_registry.py`.

## Recovering from a wrong answer

A set can opt in to method-based help with
`"recovery": { "worked_steps": "make_ten", "fresh_variant": "make_ten" }` (see `js/methods.js`):
after a wrong answer the student loses a heart, sees the method's worked steps, and gets a fresh
question of the same type with new numbers (same approved wording) instead of the same one again.
Sets without `recovery` keep the original behaviour: the same question returns at the end.

## Progress and mastery

`js/progress.js` counts completions per set and per skill. A lesson finished with at least 80%
accuracy adds one mastery level (max 3). On the path a played skill shows stars; 3/3 turns it gold.

## Question gallery (review preview only)

Open it from the grade screen ("Сұрақтар галереясы") or with a link ending in `#questions`.
It lists every set in `data/exercise-registry.json` and draws each question through
`js/question-view.js`, the same code the lesson screen uses, so it always matches what a student
sees. Each card shows the exercise ID, the question type, a "show answer" toggle with the worked
steps, and "try it", which plays that one question without saving XP or progress. For sets with
`recovery` it also lists every number pair a fresh question can use (`SanzholMethods.pool()`,
the same list the lesson draws from). New sets appear with no code change. It is read-only:
review statuses are changed only in chat/commits, never from this page, and it does not exist
in `student` mode.

## Connecting a backend later

- **Progress:** write an adapter with `async get(key, fallback)` and `async set(key, value)`
  that calls the server, and register it with `SanzholStorage.use(adapter)`. `SanzholProgress`
  already awaits every save, and screens draw from its in-memory copy, so nothing else changes.
  (Tested: a slow pretend-backend adapter received all saves and the screens showed its data.)
- **Content:** point `config.js` URLs at API endpoints, or change `js/content.js` and the
  `json` loader in `js/registry.js`. The path and lesson screens stay as they are.
- Accounts, a database and teacher dashboards come after the student experience is approved.

## Scaling to thousands of sets

For thousands of sets, the registry will be generated by a bulk-import script and split per grade
(e.g. `data/registry/grade-2.json`) so a phone only downloads what it needs.

## Planned: React/JSX exercises (later milestone, needs approval)

The existing collection's convention is known from `exercises/fraction-ordering.jsx` and
`exercise-runner.html` (merged from main): each component reads its settings from URL parameters
(`level`, `seed`, `questionData`, `mode`, …) and reports results to the host page with
`postMessage` (`STUDENT_ANSWER`, `exercise-result`, `NEXT_QUESTION`, `HEIGHT_CHANGE`).
A `jsx` loader registered with `SanzholRegistry.registerFormat("jsx", …)` will embed the runner
in a frame and turn `exercise-result` into the engine's right/wrong step. The path, catalog,
hearts/XP and progress code do not change when that loader is added.
