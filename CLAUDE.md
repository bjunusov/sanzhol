# Санжол — rules for every Claude chat in this repository

Санжол is an online platform where students, teachers and parents practise math (other subjects later).
The owner is a math teacher and director of an education center in Kazakhstan. They are **not technical**:
reply in short, plain language, do the work yourself, and answer a direct question directly (no step lists
unless asked). Student-facing text is **Kazakh**.

## Hard rules
1. **Source questions never go into this public repository.** The teacher's exercises (Word files on Drive) live only in
   the session scratchpad or in private Claude artifact pages. The repo holds only tools, generators, skill lists
   and question **ids** (never exercise text). Remove student names from anything you touch.
2. **Merge only when the user says so** ("open the pull request and merge it"). Never merge on your own, never
   force-push, never push empty commits, never push to a branch other than your session branch.
3. **Google Drive is read-only**, and only the folder "sanzhol" (https://drive.google.com/drive/folders/1uI2HuQj-sz_WupnnBo-q6id_gcqWVCDu).
   Never modify, move or delete Drive files; do not search the rest of Drive.
4. Never paste or ask for tokens/passwords in chat.
5. Never put model identifiers in commits or PRs. Commit trailers: `Co-Authored-By: Claude <noreply@anthropic.com>`
   plus the session link the harness gives. When telling the user about an artifact say "created"/"updated", not "published".
6. Nothing is deleted from the teacher's data: no exercise is ever removed or rewritten silently. Damaged or
   unclear exercises are flagged, not guessed.

7. **Every suggestion or question to the teacher must be a clickable choice** (AskUserQuestion or the WrapUp buttons, at most 4 options),
   never a plain-text "do you want A or B?". Recommend one option first. Talk to the teacher in English; Kazakh only for student-facing text.

## How the platform is built
- Static site in `practice/` (vanilla JS, no build). GitHub Pages deploys from `main`; live site https://bjunusov.github.io/sanzhol/
- `practice/content/skills/<id>.json` = one **question generator** per atomic skill (format: `practice/content/SKILL-FORMAT.md`).
  Answers are always computed from parameters, never hand-typed.
- `practice/content/index.json` = grades → topics (with named **groups/sections**) → skills (with **difficulty 1-5**).
- `practice/content/sorting.json` = which source question ids belong to which skill (ids only, no text).
- Content Studio (`practice/studio.html`) lets the teacher edit skills in the browser.
- Fractions are written `(3/4)` and mixed numbers `2(1/3)`; the site draws them stacked. Decimals use a comma.

## The pipeline for every new topic (always do all of it)
1. **Read** the topic folder from Drive (subagents cannot reach Drive: read it yourself and pass scratchpad paths).
2. **Sort** exercises into atomic skills with the `skill-sorter` agent (`.claude/agents/skill-sorter.md`; format in
   `practice/content/SORTING-FORMAT.md`). Every topic MUST get named sections and subtopics (Kazakh names you give) and a
   **difficulty 1-5 for every skill**. Show the teacher a review board / Excel; they may change things.
3. **Import** with `node practice/tools/sorting-tool.js import <sorting.json> <topic-id> <grade>` (refuses files without sections/difficulty).
4. **Build generators** with the `question-designer` agent (several in parallel, one per group of skills; read
   `practice/content/SKILL-FORMAT.md` first; agents write only skill JSON files, they do not touch index/sorting).
4b. **Quality loop (new)**: after the designers finish, run the `question-reviewer` agent on the new skill ids (it uses
   `node practice/tools/review-skill.js <id>`, writes findings to the scratchpad, edits nothing). Give its FIX/BROKEN
   findings back to `question-designer`, then review again until every skill is PASS. For topics that feel repetitive or
   when starting a big topic, run `generation-strategist` first and hand its proposal to the designers.
5. **Register** with `node practice/tools/sorting-tool.js register <topic-id> <skill-id> ...`.
6. **Check** before every PR: `node practice/tools/check-skills.js` (run it several times: draws are random) and
   `node practice/tools/check-coverage.js`; also click through a sample of skills on the real screen (Playwright is installed).
7. Tell the teacher which source questions were unusable (wrong options, garbled, missing data) and which Kazakh wording needs a native check.

## Known limits
- The engine can only draw stacked fractions for `(n/d)` with plain digits. An expression over an expression is shown flat as `(…) : (…)`.
- `choice` questions cannot show negative/zero values; use `text` variants with computed strings. Typed number fields take positive numbers.
- Source option lists are often wrong; the site computes answers itself.
- Grade is a placeholder (6) until the teacher confirms.

See `STATUS.md` for what is done and what is next.
