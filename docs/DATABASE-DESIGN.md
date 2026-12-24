# Санжол: database design (Supabase)

Decision (teacher): **Supabase**. Scope: start with one centre, but every row carries a `school_id` so more schools can be added later without rebuilding. Yes, the scope can be changed later.

## Why this is safe to change later
- Every table has `school_id`. One school = one value; many schools = many values.
- Access rules (row-level security) filter by `school_id` and role, so schools never see each other.

## Things to know about Supabase
- **Free plan pauses a project after about 7 days without activity.** For a school this is a real risk (holidays). Plan: use the free plan for the pilot, then the paid plan (about 25 USD/month, to be checked) when real classes depend on it.
- Region: choose the closest one (Europe). Whether data may stay outside Kazakhstan is a **legal question to confirm with a lawyer before real student names are stored**.
- Logins: students get username + password on a printed card (no e-mail). Supabase wants an e-mail, so we use an invented one per student, for example `s12345@sanzhol.local`, never shown to anyone.
- Keys: the public "anon" key may be in the site; the "service" key is a secret and is never pasted in chat or put in the repository.

## Tables (outline)
| Table | Main columns |
|---|---|
| schools | id, name |
| profiles | user id, school_id, role (student / teacher / parent / admin), display name |
| groups | id, school_id, name, teacher id |
| students | user id, school_id, group_id, pseudonym code (shown instead of name in analytics) |
| progress | student, skill id, score, mastered, last practised, review box |
| daily | student, date, seconds, answers, correct, xp |
| assignments | id, group_id, title, due date, rule, skill ids, weekly minutes target |
| assignment_progress | assignment, student, skill id, correct count, done |
| tests, test_results | online test keys; per student per question |
| class_settings, rewards, rewards_earned | the switches and custom rewards from class settings |
| parent_links | student, secret token, created, revoked |

Never stored: exercise text (it stays in skill generators), phone numbers, birth dates, addresses.

## Access rules in plain words
- Student: reads and writes only own rows.
- Teacher: reads and writes rows of own groups in own school.
- Parent: reads one child's summary through a secret token only.
- Admin: reads all rows of own school; cannot see passwords.

## Build order (each step merged and tested)
1. Create the project (you, 10 minutes, I give click-by-click steps). Run the table script (I write it; it contains no secrets).
2. Teacher login page; create groups; paste roster; **print login cards**.
3. Student login on the site; guests still work as now.
4. Save practice results to the cloud in batches (not on every answer); "move my progress to my account" button on first login.
5. Teacher results page reads live data instead of pasted codes.
6. Homework, class settings and rewards stored in the cloud.
7. Parent links by token; administration dashboard.

## Before step 1 (blockers)
- Lawyer check: storing children's names, region, consent wording (draft consent text can be prepared).
- Your decision on who the administration account is.
