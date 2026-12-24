# Санжол: plan for accounts and a shared database

Goal: one platform for students, parents, teachers and school administration. Students practise atomic skills in a game-like way. Teachers allocate work, gamify and analyse. Parents, students and administration see analytics.

## Why a database is needed
Today everything is stored in each browser. Nothing flows between a student, a teacher, a parent and the administration unless someone sends a code or a link. Live analytics, homework and a school view all need one shared place for the data.

## Proposed service
Firebase (Google), free "Spark" plan: Authentication + Firestore database + Hosting rules. Reasons: it works from our static site with no server of our own; the free limits are far above 100–300 students; its hosts are reachable from my working environment, so I can test against it. Alternative: Supabase (also free, similar). Decision to confirm with the teacher.

## Roles and what each sees
| Role | Login | Can do | Sees |
|---|---|---|---|
| Student | username + password on a printed card (made by the teacher) | practise, tests, homework, rewards | own progress, XP, badges, group challenge |
| Teacher | e-mail + password | create groups and students, allocate homework/tests, set challenges and quests, scan sheets | own groups only, live analytics, lesson plans, notebooks |
| Parent | secret read-only link per child (accounts later) | read | own child: activity, weak topics, weekly summary |
| Administration | e-mail + password, role set by the owner | read all, compare groups and teachers | school dashboard, attendance of practice, results by group/teacher/topic |

Students never need an e-mail address (children's privacy). Data kept: name, group, answers, progress. Nothing else.

## Data (outline)
- schools → groups → students (name, group, login)
- progress per student per skill (score, mastered, last, box), stats (XP, streak, days)
- tests (items with keys) and results (per student, per question)
- assignments (group, skills or test, due date) and completion
- challenges, quests, custom badges per group
Security rules: a user reads and writes only what their role allows.

## Phases (each one merged and tested before the next)
1. **Accounts and groups.** Teacher login; create group; paste roster; printable login cards; student login. Guests still work as now.
2. **Cloud progress.** Student progress, XP, streaks and quests saved to the cloud; the teacher sees it live (replaces `SP1.` codes).
3. **Allocation.** Homework by group (skills, due date, checklist); online tests with live results; scanner results saved to the cloud.
4. **Parents.** Read-only child link with live progress and weekly summary.
5. **Administration.** School dashboard: groups, teachers, topics, activity.
6. **Teacher gamification tools.** Live class challenges, custom quests and rewards, group leaderboard shown to students (effort based).

## What the teacher needs to provide
- A Google account to create the Firebase project (about 10 minutes; I give click-by-click steps). Firebase web settings are not secret and may be pasted; passwords and private keys are never pasted in chat.
- Decisions: one centre or several schools; who is the administration account; consent wording for parents.

## Risks and notes
- Children's personal data: keep it minimal, store names only, get parents' consent, follow the Kazakhstan personal data law; the teacher decides the wording.
- Existing browser data: a one-time "move my progress to my account" button when a student first logs in.
- Source questions stay out of the public repository (unchanged rule).
