# Санжол — project status

_Update this file whenever something is finished or decided. Last updated: 2026-12-19._

## Live on the site
| Topic | Skills | Notes |
|---|---|---|
| Бірлескен жұмыс (joint work) | 33 | built from the teacher's own codes (AS01…AS11.1). Flat list, no difficulty yet |
| Бөлшектер 1 | 93 / 93 | 4 sections, subtopics A01–A17, E01–E06, difficulty on every skill |
| Бөлшектер 2 (есептер) | 104 / 104 | 4 sections, 24 subtopics B01–B24, difficulty on every skill |

Content Studio (`practice/studio.html`) is live; the teacher has not reported trying an edit.

## Waiting for the teacher
- Test Fractions 1 and 2 with a few students/teachers and report what reads wrong (Kazakh wording, difficulty, too easy/hard).
- Review boards and Excel for Fractions 1 and 2; apply any "Copy my decisions" text she sends.
- Confirm the **grade** (6 is a placeholder for everything).
- Confirm doubtful readings of damaged source questions: Fractions 1 A06.11 Q37, E06.1 (Q1–Q4 notation), A13.4 Q1/Q8, A12.1 Q6, A10.2 Q5–Q9, A11.2 Q6/Q8/Q10; Fractions 2 B19.2 Q5/Q6 (readings 1,4 and 6,5).
- Source questions whose printed options are wrong (generators compute their own answers): e.g. B06.2 Q21, B18.3 Q6, B18.5 Q14, B22.1 Q2, B22.3 Q11.
- Native check of Kazakh wording flagged by the generator agents (case endings after names and fractions, "бұрыс/жай бөлшек", "модуль", ordinals in A14.1, equation phrases).
- The name "Ричард" is in the random-name list of skill `as01-1` (joint work): replace if it is a real student.

## Not built yet
- 31 joint-work skills (AS11.2 … AS29.1; AS27.1 has an empty source).
- 11 more topic folders in Drive "sort last": arifmetika, bolingishtik dareje, geo, jiin koordinata, katinas, masele esep, on teris, paiz, satili tendeu juiesi, statistika, tensizdik funkcia; plus a re-sort of the joint-work topic into sections/difficulty.
- Joint-work skills have no sections/difficulty yet (`check-coverage.js` lists them).

## Ideas parked for later
- **Printed diagnostics** (ZipGrade-style): choose skills → printable sheet with A/B/C/D answers + key → enter marked letters → analytics per skill/student, stored in the browser with CSV export first. Needs a sample ZipGrade CSV for scanning later.
- More question types: find-the-mistake, drag into order, true/false, number line, pictures/shaded shapes.
- Possible missing fraction skills: improper↔mixed conversion, decimal↔fraction↔percent, reducing basics, LCM/GCD, percent problems, reciprocal.
- Processing another book with ChatGPT (prompt file was given to the teacher); then import with the sorting tool.
- A real big-fraction renderer (expression over expression) and accounts/analytics/teacher and parent views.
