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

## Files

| File | What it does |
|------|--------------|
| `index.html` | The page skeleton |
| `style.css` | Colors, fonts and layout |
| `app.js` | Questions, hearts, XP and screens. **Edit the `QUESTIONS` list here to change the questions.** |
| `server.js` | A tiny local web server |

## Run it on your computer

1. Install Node.js (the "LTS" version) from https://nodejs.org
2. Open a terminal in this folder and run:

```bash
npm start
```

3. Open http://localhost:5173 in your browser.

To see the phone layout on a computer, press F12 in Chrome and click the phone icon.
