# Санжол — data map for the lawyer

Status: **DRAFT for legal review.** Written from the source code of this repository (SQL files `db/002`…`db/020`, and the browser code in `practice/`), not from the live database. Anything that depends on the Supabase dashboard settings (e-mail confirmation, backups, log retention, who has dashboard access) could **not** be verified from code and is marked *(not verifiable from code)*.

No real personal data, no secrets and no exercise text are in this file. The public site key in `practice/cloud-config.js` is public by design and is not reproduced here.

## 0. What the platform is (one paragraph)

A static website (HTML/JS, no build) on GitHub Pages. Students practise math/physics/Kazakh questions that are generated in the browser. Progress is kept **in the browser** (`localStorage`). If a student signs in with a school-issued card, a compact **progress report** is also sent to a Supabase (PostgreSQL) project. Teachers, parents, a director, a head of department, a district officer and the platform owner use the same site with different roles. The owner is a teacher and director of an education centre in Kazakhstan.

How the database is protected: every table has row-level security **enabled with no policies** and all rights revoked from `anon`/`authenticated` (except the `live_*` game tables, see 1.1). All access goes through `SECURITY DEFINER` SQL functions that check `auth.uid()` and the user's role. So the real access rules are in the function bodies listed in section 1, not in table policies.

Roles (`profiles.role`): `admin` (the teacher who created the school), `teacher`, `director`, `head` (head of department), `student`, `parent`. Outside `profiles`: district officer (`district_staff`) and platform owner (`platform_owners`).

## 1. Cloud tables (Supabase / PostgreSQL)

Classification used: **P** = personal data of an identifiable person; **C** = child's data (student/live player); **Pseud** = pseudonymous (identifies a person only together with a teacher's list or other data); **Op** = operational/secret; **Non-P** = no personal data.

### 1.1 Live games (db/002, db/003) — no login for players

| Table | Columns | Class | Who can read / write | Retention |
|---|---|---|---|---|
| `live_hosts` | pin, host_key | Op (secret) | No direct access. Functions `live_create`, `live_set_state`, `live_set_scores` check host_key | Deleted together with the room (see live_rooms) |
| `live_rooms` | pin, state (jsonb: game phase, questions shown), created_at, updated_at | Non-P | **Anyone (anon) can SELECT all rooms** (policy `using (true)`). Write only via host functions | Deleted when `live_create()` runs and the room is >1 day old (cleanup is triggered by *someone creating a new room*, not by a schedule) |
| `live_players` | id, pin, name (1-30 chars, free text typed by the player), token (secret, column not readable), team, score, joined_at | **C** (name is free text: may be a real name or a nickname) | **Anyone (anon) can SELECT** columns id, pin, name, team, score, joined_at of every room. Insert via `live_join` (anyone who knows a PIN, max 200 per room) | Cascade-deleted with the room (same trigger as above) |
| `live_answers` | pin, player_id, qidx, choice, ms, created_at | C (pseud.) | **Anyone (anon) can SELECT**. Insert via `live_answer` (needs player token) | Cascade with room |
| `teacher_codes` | id (always 1), code_hash (sha-256 of one **global** "teacher code") | Op | No direct access. Checked by `t_ok()` | Permanent. There is **one teacher code for the whole platform**; first caller of `live_claim` sets it |
| `live_games` | id, played_at, group_name, questions, players, skills | Non-P | Only through `live_save` / `live_read`, both need the global teacher code (callable by `anon`) | **Permanent** (no deletion function exists) |
| `live_results` | id, game_id, **name**, score, rank, right_n, total_n, skills | **C** (name as typed by the child) | Only through `live_save` (write) / `live_read` (reads the last 300 games, all names) with the global teacher code | **Permanent** (no deletion function exists) |

### 1.2 Accounts and school structure (db/004, 005, 007, 010, 011, 012, 013, 015, 020)

| Table | Columns | Class | Who can read / write | Retention / deletion |
|---|---|---|---|---|
| `schools` | id, name, created_at, district_id, district_since | Non-P (a school name) | `acct_me` (own school name), `owner_overview` (all), `district_overview` (member schools) | Permanent; no function deletes a school |
| `profiles` | id (= Supabase auth user id), school_id, role, display_name (≤60), created_at | **P** for staff/parents (display name is what the user typed; parents' is always empty `''`); C-linked for students (display_name copied from the student row, may be `''`) | Own row via `acct_me`. Staff names visible to admin/director/head via `acct_overview` ("teachers" list) and as group `teacher` name to everyone who can read that group. Written by `acct_setup`, `acct_join`, `stu_claim`, `parent_claim`, `acct_set_name` | `acct_delete_me` deletes the row (not allowed for `admin`; a teacher/director with groups must first hand them over). `acct_student_reissue` deletes the student's profile |
| `groups` | id, school_id, name (≤40), teacher_id, archived_at, year_label | Non-P (group name like a class label; the class label is an indirect indicator of the child's age) | Teacher of the group; admin/director of the school; head for supervised teachers (`acct_scope`). Students/parents see their group name | Archived at year rollover, **never deleted**. `teacher_id` has no FK: stays after the teacher deletes the account |
| `students` | id, school_id, group_id, num (card no.), **username** (`s` + 5 digits), **activation** (6-char one-time code, plaintext until claimed, then NULL), auth_user_id, tries, **display_name** (≤60, **optional**, filled only if the teacher ticks "save names in the cloud"), **parent_token** (24 chars, plaintext) | **C**. Pseud. by default; becomes **P/C with a real name only if display_name is stored** (checkbox in `account.html`, default off, labelled "only after the lawyer has checked") | Admin/teacher: own groups (all columns incl. activation, parent_token via `acct_parent_links`). Director/head: the same list but `activation` hidden. Student: own row via `stu_me`. Parent: only `num`, group via `parent_children` | Row is **kept when the student deletes the account** (only `auth_user_id`, `activation` are cleared): `display_name`, `parent_token`, `num`, `username` remain. `acct_student_reissue` replaces username/activation and unlinks the old login |
| `invites` | code (8 chars), school_id, created_by, expires_at (7 days), used_by, role | Op | Admin creates (`acct_invite_create`); used by `acct_join`. Not readable by anyone | Rows stay forever (used/expired codes are not purged) |
| `school_years` | id, school_id, label, summary (counts) | Non-P | Written by `acct_year_rollover` (admin). Not read back by any function found | Permanent |
| `districts` | id, name, code (8-char join code) | Non-P | `district_me`, `district_overview` (district officer); `owner_overview` | Permanent |
| `district_staff` | user_id, district_id | **P** (a user id of a district officer; the e-mail is in Supabase Auth) | Not exposed except through `district_me` | Permanent; `acct_delete_me` does **not** remove it (it only handles roles in `profiles`) |
| `platform_owners` | user_id | Op | `owner_ok()` only | Permanent (inserted manually) |
| `head_supervision` | head_id, teacher_id, school_id | Staff relationship | Admin (`acct_head_people`, `acct_head_set`); head sees the supervised teachers' names/groups | Permanent; not cleaned on staff deletion |
| `parent_children` | user_id (parent), student_id, added | **P/C link** (which parent account follows which child) | `parent_children()` (parent, own rows), `acct_my_data` | Deleted by `acct_delete_me` (parent) and by `acct_parent_reset` (teacher: all parents of that student) |

### 1.3 Learning data

| Table | Columns | Class | Who can read / write | Retention |
|---|---|---|---|---|
| `progress_reports` | student_id, d (date), payload (jsonb), updated_at | **C**. Payload built in `practice/app.js` `buildReport()` with the name removed (`delete rep.n`). Contains: grade/group label `g`, date, streak, 30-day active days, counts of right/asked answers, mastered count, review count, XP, weekly minutes, reward ids, homework progress by assignment id, placement levels, and per-skill list `[skill id, score, mastered, last practised date]` | Written by the student (`stu_report_save`, max once per 10 min, ≤200 KB, date must be within -3/+1 days of today). Read by: teacher of the group, admin, director, head-of-supervised (`acct_reports`, last 150 days, **with username and optional display_name**); parent by token (`parent_view`, 60 days, **no login needed**); linked parents (`parent_children`, 60 days); student export (`acct_my_data`); aggregated counts by district and owner | **150 days rolling**, but pruning runs only inside `stu_report_save` for that student (a student who stops using the site keeps old reports until deletion). Deleted by `acct_delete_me` (student) |
| `cloud_tests` | code (8 hex), school_id, created_by, title, payload (question text), **key** (answer key), skills | Non-P (teacher-authored content; contains test questions) | Staff of the school (`acct_test_publish`, `acct_test_list`, `acct_test_results`). `test_get(code)` is callable by **anon** and returns title+questions (not the key) | Permanent; no delete function |
| `test_submissions` | code, student_id, answers (letters), score, total, d | **C** | Teacher/admin/director/head within scope (`acct_test_results`); student's own via `acct_my_data` | Permanent until the student deletes the account (`acct_delete_me`) |
| `kudos` | id, school_id, student_id, author_id, kind (effort/progress/…), **note (≤140 chars, free text by the teacher)**, created_at | **C**. Free-text note may contain anything a teacher writes | Written by teacher/admin (`acct_kudos_give`, ≤60 students per call, ≤300/day). Read: staff in scope (`acct_kudos_list`, 60 days, 200 rows), student own (last 20), linked parent (last 30) | **Permanent** in the table (display is limited to 20-60 days). **Not removed** when the student deletes the account (the `students` row stays) and **not included** in the data export |
| `announcements` | id, school_id, group_id, author_id, title (≤80), body (≤500), created_at, expires_at | Non-P by design (free text by teacher — could contain personal data) | Staff post (`acct_ann_post`); students/parents read non-expired ones for their group/school | Rows are **never purged** after expiry (hidden after `expires_at`; staff list shows 120 days) |
| `calendar_events` | id, school_id, group_id, author_id, title, note (≤300), kind, starts_on, ends_on | Non-P by design (free text) | Same pattern as announcements | **Permanent** (no purge, only manual delete by author/admin) |

### 1.4 Question reports (db/019)

| Table | Columns | Class | Who | Retention |
|---|---|---|---|---|
| `question_reports` | id, skill_id, kind (wrong/unclear/typo/level), sample (≤700 chars: the generated question text, options and the correct answer), **reporter (auth user id)**, status, created_at, resolved_at | Pseud. (reporter uuid, any signed-in user incl. children). `sample` is machine-generated question text, no free text from the user | Any signed-in user writes (`question_report`, ≤30/day). Only the platform owner reads (`owner_question_reports`: counts, number of distinct reporters, last 3 samples) and closes (`owner_question_resolve`) | **Permanent**. Not deleted by `acct_delete_me` and not in the export. Offline queue on the device: `sanzhol.qreports` |

### 1.5 Supabase Auth (managed by Supabase, not in `db/`) *(not verifiable from code)*

`auth.users` holds: for **teachers/directors/heads/parents** a **real e-mail address** and password hash (or Google OAuth identity); for **students** an invented address `<username>@students.sanzhol.example` (domain from `practice/login.html`; non-existent domain, so no real e-mail of a child is collected) and a password the child invents (min. 6 chars). Supabase also keeps its own auth logs (IP, user-agent, timestamps) — retention is a Supabase setting. `acct_delete_me` tries `delete from auth.users` inside an exception handler: if the database role is not allowed, the login stays and the function reports `login_removed:false` (the settings page prints "the login stayed in the system").
`acct_student_reissue` removes the old student `profiles` row but **does not delete the old `auth.users` entry**.

### 1.6 Which functions anyone (anon) may call

`live_create, live_join, live_answer, live_set_state, live_set_scores` (need PIN/token/host key), `live_claim, live_check, live_save, live_read` (global teacher code), `test_get` (test code → questions), `parent_view` (24-char parent token → last 60 days of reports of one child, **no account**). Everything else requires a signed-in user and checks the role.

## 2. Browser storage (on the user's own device)

No cookies are used (no `document.cookie` anywhere). No IndexedDB. Nothing is sent to an analytics service. Storage is `localStorage` on the device and origin `bjunusov.github.io`, and `sessionStorage` for the tab. Because all pages of all roles share one origin, **a teacher's browser and a student's browser use the same keys**; what matters is who uses the device.

Keys were found by searching `practice/*.js|html` for `localStorage`/`sessionStorage`. "Name" = may contain a person's name.

### 2.1 Sign-in and cloud (device of the signed-in user)
| Key | Holds |
|---|---|
| `sanzhol.sess` | Supabase session: access token, refresh token, expiry, e-mail (fake e-mail for students). **Anyone with the device while signed in is that user.** No expiry beyond Supabase's refresh |
| `sz.after` (session) | Where to go after Google sign-in |
| `sanzhol.profile` | Student profile: group label `g`, optional **typed name `n`**, `cloud` flag + username + card number. `cloud` switches on the cloud sync |
| `sanzhol.cloud.last` | Time of last report upload |
| `sanzhol.qreports` | Queue (≤20) of "report a question" items waiting to be sent |
| `sanzhol.live.me` | Player's live-game id, token and typed name (child's device) |
| `sanzhol.live.host` | PIN of the room hosted from this device (teacher) |
| `sanzhol.name` | Name typed for live games / greeting (shown as first name on the home page) |

### 2.2 Student's learning data (student's device; never leaves it unless the student is signed in, then only the compact report of 1.3 is sent)
`sanzhol.practice` (per-session practice reports, may include the typed name), `sanzhol.progress`, `sanzhol.stats`, `sanzhol.days`, `sanzhol.daily`, `sanzhol.rewards/badges/trophies/stickers/quests/bosses/seasons/seasonlast/gamemedals/challenges` (game/reward state), `sanzhol.mistakes`, `sanzhol.drill`, `sanzhol.mini`, `sanzhol.stepback`, `sanzhol.placement`, `sanzhol.secs` + `openSecs` (session), `sanzhol.hw`, `sanzhol.hwdefs`, `sanzhol.hw.preselect`, `sz.hw` (session), `sanzhol.minTarget`, `sanzhol.goal`, `sanzhol.goalsnap`, `sanzhol.myteam`, `sanzhol.exam.cur`, `sanzhol.exams`, `sanzhol.exam.grades`, `sanzhol.cardseen`, `sanzhol.tour`, `sanzhol.onboard`, `sanzhol.ui`, `sanzhol.mute`, `sanzhol.subject`, `sanzhol.shelf`, `sanzhol.reviewDays`, `sanzhol.prereq.review`, `sz.t` (session timer), `sz.ann3` (session), `sanzhol.pwa` (install prompt counter), `sanzhol.cloudtest.<code>` and `sanzhol.online.<id>` (answers of a test in progress).
These are inferred from key names and the code lines that use them; not every one was opened. They are learning/game state, not contact data.

### 2.3 Teacher's device (these hold **real student names**; this is where names live)
| Key | Holds |
|---|---|
| `sanzhol.acct.names` | Cloud student id → **real name**. Created in `account.html` when the teacher adds students. Stays on that browser; not sent unless the "save names in the cloud" box is ticked |
| `sanzhol.roster` | Group → **list of student names** (results/board/games/certificates read it) |
| `sanzhol.diag.results`, `sanzhol.diag.tests`, `sanzhol.diagplan`, `sanzhol.diag.preselect`, `sanzhol.diag.lastBackup` | Diagnostic tests and scanned/entered results with `name`, group, answers |
| `sanzhol.quizzes`, `sanzhol.quizres`, `sanzhol.assign`, `sanzhol.classcfgs`, `sanzhol.teams`, `sanzhol.interventions`, `sanzhol.goal.cfg`, `sanzhol.ws.preselect`, `sanzhol.resTab`, `sanzhol.remTime` | Class tools: quiz results by name, assignments, class settings, teams (names), intervention plans, UI state |
| `sanzhol.gamelog`, `sanzhol.livelog` | Local history of games (names/scores, counts) |
| `sanzhol.tkey` | The global "teacher code" for saving/reading live-game results |
| `studio.token` | A **GitHub access token** the teacher pastes into Content Studio (`studio.html`) to edit skill files in the repository. High-privilege secret in `localStorage` (readable by any script on the origin). `studio.drafts` = unsaved skill drafts |

### 2.4 Parent's device
| Key | Holds |
|---|---|
| `sanzhol.parent.names` | Student id → the child's name as shown on the parent's device. Set from the `n=` part of the link the teacher sent |
| `sz.pchild` (session) | Which child tab is open |
| `sanzhol.sess` | Parent login session (real e-mail) |

### 2.5 Links that carry data (not storage, but flows)
* **Parent link** built by `parent-links.html`: `parent.html#t=<24-char token>&n=<child's name>&g=<group>&w=<minutes>`. Everything after `#` is not sent to the web server by browsers, but the link is typically forwarded through WhatsApp/Telegram (`wa.me` / `t.me` share links opened by the teacher) and stays in chat and browser history. The token gives **read access to that child's last 60 days of reports without any login**, never expires and is replaced only by `acct_parent_reset`.
* **Offline links** `parent.html#p=…` and `#r=…` (and result codes read by `results.js`): compressed JSON with **the child's name and results inside the link itself**; no cloud involved.
* Service worker (`practice/sw.js`): caches only same-origin **GET** responses (HTML/JS/CSS/skill JSON/icons) in cache `sanzhol-v1` (max 500 entries); requests to Supabase and any other origin are never cached. Cached files are the public site files; no user data.

## 3. Data flows

```
Student (card from teacher) ── sign-in (fake e-mail + own password) ──► Supabase Auth
Student's device ── stu_report_save (compact progress, no name) ───────► progress_reports
Student ── test_submit / question_report / live_* ─────────────────────► test_submissions / question_reports / live_*
Teacher ── acct_roster_add (count, optionally names) ──────────────────► students (+ username, activation code)
Teacher's device keeps names (sanzhol.acct.names, sanzhol.roster) ─────► never to the cloud unless "save names" is ticked
Cloud ── acct_reports / acct_test_results / acct_kudos_list ───────────► teacher (own groups), admin+director (whole school), head (supervised teachers' groups)
Cloud ── parent_view(token) / parent_children ─────────────────────────► parent (read-only, last 60 days; kudos, announcements, calendar via parent_*)
Cloud ── district_overview ────────────────────────────────────────────► district officer
Cloud ── owner_overview / owner_question_reports ──────────────────────► platform owner
```

Who sees what:
* **Student**: own progress/kudos/announcements/calendar, own data export.
* **Teacher**: students of own groups: card number, username, name (only if cloud names are on, otherwise a number; the teacher's browser maps numbers to names), reports, test answers, kudos they gave; activation codes of unclaimed cards.
* **Admin** (school administrator): all groups of the school, staff list, invites, rollover, can read what teachers see.
* **Director**: all groups of the school, read-only (activation codes hidden).
* **Head of department**: groups of the teachers assigned to them (and own groups); read-only; activation codes hidden. Can see the supervised teachers' display names and group counts.
* **Parent**: only children linked via the teacher's token; reports (60 d), kudos (last 30), announcements/calendar of the child's group/school. Parent token holders without an account see the same reports.
* **District officer** (`district_overview`): per member school: school name, number of students, number registered, number active in 7/30 days, number of groups, and **average score per skill, only for skills with ≥5 students**. **Cannot see**: student names, ids, usernames, individual reports, groups' names, teachers' names. A school joins a district with a code (admin action) and can leave at any time.
* **Platform owner** (`owner_overview`): per school: name, district, counts of groups/staff/students/registered/parents/tests, active students 7/30 days, last activity date; district list; weekly active-student counts (12 weeks); total number of reports; question reports (skill id, counts, up to 3 sample texts). **Cannot see via the app**: names, individual reports. **But**: the owner (and anyone with Supabase dashboard / `service_role` access, and Supabase as processor) **can technically read every table directly** — the restrictions above are application-level, not cryptographic.
* **Anyone on the internet** (anon): all live-game rooms' player names, scores and answers (6-digit PIN is not a secret because SELECT is open), the questions of a cloud test whose 8-char code they know, one child's reports if they hold that child's parent token.

## 4. Third parties and external connections

Verified by grepping all `practice/*.html|js|webmanifest` for external URLs:

| Party | What | Evidence / notes |
|---|---|---|
| **Supabase** (project in **EU Frankfurt** per `STATUS.md`; region itself *not verifiable from code* — the URL contains no region) | Database, Auth, Realtime for live games. Receives IP, user agent, all cloud data above | `practice/cloud-config.js` (project URL + public publishable key). Free plan at the time of writing (`STATUS.md`) — plan, backups, DPA status *(not verifiable from code)* |
| **GitHub Pages** (GitHub Inc. / Microsoft) | Hosts the static site; sees visitors' IP and request logs. Site source is a **public repository** | Content: only code and generated-question skill files; no personal data is committed (repository rule) |
| **GitHub API** (`api.github.com`) | Only from Content Studio (`studio.js`), used by the teacher with their own token to edit skill files | Not used by students |
| **Google** (OAuth) | Optional "Sign in with Google" for teachers/parents: browser is redirected to Supabase → Google | `AuthAPI.google`; needs the provider switched on in Supabase *(not verifiable)* |
| **WhatsApp / Telegram** | `https://wa.me/…` and `https://t.me/…` links used to forward parent messages (text may contain the child's name, group, progress and the parent token) | ~22 occurrences in teacher pages (`parent-links.html`, `digest.html`, …); user-initiated share. I did not verify that every occurrence is a click-only link |
| **CDNs, web fonts, trackers, ad or analytics scripts** | **None found.** No external `<script src>`, `<link href>`, `@import`, font service. The only vendored library is `practice/vendor/qrcode.js` (local). Other URLs in the code are XML namespaces (`schemas.openxmlformats.org`, `w3.org`) | grep result |

## 5. Children's data

* **Ages / birth dates**: not collected. The only age indicators are the **group name** (e.g. a class label, set by the teacher), the grade in the profile (`g`) and the grade of content chosen. No date of birth, phone, address, ID number, photo, location.
* **Student identity in the cloud**: card number + generated username (`s` + 5 digits) + (optional) display name. Real names are, by design, **kept in the teacher's browser** and **not** sent, unless the teacher ticks the checkbox "save names in the cloud (only after the lawyer has checked)" (default off).
* **Free-text channels where a child can enter personal data**: nickname/name in live games (stored in the cloud in `live_players` and permanently in `live_results` once a teacher saves the game); name in the duel/profile (local only); password chosen by the child.
* **Parental consent — what is NOT implemented**: there is **no consent record** (no table, no field, no timestamp); no age check; no parental-consent flow before a child gets a card; no privacy notice shown at sign-in or at card issue (a draft privacy page `practice/privacy.html` exists but is not linked and must not be published before legal review); no way for a parent to object, restrict or delete a child's data directly (only the child's own account can delete, via `settings.html`; a parent can only remove their own link). The platform assumes the teacher/school has obtained any consent needed outside the system. Parents' accounts hold a real e-mail; no verification that a "parent" account belongs to a parent (a parent token is sufficient).
* **Children in public/anon surfaces**: live-game names and answers readable by anyone (see section 3).

## 6. Gaps and risks, ranked

1. **No consent record, no age check, no privacy notice in the product.** Children's data is processed with no stored evidence of parental consent. (High)
2. **Live games are world-readable and names are free text.** `live_players` (name, team, score) and `live_answers` have an `anon` SELECT policy with `using (true)`; a child can type a real name; PINs are 6 digits and enumerable. In addition `live_results` stores those names **forever** (no deletion function). (High)
3. **One global teacher code** protects `live_save`/`live_read` for the whole platform (`teacher_codes` id=1): whoever knows it can read all stored game results with names, of all teachers. First caller of `live_claim` sets it. (High)
4. **Names in the cloud option** (`students.display_name`, `profiles.display_name`) is possible and unrestricted in code: when ticked, real children's names are stored in `students` and returned to teachers/director/head in `acct_overview`/`acct_reports`. The deletion path leaves this row (see 5). (High if used)
5. **Account deletion is incomplete**: the student row (display_name, parent_token, num, username), `kudos`, `question_reports.reporter`, `district_staff`, `head_supervision` rows, announcement/calendar `author_id` remain; auth.users deletion may silently fail; the data export omits kudos and question reports and, for teachers/directors/heads, contains only profile and group counts, not what they authored. (High — rights of erasure/access)
6. **No retention job.** Only `progress_reports` (150 days, pruned only when that student next saves) and live rooms (1 day, pruned only when someone creates a room) have any expiry; `live_games`, `live_results`, `test_submissions`, `cloud_tests`, `kudos`, `announcements`, `calendar_events`, `question_reports`, `invites`, archived groups and students from past years are kept indefinitely. (Medium-High)
7. **Parent tokens never expire, are in shareable links, work without any login, and give 60 days of a child's reports to anyone holding the link**; links also embed the child's name in the URL fragment and are forwarded through WhatsApp/Telegram (third parties). Reset exists but is a manual teacher action. (Medium-High)
8. **Free-text fields written by staff about children** (`kudos.note`, announcements, calendar notes) are not filtered and persist; kudos are shown to parents and are never erased. (Medium)
9. **Owner / dashboard access is total.** The "owner can't see names" statements hold only at the application level; the platform owner and Supabase staff can read the tables. No audit log of access exists in the app. Staff roles (director, head) read children's reports with no access log. (Medium)
10. **A GitHub token and the session tokens are kept in `localStorage`** (`studio.token`, `sanzhol.sess`); shared school computers/phones keep a signed-in session until sign-out. (Medium)
11. **Data minimisation questions**: progress payload contains the group label and per-skill history for 150 days; reports carry the username to teachers; `stu_claim` activation codes are stored in plaintext until claimed; `acct_student_reissue` leaves orphan `auth.users`; demo-grade items like `students.tries` allow a stranger to lock a card by guessing usernames (availability, not confidentiality). (Low-Medium)
12. **Cross-border and localisation** — everything is stored in the EU (Frankfurt) and in GitHub's infrastructure (US) *(location not verifiable from code)*; no contract/DPA with Supabase or GitHub is recorded in the repository. (see questions)
13. **Free-tier hosting**: the plan's backups and availability guarantees are not those of a paid plan *(not verifiable)*. (Low)

## 7. Questions for the lawyer (Kazakhstan)

I did not form legal conclusions; the questions below are what the facts above raise.

1. **Is the platform an "owner/operator" (собственник/оператор) of personal data, or is each school/teacher the operator and the platform a "third party processor" (третье лицо)** under the Law of the Republic of Kazakhstan "On Personal Data and Its Protection"? The owner runs an education centre and is also the platform owner: does that change the answer? Who signs what with a school that registers by itself (`acct_setup` makes any signed-in person a school admin)?
2. **Which of the data we hold is "personal data" at all** when a student is only a card number and a generated username, with the real name kept in the teacher's own browser? Is a pseudonymous record linked to a class and a teacher already "personal data" because the teacher can re-identify it?
3. **Is the optional storage of children's real names in the cloud permitted, and under what conditions?** The checkbox is currently labelled "only after the lawyer has checked". May it ever be switched on?
4. **Minors and consent**: from what age may a child consent alone, and when is the consent of a parent/legal representative required? Does consent have to be written, electronic, or can the school's enrolment contract cover it? Can the **teacher or school** give it on the parents' behalf for use of an educational tool?
5. **What must the consent contain and how must we prove it?** The system stores no consent record. Do we need a stored timestamped consent per child (and per parent), a notice at card issue, a withdrawal mechanism?
6. **Data localization**: does the Kazakhstani requirement to collect and store personal data of citizens in databases located in Kazakhstan apply to this platform? Does storing in Supabase (EU, Frankfurt) and hosting the site on GitHub Pages (US) breach it? If yes, is a Kazakhstani hosting/database the only option, or is a notice/registration enough?
7. **Cross-border transfer to the EU** (Supabase Frankfurt) and to the US (GitHub, Google sign-in, WhatsApp/Telegram links): is the EU considered a territory with adequate protection under the law, and what contract or consent is needed for transfer to countries that are not?
8. **Third-party processors**: what agreement is needed with Supabase and GitHub? Do Supabase's/GitHub's standard terms satisfy the law?
9. **Roles inside a school**: may a director, head of department and a teacher of another group see a child's reports? Our default scopes are: teacher = own groups; director = all groups of the school; head = supervised teachers' groups. Is access by role defined by a school order/policy that we must reflect?
10. **District sharing**: a school can join a district with a code; the district sees only counts and per-skill averages (≥5 students). Is this aggregated, non-identifiable data outside the law, and does the school need a contract or the parents' notice before joining?
11. **Parents' access**: is access by a secret link (no login) acceptable, and is a parent link forwarded over WhatsApp/Telegram a disclosure to a third party? How must we verify that a person is the child's parent?
12. **Rights of the data subject**: how do we satisfy requests for access, correction, deletion and withdrawal, **when the request comes from a parent and the child's account exists**? What response time? Do we need to keep the data after a child leaves (school records duty) or must we delete?
13. **Retention**: what periods are required or allowed for progress data, test results, live-game results (names), kudos/teacher comments? Is "until the end of the school year + N months" acceptable?
14. **Notice and publication**: what must a published privacy policy say in Kazakhstan, in which languages (Kazakh and Russian?), and must it be shown before sign-in? Does the draft `practice/privacy.html` suffice as a basis?
15. **Registration / notification duties**: must the operator be entered in any register, appoint a responsible person for personal data, keep a list of processing, or notify an authority? Do small educational services have exemptions?
16. **Security measures**: are the measures described in section 0/1 (role-based functions, no shared passwords, token links) adequate, or are specific requirements (e.g. access logging, encryption at rest, certified protection) mandatory? What is the duty and deadline to report a breach?
17. **Teachers' and parents' own data** (real e-mail, name): what basis do we use — contract/consent — and are they covered by the same notice?
18. **Free-text notes about children** (kudos, announcements): any limits on what teachers may write, and is a "sensitive data" category (health, special needs) implicated if a teacher writes such a note?
19. **Using aggregated or anonymised data** (district/owner dashboards, question reports) for product improvement: is a separate consent needed?
20. **Liability and wording**: how to word the split of responsibility between the platform, the school and the teacher in the terms of use, given that the owner currently acts as teacher, school director and platform operator at once?
