# Exercise files

Exercise content lives here, one file (or folder) per exercise set, never inside `app.js`.
Each set is listed in `data/exercise-registry.json`, which links it to Atomic Skills by `skill_id`.

Formats the app can load (see `js/registry.js`):

| format | source | status |
|---|---|---|
| `builtin` | `app.js#QUESTIONS` - the original demo lesson only | works |
| `json` | `exercises/SET-<skill_id>-<NN>.json` with `{ "set_id", "skill_id", "questions": [ ... ] }` | works (P60 pilot set) |
| `jsx` | a React/JSX exercise component | planned: needs the React adapter (later milestone) |

Students see a set only when it is `approved` in the registry and its skill has a permanent SNJ-M ID.
See `docs/ARCHITECTURE.md` for the question shapes and the registry entry format.
