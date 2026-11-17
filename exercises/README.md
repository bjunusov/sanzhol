# Exercise files

Exercise content lives here, one file (or folder) per exercise set, never inside `app.js`.
Each set is listed in `data/exercise-registry.json`, which links it to Atomic Skills by `skill_id`.

Formats the app can load (see `js/registry.js`):

| format | source | status |
|---|---|---|
| `builtin` | `app.js#QUESTIONS` - the original demo lesson only | works |
| `json` | `exercises/<set_id>.json` with `{ "questions": [ ... ] }` in the engine's five question shapes | works (loader ready, no sets yet) |
| `jsx` | a React/JSX exercise component | planned: needs the React adapter (later milestone) |

Nothing here is shown to students unless the skill it belongs to is approved.
