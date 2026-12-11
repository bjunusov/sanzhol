# Санжол — platform (v0.2)

Static site, no build step. Grades → topics → skills → endless practice with a mastery meter (0–100).

- `index.html`, `app.js`, `style.css` — the student screens
- `engine.js` — generates questions from skill files and checks answers
- `content/index.json` — grades, topics, skills
- `content/skills/*.json` — one question generator per skill (format: `content/SKILL-FORMAT.md`)
- `tools/check-skills.js` — `node practice/tools/check-skills.js` checks every skill (run before each change goes live)

Run locally: `cd practice && python3 -m http.server 8000`, then open http://localhost:8000

Adding skills: see `.claude/agents/question-designer.md` (the agent that converts the teacher's Word files).
