# Санжол (Sanzhol)

A Duolingo-style math learning app for students in Kazakhstan. The student interface is in Kazakh.

## What's in version 0.1

- A learning path with lesson "stones". The first lesson is open, and the rest show "coming soon".
- Барыс, a snow leopard mascot
- A lesson with 5 addition questions of different kinds:
  1. Choose the answer (2 + 3)
  2. Count the apples (3 + 4)
  3. Type the answer on a number keypad (7 + 5)
  4. Fill in the missing number (4 + ? = 9)
  5. A word problem about бауырсақ (6 + 3)
- A progress bar, 5 hearts (you lose one for each wrong answer), and XP rewards (+10 for each correct answer, +10 bonus for a lesson with no mistakes)
- A wrong answer comes back at the end of the lesson as "Қайталау" (review)
- XP is saved in the browser only. There are no accounts and no database.

## Milestone 1: Atomic Skills learning path

- Grade screen (1–11). Grade 2 is open; the others say «Жақында».
- 7 Grade 2 topics, each a visual path of its Atomic Skills (68 in total), grouped by subtopic.
- Tap a skill to see its card: definition, skill type, concepts, textbook page.
- All 68 skills are still drafts and are labelled «Жоба». In `student` mode (see `config.js`) drafts are hidden.
- The original demo lesson is kept as «Демо сабақ».

After the catalog changes, rebuild the path data:

```bash
python3 tools/build_learning_path.py
```

## Files

| File | What it does |
|------|--------------|
| `index.html` | The page skeleton |
| `style.css` | Colors, fonts and layout |
| `config.js` | Development or student mode |
| `app.js` | Exercise engine: lesson screen, hearts, XP, mascot, and the demo questions |
| `js/path.js` | Grade, topic and learning-path screens, skill card |
| `js/registry.js` | Finds and loads the exercises for each skill |
| `js/progress.js` | Saves progress per skill (in this browser for now) |
| `data/learning-path.json` | Generated from `math-catalog/` - do not edit by hand |
| `data/exercise-registry.json` | Which exercise sets belong to which skill |
| `tools/build_learning_path.py` | Builds `data/learning-path.json` from the catalog |
| `server.js` | A tiny local web server |

How the parts fit together: `docs/ARCHITECTURE.md`.

## Run it on your computer

1. Install Node.js (the "LTS" version) from https://nodejs.org
2. Open a terminal in this folder and run:

```bash
npm start
```

3. Open http://localhost:5173 in your browser.

To see the phone layout on a computer, press F12 in Chrome and click the phone icon.
