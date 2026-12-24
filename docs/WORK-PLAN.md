# Санжол: work plan (draft for the teacher's review)

Based on `docs/research/edu-platforms-research.md` (world platforms, learning science, Kazakhstan context) and `docs/PLATFORM-PLAN.md` (accounts and database). Written to reach a usable, motivating, measurable platform as fast as possible.

## 1. Guiding decisions
1. **Close the teacher loop first.** See who is weak → allocate work in one click → see whether it was done. This is the biggest gap and needs no database.
2. **Dose beats features.** Aim for 10–15 minutes a day, 3–4 days a week per student. Every feature is judged by whether it gets more students to practise regularly.
3. **Cooperative and effort-based gamification.** No public rankings, no paid status, no behaviour points. Streak separate from the daily goal, with free rest days.
4. **Database later, small, pseudonymous.** Pilot first with browser-only tools; then Supabase or PocketBase with student ids like `S-4821`; real names stay with the teacher. Local lawyer checks the law first.
5. **One small pull request at a time**, each tested on the real screen, each merged only on the teacher's word.
6. **No reporting work for teachers.** Everything auto-marked, auto-summarised, printable.

## 2. Sprints (1 sprint ≈ a few working sessions with Claude; each ends in a merged, tested pull request)

### Sprint 1: Homework mode (research items 1, 2, 4) — highest impact
- **Assignment link.** Teacher picks skills (tree already exists), a title, a due date and a target (master the skill, or N correct). Link `#/hw/<code>` packs the set (no answers). Student sees a checklist, work is auto-marked, a progress bar and the due date. Free practice stays separate and is reported separately.
- **Return path.** Extend the practice report code `SP1.` with assignment results (`hw`: id, skills done, correct, minutes). Results page shows done / not done / late per student (uses class lists for the missing ones).
- **"Who needs help now" list** at the top of the results page: shared weaknesses ranked by how many students miss them (3+ misses = trouble spot), one example question, one-sentence reason, buttons: *make assignment*, *print worksheet*, *add to lesson plan*.
- **Weekly minutes.** Count active practice time per day (idle > 60 s not counted); show weekly minutes against a class target (default 45) to student, teacher and parent message; teacher "nudge" list (quiet students) with a ready WhatsApp text.
- **Done when:** a test class link works end to end in the browser tests; the results page shows completion; STATUS.md updated.

### Sprint 2: Smarter feedback (item 3)
- Extend `SKILL-FORMAT.md` with optional `mistakes: [{ answer: <formula>, msg: <Kazakh text> }]`; the engine shows the message when a typed or chosen answer equals a known wrong formula, then the worked step, then a fresh question. Fade worked examples after 3 right in a row.
- Fill it first for the 30 most-used skills (from usage reports), then by chapter with `question-designer` agents in parallel (agents write only skill JSON).
- Native Kazakh check of all new messages by the teacher.
- Also fill the ~313 variants with no explanation.

### Sprint 3: Gamification retune and teacher switches (item 5)
- Settings page for the teacher (stored in the assignment/challenge links): switch each mechanic on or off per group; weekly class goal; custom class rewards (text + icon); teams.
- Daily goal separate from streak; free rest day each week; speed drill personal best only (already); no timer on a new skill.
- Opt-in, improvement-based student board (shows only neighbours and personal change), off by default.
- Quests and chest: add an effort quest ("return to a skill you missed"), keep rewards cosmetic.

### Sprint 4: Parents and interleaving (items 6, 7)
- Parent page from a secret link: this week's minutes, days, skills mastered, homework done, one sentence of advice, compared with the child's own past; "how review works" note (expanding gaps, based on spacing research); WhatsApp share; teacher can revoke by changing the code.
- Interleaved mixed sessions: daily review and path mix new and older skills.

### Sprint 5: One-class pilot (2–3 weeks)
- One real class uses Homework mode, the daily goal and quests. Measure: minutes per student per week, completion rate, share active in the last 7 days, teacher time spent per week, student and parent comments.
- Success rule (proposed): ≥ 60% of students active weekly, ≥ 70% homework completion, teacher time under 20 minutes a week. If met, go to the database; if not, fix the loop first.

### Sprints 6–9: Shared database (from `PLATFORM-PLAN.md`, adapted)
- **Before building:** local lawyer confirms Law 94-V and the Digital Code points (consent of minors, localisation, registration); parent consent wording in Kazakh and Russian; decide Supabase vs PocketBase on a Kazakh VPS; confirm quotas on the official pages.
- 6: teacher login, groups, pseudonymous student ids, printable login cards, guests still work.
- 7: cloud progress with one batched write per session; teacher live view replaces report codes; one-click "move my progress" for existing browser data.
- 8: live homework and online tests; scanner results saved to the cloud; live parent link.
- 9: school administration page (class level only): active last 7 days, median minutes vs target, assignment completion, mastery gain; at-risk rule defined by the teacher (e.g. no activity for 7 days or two missed assignments). Export and delete tools.

### Later (as needed)
- Curriculum map: tag skills by the school programme's sections (needs the grade 5–6 programme; map to sections, not test formats).
- Prerequisite graph for placement and "next skill" (hand-built, start with one chapter).
- Pictures for geometry skills; 136 unbuilt source ids; grade placeholder (6) replaced by confirmed grades.
- PWA / offline shell (low priority; iOS may erase data).
- Russian interface.

## 3. Detail checklists applied to every sprint
- **Design:** one screen per task, Kazakh student text, big touch targets, works on a cheap Android phone; every number on a teacher page leads to an action.
- **Data:** no source questions in the repository; ids only; no student names in code, tests or commits.
- **Tests:** Playwright run on the real pages with sample data; `check-skills` and `check-coverage` before every merge; page-error check.
- **Docs:** STATUS.md and this plan updated in the same pull request; a one-paragraph teacher note on how to use the feature.
- **Safety:** nothing removed from the teacher's data; backups before any migration; no merge without the teacher's word.

## 4. Decisions needed from the teacher (will be asked as clickable choices)
1. Start Sprint 1 now? (recommended)
2. Weekly minutes target for the class (30 / 45 / 60).
3. Whether a student-facing board is ever allowed (default: no).
4. Pilot class and dates.
5. Database choice and lawyer check, after the pilot.
6. Who is the administration account; one centre or several schools.

## 5. Risks
- Real usage is the weak point on every platform (about 9% of Khan students reach the target): fixed by teacher allocation, reminders and visible goals, not by more game features.
- Return of results by copied codes may be too clumsy for a whole class: the pilot tests this; otherwise the database moves earlier.
- Kazakh data law is unsettled: pseudonymous ids and a lawyer check reduce the risk.
- Many research facts are unverified (blocked sites); the verification list in the research report must be worked through before decisions that depend on it.
