# Санжол — project status

_Update this file whenever something is finished or decided. Last updated: 2026-12-23 (after the platform features below)._

## Kazakh language (started 2026-12-29)
- Drive folder `kazakh language`: 58 textbooks, grades 1-11 (43 KK, 15 RU by file names), scanned PDFs in parts.
- Grade 5 KK Атамура 2017, chapter 1 (book pages 4-23): 22 skills `kz01-1`…`kz10-2`, topic `kz-culture`, in `content/kazakh/`. Built and checked; subject hidden (`live:false`); teacher has not reviewed questions or Kazakh.
- To confirm: assimilation type of қолхат, есейе келе, перзентхана, көп білген (left out); style sample texts (book gives only names); extra pronunciation words; proverb wording; у is listed both as consonant and in у/и/я/ю (book).
- Open speaking/writing/listening tasks were not turned into questions.

## Physics (started 2026-12-29)
- Drive folder `phisics`: textbooks for grades 7-11 (KK and RU, several publishers), scanned PDFs (no text layer: render pages and read them).
- Grade 7 Атамура 2025 (Kazakh), chapters 1-2: 59 skills built and registered in `content/physics/` (topic `ph-measure`, ids `ph01-1`…`ph14-4`), sorting ids in `content/physics/sorting.json`. Physics is still hidden (`live:false`); the teacher has not reviewed the questions or Kazakh.
- Chapter 3 (mechanical motion): 33 skills `ph15-1`…`ph22-6`, topic `ph-motion`, in `content/physics/`. Built, checked and merged (hidden); teacher review pending.
- Chapter 4 (density): 31 skills `ph23-1`…`ph30-3`, topic `ph-density`. Built, independently checked and merged (hidden); teacher review pending.
- Chapters 1-3 were also re-checked by independent agents and fixed. To confirm: PH02.2 seasons without axis tilt, PH09.4 half-division error rule, PH17.2 relative speed.
- Book answer key (p245) matches our calculations for chapters 2-4 except ex. 2.1 no. 11 (book says 0,01 and 1 mm; correct 0,001 and 0,1 mm).
- Chapter 5 (forces): 57 skills `ph31-1`…`ph40-7`, topic `ph-force`. Built, independently checked and merged (hidden); teacher review pending.
- Chapter 5 book slips to confirm: max static friction stated equal to sliding (p111); planet gravity explained by mass only (p94); ex. 5.2 no. 4 key says 127 mm (exact 126).
- Tools take `SZ_SUBJECT=physics` (sorting-tool, check-skills, check-coverage). Skills with typed numbers use `"strict": true` (exact answer).
- To confirm: textbook p26 figure (opposite vectors labelled a1 - b1); percentage difference (ph10-5) is defined by us; the first-visit welcome text still says mathematics.
- Flag: p24 task 9 prints мм² for a volume.

## Live on the site
| Topic | Skills | Notes |
|---|---|---|
| Жиын, координата, концентрация, орта, шама (sets, coordinates, concentration, mean, units) | 106 / 122 | 6 sections, 59 subtopics = the teacher's files `ag01`–`ag60` (written `AG01`–`AG60`), ids `ag19-2`, `ag37-3` etc., topic id `ag-sets`, difficulty 1-5 on every skill (sorter's proposal, teacher to confirm). From 440 questions; grade is a placeholder 6. 16 skills not built: they hold only picture, incomplete or puzzle questions |
| Геометрия: бұрыштар, аудан, периметр, көлем, шеңбер (geometry: angles, area, perimeter, volume, circles) | 164 / 218 | 6 sections, 150 subtopics = the teacher's files `d001`–`d151` (written `GM001`–`GM151`), ids `gm045-1`, `gm100-2` etc., topic id `gm-geometry`, difficulty 1-5 on every skill (sorter's proposal, teacher to confirm). From 750 questions; grade is a placeholder 6. 54 skills not built: they hold only picture, incomplete or puzzle questions |
| Бағансыз есептеу және қосымша тақырыптар (columnless calculation and extra chapters from the books "3 kitap": mental add/subtract/multiply/divide, remainder division, common factor, common denominator, mean, Gauss, comma placement) | 70 / 70 | 5 sections, 21 subtopics `BK01`–`BK21`, ids `bk01-1` etc., topic id `bk-mental`, difficulty 1-5 on every skill (sorter's proposal). From 983 drill lines without answer options; grade is a placeholder 6 |
| Комбинаторика, ықтималдық, тізбектер, санау (statistics folder: combinatorics, probability, sequences, digits, mean) | 188 / 206 | 7 sections, 110 subtopics = the teacher's files `sk001`–`sk110` (written `SK001`–`SK110`; `sk09.docx` is an empty file), ids `sk045-3`, `sk046-1` etc., topic id `st-combinatorics`, difficulty 1-5 on every skill (sorter's proposal, teacher to confirm). From 596 questions; grade is a placeholder 6. 18 skills not built (puzzle, incomplete, ambiguous or picture-only questions) |
| Бөлінгіштік, дәреже, масштаб, өрнектер (divisibility, powers, scale, expressions) | 121 / 130 | 7 sections, 61 subtopics, families DI, FA, GC, GL, GS, LC, PRM, PO, PA, PE, AL, PC, SC, PR, RA, UN, GE, AV, ME, SE, SM, CE, CU, EQ, VO (teacher's codes; her `SY01` here is written `SM01` because `SY` belongs to the systems topic), ids `di01-2`, `sc05-3` etc., difficulty 1-5 on every skill (sorter's proposal, teacher to confirm). Topic id `dg-divisibility`. From 502 questions; grade is a placeholder 6. 9 skills not built (garbled, puzzle or picture-only questions) |
| Модуль, функция, теңсіздік, уақыт (modulus, functions, inequalities, time) | 107 / 118 | 6 sections, 61 subtopics: modulus MA01–MA16 (the teacher's A-files, written `MA` because `A01–A17` already belong to Fractions 1), functions F01–F17, inequalities I01–I13, general N01–N03, time T01–T12. Ids `ma05-4`, `f04-1`, `i03-2`, `t05-1` etc.; difficulty 1-5 on every skill (sorter's proposal, teacher to confirm). From 626 questions; grade is a placeholder 6. 11 skills not built: they hold only picture questions |
| Сатылы бөлшек және теңдеулер жүйесі (continued fractions & systems of equations) | 59 / 59 | 4 sections, 33 subtopics SY01–SY12 and FR01–FR21 (teacher's codes), ids `sy01-2`, `fr12-4` etc., difficulty 1-5 on every skill (sorter's proposal, teacher to confirm). From 427 questions; grade is a placeholder 6 |
| Мәтіндік есептер (word problems) | 259 / 280 | 8 sections, 73 subtopics AD001–AD074 (teacher's codes; AD064 has no file), ids `ad009-4` etc., difficulty 1-5 on every skill (sorter's proposal, teacher to confirm). From 1125 questions; grade is a placeholder 6. 21 skills not built: they hold only picture, puzzle or incomplete questions |
| Қатынас және пропорция (ratio & proportion) | 132 / 132 | 6 sections, 43 subtopics, families KN01–KN09 and KA01–KA34 (teacher's codes), ids `ka06-3` etc., difficulty 1-5 on every skill (sorter's proposal, teacher to confirm). From 862 questions; grade is a placeholder 6 |
| Бірлескен жұмыс (joint work) | 63 / 64 | 9 sections, 29 families AS01–AS29 (teacher's codes), difficulty 1-5 on every skill (my proposal, teacher to confirm). `AS27.1` not built: its only source question is one damaged character |
| Бөлшектер 1 | 93 / 93 | 4 sections, subtopics A01–A17, E01–E06, difficulty on every skill |
| Бөлшектер 2 (есептер) | 104 / 104 | 4 sections, 24 subtopics B01–B24, difficulty on every skill |
| Арифметика | 154 / 154 | 11 sections, families AF001–AF065 (AF047 file missing in Drive), skill ids `af051-2` etc. From 944 questions |
| Пайыз | 129 / 131 | 11 sections, families P01–P25, ids `p13-4` etc. From 953 questions. `P22.1`, `P22.2` not built: they need pictures that are not in the Word text |
| Таңбалы сандар | 134 / 134 | 17 sections, families S01–S64 (teacher's own codes), ids `s50-2` etc. From 1011 questions (64 files; the teacher's book was not used, it looks like the same questions) |

Content Studio (`practice/studio.html`) is live; the teacher has not reported trying an edit.

## Platform features built (all live; teacher has not tested them yet)
- **Textbook structure:** home has 5-сынып and 6-сынып (chapters → collapsible subtopics → skills). The old topic list is under "Барлық тақырыптар" (grades there are a placeholder). Skill pages go back to their textbook chapter. Site-wide search in the header. Extra chapters are inside grade 6.
- **Counts:** 2142 skills built (879 grade 5, 1227 grade 6, 36 gap skills BG01–BG36).
- **Hover preview:** pointing at a skill (chapter pages, test generator) shows a sample question.
- **Question types:** "put the steps in order" questions are switched off in the engine (variants stay in the files; undo in `practice/engine.js`, `makeQuestion`).
- **Practice:** daily review (spaced boxes 4h/1/3/7/14/30 days, 10 questions, missed skills return once), highlighted "how to solve" box after a wrong answer (7897 of 8210 variants have an explanation; about 313 have none), day streak, 11 badges and "Менің жетістіктерім" (`#/me`). All student progress lives in the student's browser.
- **Diagnostics (teacher):** `diag.html` makes tests per subtopic/chapter/grade in one click (one question per skill) or by checkbox; printed test shows the skill code per question (toggle); answer key has skill names; **online link** (`test.html`): the test is packed into the link without answers, the student sends back a code `SZ1.…`, the teacher pastes codes into the results page and they are graded with the saved key (works only in the browser that made the test).
- **Results (teacher):** `results.html` takes ZipGrade CSV or online codes; filters (group, test, topic, dates, skill search); sorting; summary cards; charts (level split, by topic, over time); compare groups or chosen students; numbered rows with wrong question numbers; student page with print; **parent link** (`parent.html`, report packed in the link, with teacher note) and bulk parent links; backup box (save all students/tests to a file, restore, CSV for Excel, reminder).
- **Practice reports:** a student makes an `SP1.` code on the "Менің жетістіктерім" page (name, group); `results.html` section 3 shows activity per student (last day, 30-day days, streak, mastered, weak skills; red/yellow/green).
- **Worksheets:** `worksheet.html` (home card for teachers): pick skills, N questions each, printable sheet plus answer key, regenerate with new numbers.
- **Learning path:** home "Келесі қадам" card and `#/path` page ("Менің жолым"): chapter progress and Continue buttons (textbook order + difficulty).
- **Lesson plan:** results page button "Сабақ жоспары": 45-minute lesson from the group's 3 weakest skills (warm-up, error analysis with the group's chosen wrong answers, worked examples, practice, exit task); teacher copy with key, student copy.
- **Placement test:** `#/placement`, 3 adaptive questions per chosen chapter, level 1-5 saved in the browser, used by the learning path and sent in practice reports.
- **Own scanner (replaces ZipGrade):** `scan.html` + `omr.js`: prints an A4 answer sheet (4 corner squares, bubbles A–E, up to 75 questions, blank or per roster with printed name and number); the teacher photographs filled sheets, the browser finds the squares, corrects the perspective and reads the bubbles; teacher checks names and unclear answers, then saves into the results. Tested on synthetic distorted, shadowed photos (0 errors); not yet tried with real pencil marks.
- **Speed drill:** `#/drill`, 60 seconds of easy questions from one chapter, record per chapter saved in the browser; counts as practice days.
- **XP and levels:** +10 per right answer (+15 on a 5-in-a-row streak), +5 in the drill, +50 for a newly mastered skill; level = floor(sqrt(XP/50))+1 with 10 Kazakh rank titles; bar on home and "Менің жетістіктерім"; XP is in practice reports (`xp`, not yet shown on results page).
- **Daily goal and avatar:** ring on the XP box (default 10 right answers a day, student can choose 5-50 on "Менің жетістіктерім"; reaching it gives +20 XP once a day); the avatar emoji changes with the level (10 stages).
- **Certificates:** `certificate.html` (home card for teachers): A4 landscape, names from a group roster or typed, award text, date, teacher; students can open it prefilled from "Менің жетістіктерім".
- **Weekly leaderboard (teacher):** results page, practice section: top 10 by growth in right answers between reports at least 7 days apart (effort, not accuracy); printable. Students do not see it (no server).
- **Mistake notebook:** button "📓 Қателер дәптері" on the student page of the results: per weak skill the wrong test questions with the student's and the right answer, a worked similar example and 2 practice problems; answers at the end; printable.
- **Parent weekly messages:** results page, practice section: button makes a short Kazakh message per shown student (days practised, week growth, level, weakest chapter; polite nudge if idle over 7 days) with WhatsApp and Copy buttons. First name is taken as the first word of the name (check the order of names in your lists).
- **Daily quests and chest:** 3 quests a day (picked from 6 by date: right answers, 5 in a row, daily review, drill, master a skill); finishing all opens a chest: +30 XP and a sticker (20 stickers, album on "Менің жетістіктерім").
- **Boss battle:** `#/boss/<chapter>` (link on every chapter row of "Менің жолым"): 10 mixed questions weighted to harder skills, solution shown after each, 7 right defeats the boss; best score kept, first win gives +100 XP.
- **Class challenge:** results page, practice section: set title, goal, dates -> link `#/challenge/<code>`; progress = growth of right answers in the uploaded reports of the shown group since the start date; students open the link to see the class bar and their own share. The bar updates only when the teacher uploads new reports and sends a new link (no server).
- **Homework mode (Sprint 1 of docs/WORK-PLAN.md):** `homework.html` (teacher): pick skills, due date, rule (N right per skill or mastery), weekly minutes target, group -> link `#/hw/<code>`; student sees a checklist and is auto-marked; results go back in the `SP1.` practice report (`hw`, `mn`); results page shows completion per student and who has not sent a report; "Қазір көмек керек" box (skills missed by 3+ students) with buttons to make homework, a worksheet or a lesson plan; weekly active minutes (idle over 60 s not counted) shown on the student home page and in reports.
- **Mistake hints (Sprint 2):** after a wrong answer the site can show "💡 Ықтимал қате" naming the likely error (`hints` aligned with `distractors` for choice variants, `mistakes` for number variants; see SKILL-FORMAT.md). Done so far for 78 skills (36 in fractions, decimals, percent, equations; 42 more in geometry, motion, combinatorics, divisibility, work and percent problems — ids in git history); the Kazakh wording and the guessed causes need a native/teacher check. Also shown in boss battles.
- **Class settings and rewards (Sprint 3):** `class-settings.html` (teacher): per group choose which mechanics are on (XP/avatar, weekly minutes, daily quests, daily goal ring, drill, boss), weekly minutes target and up to 5 custom class rewards (XP, level, skills mastered, streak days, weekly minutes). One link `#/cfg/<code>`, opened once by students. Earned rewards are sent in the practice report and shown on the student's detail in the results ("give the reward"). Streak now allows one free rest day in any 7. Not built (needs a server): opt-in improvement board for students, teams.
- **Parent page and mixed practice (Sprint 4):** results page button "👪 Ата-ана беттері (сілтеме)": one link per student `parent.html#p=<code>` with weekly minutes vs target, one-sentence advice, days/streak/mastered with this week's growth, homework progress and weakest chapters, print/PDF, WhatsApp share. Snapshot of the newest uploaded report (updates when a new report is uploaded and a new link sent). Student side: "🔀 Аралас жаттығу" (`#/mix`) interleaves up to 10 started skills from different chapters, recent ones likelier.
- **Comeback:** after 3+ days without practice the home page shows a friendly "👋 Қайта оралғаныңа қуаныштымыз!" card leading to a 3-question mixed restart (`#/back`); no guilt wording. Together with the free rest day in the streak.
- **Home redesign:** home now has one big "continue" card on top (next skill, or placement test for new students), compact XP/minutes, six activity tiles (review with a red badge, mixed, drill, path, achievements, placement), quests, grade tiles, and ONE "👩‍🏫 Мұғалім панелі" card (`#/teacher`) that groups the teacher tools (assign / check / motivate / content). Home page is about one third shorter on a phone. Teacher tools are no longer mixed into the student view.
- **Results page tabs:** the results page now has a sticky tab bar (📈 Жаттығу белсенділігі, 📝 Тесттер, 👥 Топ тізімдері, 💾 Көшірме) so only one group of sections shows at a time (about half the length). Opens on the practice tab if practice data exists; the last tab you chose is remembered.
- **Skill page feedback:** answers stay readable after answering (green tick on the right one, red cross on the chosen wrong one), the right answer is shown in its own box, the "Next" button sticks to the bottom of the screen so it is always under the thumb.
- **Bottom menu:** fixed bar on the main site (Басты, Жолым, Жетістіктер, Мұғалім) with the current page highlighted; hidden when printing. The sticky "Next" button sits above it.
- **Teacher header:** all teacher pages (homework, worksheet, test, results, scanner, class settings, certificate) share one sticky top bar (`practice/teachernav.js`): a "👩‍🏫 Панель" link back to the teacher panel plus the same tool links on every page, current page highlighted, hidden when printing.
- **Teacher "Today" box:** top of the teacher panel (`#/teacher`): who has not practised for 7+ days, who has not sent a report (from class lists), homework due soon or overdue with how many finished, skills many students missed, backup older than 14 days, stale data. Each line has a button to the right page; empty state explains the 3 first steps. Uses only data saved in this browser.
- **First-time tour:** a new student (no progress, tour not seen) gets a 3-step welcome on the home page (what to press, XP and quests, 10-15 minutes a day), skippable; shown once (`sanzhol.tour`). Kazakh text needs a native check.
- **Display settings:** on the student "Жетістіктер" page, box "⚙️ Көрініс": text size (A, A+, A++), calm mode (no animations), high contrast; saved on the device (`sanzhol.ui`) and applied on every page of the main site. Text size uses CSS `zoom` (works in Chrome, Safari and recent Firefox).
- **Study with a friend (`#/duel`):** a student plays 5 questions (from started skills, topped up with easy ones), then sends a link; the friend gets exactly the same 5 questions (same random seed) and sees who won (more right, then faster) with a share text. No server; the link carries the first player's name, seed, skill ids and result. Duel answers still count as normal practice; +10 XP.
- **Class report for administration (`class-report.html`):** one printable page per group from the uploaded practice reports: active share (7 days), median weekly minutes vs target, mastered skills, goal reached, auto-written summary sentences, homework completion, hardest skills, a student table with minutes bars and growth; option to hide names (numbers only) for sharing. Linked from the teacher panel and the teacher top bar ("🏫 Есеп").
- **Auto weekly homework:** teacher panel box "⚡ Келесі апта үшін үй тапсырмасы": pick a group, one click builds a homework (the up-to-5 weakest skills of that group from the uploaded reports, rule 5 right per skill, due in 7 days, weekly minutes target kept), saves it in the assignments list and gives a WhatsApp/copy link. Needs at least 3 weak skills, otherwise it points to manual creation.
- **Chapter map (`#/map`):** winding trail of chapter circles per grade with a progress ring (grey = not started, amber = in progress, green + 🏅 = all skills mastered), 📍 on the chapter to continue (scrolled into view), tap opens the chapter. The home tile and the bottom menu now point to the map; the old list is still at `#/path` ("Тізім түрінде көру").
- **Daily reminder:** on the student "Жетістіктер" page, box "⏰ Күнделікті еске салу": pick a time, press the button, a calendar file (.ics, repeating daily event with an alarm) is downloaded; opening it adds the reminder to the phone calendar. File content checked; not yet tried on a real iPhone/Android (teacher to test).
- **Class quiz, Kahoot style (`quiz.html`, student `#/quiz/<code>`):** teacher picks skills, number of questions (5-20) and seconds per question (10-60) and gets one link. Every student gets the SAME questions (shared seed), with a countdown bar; points = up to 1000 for a right answer (faster = more) + 100 per answer in a streak (max +500); wrong or timeout = 0. At the end the student gets a result code `QZ1.…` to send to the teacher; the teacher pastes codes into the same page and sees a podium, a table and a projector mode. NOT live: results arrive by code. A real live room with a PIN and a live leaderboard needs the shared database (Supabase) and is the next step for this feature.
- **Teams (`teams.html`, student `#/team/<code>`):** from a saved class list the teacher makes 2-6 balanced teams (strongest-to-weakest snake draft by mastered skills, with a reshuffle button). Team score = average of each member's weekly minutes capped at the target (cooperative: nobody can carry the team alone). Weekly team board with medals, projector mode, print. One link for students: they pick their name and see "🦁 Арыстандар командасы" on the home page. Not yet: team totals inside the class quiz board.
- **Class goal thermometer (`class-goal.html`, student `#/goal/<code>`):** teacher sets one shared goal for a group (correct answers gained, mastered skills gained, or total weekly minutes), a target, dates and a reward; a thermometer with 25/50/75/100% milestones and a projector mode shows progress computed from the uploaded reports (gain since the start date). One link gives students a snapshot card on their home page (shows "data as of" date; teacher re-sends after uploading new reports). Cooperative, no ranking of students.
- **Collectible cards (`#/cards`, link on the achievements page):** one animal card per curriculum chapter (animal fixed by chapter id). Tier by mastered share: 1+ skill = bronze, 50% = silver, 100% = gold (glow); locked chapters show a grey "?"; newly reached tiers show a red "ЖАҢА!" tag once. Stored: `sanzhol.cardseen`.
- **Seasons (`#/season`, link on the achievements page):** fixed 28-day seasons from 2026-01-05, each with a theme name/emoji (8 rotating). Medal is for effort: active days in the season (8 bronze, 16 silver, 24 gold), shown with progress bar and days left; finished seasons are archived in `sanzhol.seasons` with a toast at the next visit. No resets of progress or XP. Season names need a native Kazakh check.
- **Projector team quiz show (`board.html`, teacher tool):** teacher picks skills, 2-6 team names, 5-20 questions, timer (or none); full-screen dark board with big question and coloured A/B/C/D answers, countdown bar, "reveal" (Space), then teacher taps which teams were right (+100, every 5th question double; tap again to undo), live team scoreboard, winners screen with replay. No phones or server. Only choice/text questions are used (typed-number questions are skipped).
- **Projector topic grid, Jeopardy style (`jeopardy.html`):** teacher picks skills; each chosen section becomes a column (max 5) with five cells 100-500 (easy to hard by skill difficulty). Teams take turns picking a cell; full-screen question with A/B/C/D, Space reveals, teacher presses right (+points) or wrong (minus half); turn passes to next team; winners screen when the grid is empty. Only choice/text questions.
- **Classroom games, shared engine (`games.html`):** one setup (skills, teams, questions, timer, power-ups) and two formats so far: 🏇 Бәйге (2-6 teams, horses on lanes, +1 per right answer, every 3rd right answer in a row = speed boost +1, first to the finish wins) and 🪢 Арқан тартыс (2 teams, teacher taps who answered right first, flag moves along the rope). Power-ups once per team per game: ⚡ ×2 move and 🔍 50/50 (hides two wrong options). Teacher-controlled, no devices, Space key for reveal/next. Game rewards are not mixed with mastery scores. Planned formats (from the teacher's idea list): Mystery boxes, Boss battle, Football, Territory wars, Escape room; live QR join needs the database.
- **More formats in `games.html`:** 🎁 Жұмбақ қораптар (Mystery boxes: each right team gets +1 and opens one of 12 boxes with +1/+3/+5/+2, steal 2 points, or a bomb -2; most points wins) and 👹 Бастық шайқасы (Boss battle, cooperative: all teams together; each right team hits the dragon, if fewer than half the teams are right the class loses a heart of 5; boss HP scales with teams and questions; class wins or loses together). Same power-ups.
- **Football and Көкпар in `games.html` (2 teams):** a pitch with two goals; teacher taps who answered right first and the ball moves one step toward the other goal (4 steps = goal, ball back to centre, big "ГОЛ!" banner). Көкпар adds possession: the team that holds the goat and answers right again moves an extra step. Most goals after the questions wins; same power-ups.
- **Five more formats in `games.html`:** 🚀 Ғарыш, 🏎 Формула and 🏔 Тау жарыстары (same race rules as Бәйге with their own track and icon), 🏗 Мұнара салу (each right answer adds a floor, every 3rd in a row adds one more, first to 10 floors wins), ⭕ Нөлдер мен крестиктер (2 teams; the team that answers right first places a mark on a 3x3 board; a line wins the round; most rounds won after the questions wins).
- **Game report + homework (in `games.html`):** at the end of every game the teacher sees a "📊 Мұғалімге есеп": share of teams right per skill (⚠️ under 60%), the 3 hardest questions, and a button that opens the homework page with the weak skills already ticked. Reports are kept in `sanzhol.gamelog` (last 40). For first-to-answer formats (tug, football, kokpar, tic-tac-toe) only the first team is counted. Also fixed: the homework preselect no longer errors on the game/board pages.
- **Games hub (`game-hub.html`):** one page with a card for each of the 14 classroom games (grouped: races, two-team duels, game shows, cooperative); cards open the game with the format pre-selected (`games.html?f=…`). The teacher panel and teacher top bar now link to the hub.
- **Prizes from games:** at the end of each game (in `games.html`) the teacher gets a prize link per team (winner +40 XP and 🥇, second +25 and 🥈, others +15; boss battle: all +40 and 🏆 if the dragon is beaten, else +15 and 🛡). Students open `#/prize/<code>`: XP is added once per game (claimed ids stored), a game medal goes to the shelf "🎮 Ойын медальдары" on the achievements page (`sanzhol.gamemedals`). Prizes never change mastery scores. Caveat: links can be opened by anyone with the link; XP per link is capped at 60.
- **Three more formats in `games.html`:** 🎡 Бақыт дөңгелегі (right teams spin a wheel: +1…+5, ×2, steal, -1), 💰 Миллионер (teams take turns climbing a 10-step ladder; wrong answer falls back to the safe step 5 or 0; first to 10 wins), 🔨 Білім аукционы (teams bid points after seeing the question; the highest bidder answers and wins or loses the bid; start 10 points). The hub lists 17 games.
- **Sounds and animations in `games.html`:** WebAudio tones (no sound files): countdown ticks in the last 5 seconds, a "ding" on reveal, pops on taps and box opening, wheel ticks, boss hit boom, goal/win fanfare, a sad tune when the dragon wins; confetti rain on winner screens; 🔊/🔇 button top right (remembered in `sanzhol.mute`).
- **Class trophy shelf (`trophies.html`, student `#/shelf/<code>`):** a wooden trophy case per group, projector mode. Trophies come automatically from games (pick "Кубок үшін топ" in games.html; a clear winner or a beaten boss adds one) and from reaching a class goal (class-goal.html), and the teacher can add trophies by hand. Link gives students a shelf card on their home page. Stored in `sanzhol.trophies`; trophies are never deleted.
- **New power-ups in `games.html`:** ⏳ +15 seconds (once per team, only when a timer is on; the bar and ticks restart) and 🛡 Shield (once per team, only in Millionaire, Auction, Boss battle, Mystery boxes and Wheel: stops the fall on a wrong answer, the lost bid, the heart loss, or a bomb/minus). Together with ⚡ ×2 and 🔍 50/50.
- **Sounds in the team quiz show (`board.html`) and topic grid (`jeopardy.html`):** same ticks, ding, pops, fanfare, confetti and 🔊/🔇 mute as the games page (one shared setting `sanzhol.mute`).
- **Student mini-games (`#/mini`, tile on the home page):** ❤️ Тірі қал (3 lives, difficulty rises every 4 questions, score = right answers) and ⏱ Уақытқа қарсы (10 questions, best time, +5 s per mistake), next to the existing ⚡ 60-second drill. Questions come from the student's practised skills (or easy skills if fewer than 6 practised); choice, text and single-number questions only. Records in `sanzhol.mini`; small XP reward (max 30). Does not change mastery.
- **Three more formats in `games.html`:** 🗺 Қазына іздеу (shared 4x4 map with 3 treasures +5, 5 coins +2, 4 empty, 4 snakes -2; right teams open a tile), 🏰 Аумақ соғыстары (right teams claim a tile on a 4x4 map, free or taken from an opponent; most tiles wins) and 🔐 Бөлмеден шығу (cooperative: a key is earned when at least half of the teams are right, 3 alarms end the game; needs half the questions as keys). Prizes, trophies, report and power-ups work for them too. The hub lists 20 games.
- **Tester guides updated** (`docs/TESTER-GUIDE.md` and `.kk.md`): new steps A13-A17 (mini-games, cards, seasons, teacher links, duel, tour, display) and B11-B17 (games hub, game helpers, teams, quizzes, class goal, trophies, today box). Kazakh text written by Claude, needs a native check.
- **Connect Four and Battleships in `games.html` (2 teams):** 🔴 Төртті тізбек (the team that answers right first drops a disc in one of 7 columns on a 7x6 board; four in a row wins the round, most rounds wins) and 🚢 Теңіз шайқасы (each team hides 3 ships on a 5x5 sea; the team that answers right first fires one shot at the opponent's sea; first to sink 3 wins). The hub lists 22 games.
- **Live rooms, database part (in progress):** Supabase project "Sanzhol" created (EU Frankfurt, free plan, Data API on, RLS on by default). Public URL and publishable key are in `practice/cloud-config.js` (public by design). `db/002_live.sql` = PIN rooms without student accounts: tables live_hosts/rooms/players/answers, all writes only through five functions (create room, set state, join, answer, set scores) guarded by a secret host key and a per-player token; the token and host key are unreadable from the browser. Tested on a local Postgres 16 as the anonymous role. To do: the teacher runs the SQL in Supabase, then the live game UI (teacher screen with PIN, student join page) is built.
- **Live class game on phones (Supabase):** `practice/live-host.html` (teacher: pick skills, open a room, big 6-digit PIN, projector shows question and answers, reveal with counts, top 5, final podium) and `practice/live.html` (student phone: PIN + name, colored A-D buttons, correct/wrong screen, rank, final board). `live-api.js` talks to Supabase by plain REST with 1-second polling (no library). Points: 500 for right + up to 500 for speed + streak bonus. Tested end to end with a simulated database (3 phones, 5 questions); not yet tried against the real Supabase. Needs `db/002_live.sql` run once (done by the teacher).
- **Live game results saved (Supabase):** `db/003_results.sql` (run once in SQL Editor; also swaps two 002 functions so pgcrypto is not needed) adds permanent tables live_games/live_results. Access only with a **teacher code**: the first browser creates it (`live_claim`, only a hash is stored), other computers type it. Saving (`live_save`) and reading (`live_read`) need that code; the public key alone cannot read anything. `live-host.html` has the code box, a group field and saves per-student right/total per skill at the end. New page `practice/live-results.html`: weak skills, students (weakest first), games list, group filter, CSV. Tested with a simulated database and on local Postgres 16 as the anonymous role. Student names are stored: lawyer/consent check still open.
- **Accounts, step 1 (teacher sign-in, groups, class lists, login cards):** `db/004_accounts.sql` (run once in SQL Editor): schools, profiles (admin/teacher/parent/student), groups, students. Tables are closed to the public key; everything goes through functions that check who is signed in and their school (a teacher of another school sees nothing; tested on local Postgres 16 with two teachers). New `practice/account.html` (+ `auth-api.js`): e-mail + password sign up/in (Supabase Auth, no library), first-time school setup, create groups, paste a class list, printable cards with login (`s12345`) and a one-time first code. **Student names are not sent to the cloud by default** (kept only in the teacher's browser and printed on the cards); a tick box saves them in the cloud, to be used only after the lawyer check. Students cannot sign in yet (step 2: card login + "move my progress" button). In Supabase Authentication > Providers > Email, switch "Confirm email" OFF for the pilot, otherwise sign-up waits for an e-mail link.
- **Design polish round 1:** chapter cards show a green progress bar and "N меңгерілді" (mastered skills), the bottom bar is a centred rounded panel on computers instead of stretching across the screen, cards and tiles lift on hover and press, keyboard focus is visible, animations switch off for people who prefer reduced motion. Review notes (not yet done): home screen is plain and text-heavy, the 187 "?" boxes on the cards page are heavy, skill page is plain.
- **Design polish round 2 (student home):** time-of-day greeting with the student's first name (from the saved name) and a 🔥 streak badge, round framed mascot, the three main practice buttons (Қайталау, Аралас, Жылдам) are bigger, games and achievements sit in their own group "Ойын және жетістік".
- **Design polish round 3 (practice screen):** question sits in a white card, skill code as a chip, taller progress bar, bigger answer buttons, varied praise words (Дұрыс! Тамаша! Керемет! Жарайсың! Дәл солай!) with a 🔥 run counter from 3 in a row, gentler wrong-answer label ("Ештеңе етпейді! Дұрыс жауап:"), the Next button stays on screen. Kazakh praise words need a native check.
- **Design polish round 4 (teacher panel):** tool tiles in a 2-column grid with icons instead of one long list (Тапсыру, Сабақта ойнау, Нәтиже және талдау, Қызықтыру, Мазмұн), a purple "Тікелей сабақ" button on top, and links added that were missing: live game results and the account page (groups, login cards).
- **Subject level (physics etc.):** `practice/subjects.js` + `docs/SUBJECTS.md`. Every page loads index/curriculum/curriculum-map through `SZ.p(...)`; math = same files as before, other subjects use `content/<id>/`. Subject picker on the student home and in the teacher bar appears only when a second subject has `live: true` (physics is `false` until its skills are ready). Empty physics skeleton files are in `practice/content/physics/`. Skill ids must be unique across subjects (prefix `ph`). Gaps: Content Studio, results.js skill lookup, check tools, placement test are math only for now.
- **School overview for admin:** `practice/school-report.html` (tile "Мектеп шолуы" in the teacher panel): all groups on one page, KPIs (students, active last 7 days, median weekly minutes, groups needing attention), plain-language summary, group comparison table (activity, minutes vs target, goal reached, average mastered, last homework, hardest skill) with a link to each group's class report (`class-report.html?g=<group>`), school-wide hardest skills, list of students idle 7+ days (names can be hidden). Uses the results already loaded in the browser; becomes live-from-cloud after accounts.
- **Parent page upgrade:** new box "🎉 Мақтауға тұрарлық" (streak, new mastered skills, right answers, weekly goal, homework done) and "🏠 Осы аптада үйде": up to 3 weakest skills with direct practice links plus a one-line tip for parents. Links built in `results.js` `parentPayload` (`pr`, `u`). Kazakh wording needs a native check.
- **Design polish round 5 (games hub):** the live phone game is a purple featured banner at the top, cards are colour-coded by type (races green, duels red, shows amber, together purple) with a coloured icon tile, filter chips (Барлығы / 2 команда / 3–6 команда / Бүкіл сынып) hide other cards and empty headings, and emoji that showed as black-and-white now use the colour form.
- **Style A "Қыран" (chosen by the teacher):** student home has the eagle mascot (emoji placeholder, a real illustrated mascot comes later) with a speech bubble that changes (streak / reviews due / default), gold progress bar, chunkier 3D-style buttons. Level avatars (egg etc.) stay. Rest of the student pages follow later.
- **Style A on practice pages:** result screen has the eagle with an encouraging line, 1–3 gold stars by score, raised answer/main buttons everywhere. Kazakh encouragement lines need a native check.
- **Style A on map and achievements:** achievements page opens with the eagle and a line that depends on badges earned; the map's current-chapter marker glows gold. Kazakh lines need a native check.
- **Cards page redesign:** eagle with a progress line, overall progress bar, collected cards first (best tier first), grades with cards listed first, locked cards folded into "Әлі ашылмаған: N", gold cards glow.
- **Student login (accounts step 2):** `login.html` (card username + 6-letter code + own password; later username + password), `db/005_student_login.sql` (`stu_claim`, `stu_me`; code works once, 10 wrong tries lock the card; **teacher must run 005 in Supabase before use**). Login stores group in the student's profile so reports land in the right group; home shows "🔑 Кіру" / "✅ Кірдің". Cloud progress save (step 4) is not built yet. Tested with mocks and local Postgres only, not real Supabase.
- **Teacher pages form style:** one global rule gives every dropdown, date/number/text field, text area, tick box and file button on all teacher pages the same rounded, blue-focus look (page styles still win). No page logic changed.
- **Drawn mascot Қыран:** `practice/mascot.js` draws the eagle in SVG with 4 moods (happy, cheer, think, sad); used on home (cheers on a 3-day streak), result screen (by score), achievements and cards. `SanzholMascot.svg(mood)` can be reused on any page.
- **Mascot on more pages:** sad eagle on every "bad link / not found" message (9 places), happy eagle with a tip on the teacher panel, cheering eagle on the games menu. Kazakh lines need a native check.
- **Student progress report:** `practice/student-report.html?k=<key>` (also "📄 Толық есеп" link in the Results student panel): one printable page per student from the practice codes already loaded: 6 numbers with weekly change, growth charts (mastered skills, right answers over report dates), teacher suggestion, strengths, chapter bars, skills to repeat with practice links. Needs 2+ weekly reports for the charts.
- **Class map (heatmap):** `practice/class-heatmap.html` (tile "🗺 Сынып картасы" in teacher panel): students x skills grid coloured green/yellow/red/grey from the loaded practice codes, filter by group and chapter, students needing help on top, box "hardest skills for the class", click a square to open that student's report, printable.
- **Early warning list:** `practice/early-warning.html` (tile "🚨 Назар аудару"): per group, finds students who stopped practising (4+ / 8+ days), whose accuracy dropped 10+ points, who have little time this week, a broken streak, or overdue homework; red / yellow cards with reasons, a suggested action and a copy-ready Kazakh message for the parent. Kazakh message needs a native check.
- **Group comparison over time:** `practice/group-trends.html` (tile "📊 Топтарды салыстыру"): weekly line chart per group (mastered skills per student, accuracy, minutes, active share) plus a table; names the fastest-growing group and warns about a group with no growth. Needs weekly code uploads.
- **Cloud progress (accounts step 3):** `db/006_progress.sql` (**teacher must run in Supabase**): `progress_reports`, `stu_report_save` (logged-in student, no name sent, at most every 10 min and on leaving the page / finishing a session), `acct_reports` (staff of the same school only). Results page has "☁️ Бұлттан жүктеу" which fills the same data that SP1 codes fill, so all reports (student report, class map, early warning, group trends) work from it. Names come from the local cards list or show "Оқушы №N". Tested with local Postgres (school isolation, student cannot read all) and mocks; not on real Supabase yet.
- **Live school dashboard:** `practice/school-live.html` (tile "🏫 Мектеп тақтасы"): signed-in teacher/admin; reads `acct_overview` + `acct_reports` from the cloud and refreshes every minute: 6 KPIs (registered, logged in, active 7 days, today, minutes, mastered), group table with weekly growth and accuracy, 14-day activity chart, attention list of idle students, hardest skills across the school, print/PDF, hide-names switch. Needs 004–006 SQL run and students logging in.
- **Monthly report for administration:** `practice/school-monthly.html` (tile "🗓 Айлық есеп"): pick a month and a source (cloud or loaded codes); one printable A4 page: plain-language summary paragraph, 5 numbers with change versus last month, group table, top improvers (names hidden by default), hardest skills, recommendations, signature lines. "Active" = 3+ active days in the last 30 (from the report). Kazakh text needs a native check.
- **Several teachers per school:** `db/007_teachers.sql` (**teacher must run in Supabase**): admin makes a one-time 7-day invite code (`acct_invite_create`), a new teacher signs up and enters it (`acct_join`); a teacher sees and edits only their own groups, the admin sees all groups, teachers and who owns each group. Account page has "Мұғалімдер" + "Шақыру" for the admin and a "join with code" box for new accounts. All dashboards (school live, reports) follow the same rule automatically. Tested on local Postgres with admin + teacher + another school.
- **Idea (teacher, not started):** extra agents that think about better question generation: a reviewer agent that checks finished generators for unclear wording, weak wrong answers, uneven difficulty and Kazakh phrasing and sends fixes back to `question-designer`.
- **Class lists:** results page section 4: rosters per group; shows who has not taken a test or sent a report; matches differently spelled names to the roster; included in the backup.
- No server or database exists. Not built: homework by group link, central storage of results (needs a free database and an account the teacher gives), real-file test of the ZipGrade CSV import.

## Waiting for the teacher
- Test Fractions 1 and 2 with a few students/teachers and report what reads wrong (Kazakh wording, difficulty, too easy/hard).
- Review boards and Excel for Fractions 1 and 2; apply any "Copy my decisions" text she sends.
- Confirm the **grade** (6 is a placeholder for everything).
- Confirm doubtful readings of damaged source questions: Fractions 1 A06.11 Q37, E06.1 (Q1–Q4 notation), A13.4 Q1/Q8, A12.1 Q6, A10.2 Q5–Q9, A11.2 Q6/Q8/Q10; Fractions 2 B19.2 Q5/Q6 (readings 1,4 and 6,5).
- Source questions whose printed options are wrong (generators compute their own answers): e.g. B06.2 Q21, B18.3 Q6, B18.5 Q14, B22.1 Q2, B22.3 Q11.
- Native check of Kazakh wording flagged by the generator agents (case endings after names and fractions, "бұрыс/жай бөлшек", "модуль", ordinals in A14.1, equation phrases).
- The name "Ричард" is in the random-name list of skill `as01-1` (joint work): replace if it is a real student.

## Open points for Arithmetic and Percent

## Open points for Signed numbers (topic id `signed-numbers`)
- Garbled or damaged sources (not guessed): S62 questions 6-9 (`s62-6` built from the clear model, check originals), S03 question 39 (missing bracket), S63 question 5 (3 options), S61 question 1, S08 question 3, S52 questions 1-9 (look like pairs, not decimals).
- Teacher to confirm: S02 question 1 (are the end numbers included? built as included), `s54-1` and `s57-2` are the same model (merge?), repeating-decimal results were avoided in division skills, number fields ask for the modulus when the answer can be negative.
- About 40 skills have only 1-2 source questions (numbers varied from the same shape); about 100 questions are duplicates (kept, flagged).
- Teacher's index counted 1013 questions, we found 1011 (S62: 31 of 33).
- Native Kazakh check needed (e.g. 'модулін', number endings '-ға/-ге', explanation wording).
- Both topics were imported right after sorting (the teacher chose "build now"); the boards/Excel are private, corrections can still come later.
- Many source questions are flagged (wrong options, garbled, duplicates); the generators ignore printed options and compute their own answers.
- Reconstructed readings of garbled sources that the teacher should confirm: Arithmetic `af009-4/5/6`, `af013-5`, `af022-1` (own design), `af023-1`, `af050-1`, `af058-3`, `af063-1`; Percent `p12-6` (loan = yearly interest / 12), `p24-1` (answer always "equal").
- Percent: one sorter replaced first names in 15 questions (ids in the board notes); `P22` needs the diagrams from the Word file.
- Native Kazakh check needed, especially endings after numbers, letters and "%" (e.g. "-ға/-ы/-ын", "50-дің").
- Letter fractions such as (2x+3)/4 are shown flat (engine only stacks digit fractions).
- Several skills have few distinct draws (e.g. `p08-*`, `p20-7`, `p21-1`, `p09-1`, `af052-1`, `p24-1`).
- Agents share one scratchpad folder: give each agent its own work folder (two Arithmetic agents lost helper scripts).

## Not built yet
- 9 more topic folders in Drive "sort last": bolingishtik dareje, geo, jiin koordinata, katinas, masele esep, satili tendeu juiesi, statistika, tensizdik funkcia.

## Ideas parked for later
- **Diagnostics** (page `practice/diag.html`, UI in Kazakh): part 1 done: choose skills -> printable A-E test (one ZipGrade sheet = up to 100 questions) + printable answer key + key CSV + test JSON, tests saved in the teacher's browser (localStorage; no student names in the repo). Order questions are skipped; typed-number questions get four computed wrong options. Part 2 (`practice/results.html`, built WITHOUT a real sample: the ZipGrade CSV layout is detected, not assumed; tested only with a made-up file with columns First Name, Last Name, External Id, Stu1.., Key1..): choose the test, upload the ZipGrade CSV (several files, group label), results per student and per skill over many tests, class weak skills (<60%), per-student weak skills with practice links, button to pre-select the weak skills for the next test, JSON backup/restore. Both pages are linked from the main page under "Мұғалімге". Needs checking with a real ZipGrade export (column names, multi-mark answers).
- More question types: find-the-mistake, drag into order, true/false, number line, pictures/shaded shapes.
- Possible missing fraction skills: improper↔mixed conversion, decimal↔fraction↔percent, reducing basics, LCM/GCD, percent problems, reciprocal.
- Processing another book with ChatGPT (prompt file was given to the teacher); then import with the sorting tool.
- A real big-fraction renderer (expression over expression) and accounts/analytics/teacher and parent views.


## Open points for Joint work
- Sections and difficulty were proposed by me from the skill titles; the teacher should confirm.
- Teacher to confirm: `as16-1` (eating rate subtracted from baking rate, 24 min), `as29-1` (ratio 1 : 2), `as23-3` ("3 days" read as 3 days remaining), `as19-2` equation options.
- Quadratic-equation skills show letter fractions flat (engine limit). Native Kazakh check needed on case endings after names and nouns (many nouns were used without endings on purpose).

## Open points for Ratio and proportion
- Source questions with no correct option: KN01-Q11, KN05-Q9, KN07-Q11, KA05-Q24, KA06-Q22, KA06-Q34, KA13-Q30, KA10-Q28, KA08-Q8, KA19-Q81 (not copied; generators compute answers).
- KN09 (13 questions) has no instruction line; the generator uses a generic "what is the relation between the quantities?" prompt. Check Q3, Q6, Q7, Q8.
- Cut-off or garbled: KA09-Q25, Q32, Q35-37, KA14-Q3, KA19-Q96, KA20-Q24, KA10-Q40, KA12-Q20/22. Misfiled: KA16-Q5 (train and tunnel, unassigned); KA02-Q8/Q16/Q17 belong with KA05/KA06; ka07-2 is inverse proportion rather than part/whole.
- 24 questions had first names replaced by neutral words.
- Many skills have only 1-3 source questions (e.g. ka29-1, ka33-1, ka31-1, ka32-1, ka32-2, kn03-1, ka24-2); numbers and extra variants there are my own.
- The teacher's books ("Қатынас, Пропорция мұғалім 1/2") and xlsx index files were not used.
- Native Kazakh check needed on case endings (percent endings, "-ға/-ке" after numbers, object phrases).

## Open points for Word problems
- The 73 files are very mixed (equations, ages, fractions, work/price/motion, percent, number theory, counting, logic). Sections and difficulty are the sorter's proposal; the teacher should confirm. Several families overlap (surplus/shortage, points, two-type totals, ratio after change appear in AD001-AD005); the teacher may want to merge them.
- Not built (picture, puzzle or incomplete only): AD003.34, AD003.35, AD011.3, AD017.1, AD024.1, AD025.1, AD026.2, AD031.4, AD031.5, AD034.8, AD045.1, AD046.3, AD050.8, AD051.3, AD052.5, AD056.6, AD060.3, AD062.3, AD069.1, AD071.1, AD073.2. Pictures are needed for AD017 (Q13-19), AD024, AD025, AD026, AD051-Q5, AD058-Q1, AD035-Q23.
- Damaged or no correct option in the source (not copied; generators compute answers): e.g. AD003-Q74, Q110, AD004-Q21, Q25, AD009-Q74, Q88, AD014-Q15, AD022-Q1, AD027-Q17, AD034-Q3, AD035-Q22, Q26, AD043-Q1, AD045-Q1, AD047-Q8, AD053-Q5, AD057-Q5, Q6. Ambiguous readings to confirm: AD003-Q26, AD015-Q1 (divisor vs dividend), AD037-Q1 (ship leak), AD005-Q5.
- About 220 questions had first names replaced by neutral words; fairy-tale and fictional names were kept (Маугли, Тарзан, Атос, Партос, Арамис, Дрогон …). Teacher to say whether to replace those too.
- Many skills have only 1-3 source questions; numbers and extra variants there are the builders' own. Many generators avoid case endings after numbers on purpose; native Kazakh review needed (dative/ablative after numerals and letters, "%-ын").
- Fractions with letters in equation options are shown flat (engine limit).
- The teacher's books ("Мәселе есеп мұғалім 1/2") and the xlsx index files were not used.

## Open points for Systems and continued fractions (topic id `sy-systems`)
- Sections and difficulty are the sorter's proposal; teacher to confirm. Single-question families (FR14-FR21, SY07-SY09, SY11, SY12) became one skill each; the teacher may want to merge FR06/FR07, SY08 into SY05, or FR14/FR15/FR17/FR20.
- Source questions with no correct option or damaged (not copied; generators compute answers): SY-01-Q16, Q67, Q101, Q17 (stray text), Q26, Q110; SY-05-Q4, Q5 (answer "infinitely many" missing); SY-11-Q2; SY-04-Q12 (two identical equations); SY-10-Q11; FR-02-Q1, FR-08-Q1, FR-13-Q3, FR-16-Q1, FR-05-Q5, FR-10-Q41, FR-10-Q21 and Q23 (empty text, probably pictures; unassigned), FR-11-Q5, FR-12-Q27, Q85. Ambiguous: "4/3x", "3/2x", "70/2x" read as 4/(3x), 3/(2x), 70/(2x) (FR08, FR12-Q4, Q26, Q60). Duplicates are kept in the sorting; the teacher decides which twin to retire.
- Generators build systems backwards from an integer solution, so source questions with fractional solutions are not copied exactly. Number fields take positive numbers; pairs, negatives and fractions are `text` options.
- Systems are shown on two lines (no brace). Nested fractions and fractions with letters are shown flat in parentheses (engine limit).
- Native Kazakh review needed for the step wording in `order` variants and phrases like "санына көбейтеміз".
- One of the first four full `check-skills.js` runs reported a failure that I could not reproduce in 113 later runs (which skill failed was not shown); watch for rare failures.

## Open points for Modulus, functions, inequalities, time (topic id `tf-modulus`)
- Not built (only picture questions): MA12.2, F01.1 (options are pictures), F14.1, F15.1, F16.1, F17.1 (graphs), I11.1 (number lines), T08.2 (puzzle), T09.2, T10.2, T11.1 (clock or table pictures). Send the pictures or retype them as text and I can build them. `I089.docx` is an empty file; `A-05-Q45` is not an equation and stays unassigned.
- Code clash fixed: the teacher's modulus files use codes A01–A16, the same as Fractions 1. This topic uses `MA01–MA16` (skill ids `ma05-4` etc.); the original Fractions skills are unchanged. Teacher may prefer other letters.
- Sections and difficulty are the sorter's proposal. Many families have only 1–3 source questions (22+ skills), so the generators mostly use the builders' own variants. Several overlapping skills may be merged (I03.3 with I02.2, A09 sub-skills, A06 sub-skills).
- Damaged or ambiguous source questions (not copied; generators compute answers): e.g. A-01-Q24, Q25, Q34, Q59; A-03-Q24, Q25; A-05-Q40, Q47, Q65, Q69, Q112, Q121, Q127; A-06-Q15; A-07-Q3; A-09-Q21; A-13-Q1; A-16-Q1; F-09-Q1–Q7 (is the answer x, y or the point?); F-04 ("perpendicular to the ordinate axis" read as horizontal); F-08-Q1, Q4; I-01-Q10, Q16; I-03-Q12, Q20, Q21; I-04-Q3, Q13, Q15; T-04-Q2, T-07-Q1. 10 time questions had names replaced by neutral words.
- Source options are often wrong; fractions with letters and moduli inside fractions are shown flat (engine limit); intervals, pairs and negatives are `text` options.
- Native Kazakh review needed (time-zone wording, clock wording, order-step sentences).

## Open points for Divisibility, powers, scale, expressions (topic id `dg-divisibility`)
- Not built: DI02.3, DI05.3 (puzzles), FA01.3, GC01.4, LC01.4 ("compare columns A and B" questions are garbled), CU01.2 (picture), VO01.1 (correct answer has no option), SC07.3 (needs a ruler and picture), PR01.2 (cut off). Send the missing text or pictures and I can build them. `AV-04-Q3` is incomplete and stays unassigned.
- Damaged or ambiguous source questions (not copied; generators compute answers): DI-01-Q1, Q19 (an LCM problem in the wrong file); DI-02-Q5; DI-08-Q1, Q3, Q5; DI-09-Q3; FA-03-Q8, Q9 (lost exponents); GS-02-Q1; PO-01-Q12, Q14; PO-04-Q1, Q2; PA-01-Q1 (no correct option, always even); AL-07-Q1; AV-02-Q2, Q3; SE-01-Q2; SC-02-Q26; SC-03-Q33; SC-04-Q29 ("4 times larger" length or area?); SC-06-Q11, Q13; SC-07-Q3, Q4 (wing vs bird); SC-08-Q4, Q6; UN-01-Q1; DI-02-Q2 and DI-05-Q2 are puzzles. Duplicates are kept in the sorting.
- The sorter moved many questions between the SC01–SC03 files by solution model: teacher to confirm. SC05.2 and SC10.1 are the same model and may be merged. Many families have only 1-3 source questions, so generators use the builders' own variants.
- Powers use Unicode superscripts (2⁴) in some skills and `^( )` in others; letter fractions are shown flat. Source options are often wrong.
- In `sc01-3` the direction of scale 2:5 is taken from the source: teacher to confirm. `se01-1` and `pa01-2`: builders' reading of the wording should be confirmed.
- Native Kazakh review needed (number case endings, "ЕҮОБ/ЕКОЕ" phrasing, scale wording). First names were replaced by neutral words.

## Open points for Combinatorics, probability, sequences, counting (topic id `st-combinatorics`)
- Not built: SK032.1, SK051.1, SK061.1, SK083.1 (SK083 needs Kazakh number names), SK009.2, SK105.2, SK008.6, SK020.8 (one-off puzzles); SK011.1, SK046.2, SK046.6, SK062.1, SK064.1, SK022.1, SK072.1 (incomplete or no options); SK101.1 (formula lost, picture); SK049.1 and SK073.3 (ambiguous, the answer cannot be computed). Send the missing text and I can build them.
- Many of the teacher's files hold only 1-2 questions, so the generators are mostly the builders' own variants on the same model. Overlapping skills that may be merged: SK074/SK075, SK080/SK081, SK046.3/SK014.1, SK046.5/SK047.3/SK011, SK008.3/SK082/SK097/SK098, SK023/SK024/SK058.2, SK020.4/SK036/SK103.3.
- Ambiguous or broken source questions (not copied; generators compute answers): sign of q in geometric progressions (SK-025-Q2/Q3, SK-028-Q20/Q21, SK-069-Q12–Q22, SK-110-Q11/Q13); SK-007-Q17, Q26; SK-110-Q16–Q18; SK-069-Q25; SK-046-Q15, Q16, Q17, Q27 (two problems glued); SK-054-Q2, Q6; SK-055-Q4; SK-034-Q1 (-99 or 10?); SK-050-Q2; SK-073-Q1; SK-049-Q1; SK-079-Q9, Q11; SK-042-Q3; SK-045-Q5, Q26 (options above 1); SK-077-Q1; SK-085-Q2, Q19 (table). Built with my reading: `sk034-1`, `sk071-4`, `sk009-1`, `sk092-1`, `sk103-3`: teacher to confirm.
- Some files have titles that do not match their content (SK022 joint work is combinatorics, SK044 table reading is counting, SK061 motion is a ranking trick). I moved them to the section that fits their content.
- Subscripts and powers are Unicode characters; fractions with letters are shown flat. Source options are often wrong. Native Kazakh review needed (number case endings, ЕҮОБ/ЕКОЕ phrasing). First names were replaced by neutral words.

## Open points for Sets, coordinates, concentration, mean (topic id `ag-sets`)
- Not built (only picture, incomplete or puzzle questions; 71 questions in the whole topic need a figure): AG02.1, AG04.1, AG11.1, AG16.1 (Venn diagrams), AG26.2, AG26.3, AG28.2, AG28.4, AG28.5, AG30.1, AG33.1, AG34.2, AG36.3, AG37.1, AG38.1, AG47.1 (number lines, coordinate planes, graphs). Send the pictures or retype them as text and I can build them.
- Source questions with wrong or missing options, typos or two questions glued together (not copied; generators compute answers): AG-06-Q1, AG-12-Q5, AG-12-Q9, AG-13-Q1, AG-15-Q7, AG-17-Q13, AG-17-Q28, AG-18-Q6, AG-18-Q7 (kg or litres?), AG-21-Q11, AG-21-Q13, AG-21-Q23, AG-29-Q3, AG-32-Q1, AG-35-Q2, AG-43-Q1, AG-56-Q12, AG-56-Q14, AG-57-Q9. Several units are typos ("кт" for kg).
- `ag53-1` uses the source note "1 сантикилометр = 10 м"; `ag19-9` mixes three models and may be split; `ag13-1` and `ag15-2` are my readings. Teacher to confirm.
- Overlapping skills that may be merged: AG05/AG08/AG09 (two sets), AG14/AG12 (three sets), AG19/AG17/AG21/AG23 (mixtures and concentration).
- Negative coordinates are `text` options (typed number fields take only positive numbers); negative mixed numbers are drawn from `-1(3/4)` text, check the look on screen. Native Kazakh review needed. First names were replaced by neutral words.

## Open points for Geometry (topic id `gm-geometry`)
- Not built (only picture, incomplete or puzzle questions; the figures are not in the Word text): GM004.1, GM011.2, GM013.1, GM014.1, GM015.1, GM016.1-3, GM017.2, GM019.3, GM020.1, .2, .4, .6, .7, .8, .9, GM021.1, GM022.1, .2, GM023.1, GM025.1, GM026.1, GM039.3, GM044.2, GM045.1, GM063.2, GM066.1, GM069.1, GM070.2, GM071.1, .2, GM077.1, GM079.2, GM088.1, GM090.2, .3, GM100.2, .3, GM103.1, GM117.2, GM124.1, GM125.2, GM128.1, GM131.1, GM132.1, GM133.1, GM134.1, GM135.1, GM139.1, GM144.1, GM148.1, GM150.1, GM151.1. Send the pictures or retype them as text and I can build them.
- Damaged or ambiguous source questions (not copied; generators compute answers): GM-004-Q9, GM-011-Q2 (trick), GM-017-Q1, GM-033-Q2, GM-037-Q23, GM-056-Q2, GM-062-Q4 and Q10 (two units match), GM-064-Q2 to Q8 (numbers lost, identical text), GM-096-Q6, GM-099-Q2 (circumscribed wrongly), GM-106-Q3, GM-114-Q8 and GM-103-Q1 (several problems glued), GM-125-Q11, GM-136-Q1 (15 m is probably 1,5 m), GM-137-Q1, GM-140-Q1 and Q2 (no correct option), GM-149-Q1 (all options wrong).
- Readings of mine for the teacher to confirm: ray order in `gm004-2`; `gm020-3` is a made-up model from unusable questions; `gm115-1` assumes the circumference is proportional to the radius; `gm110-2` generalises a puzzle; `gm037-4` assumes the missing question of GM-037-Q23.
- `gm030-1` is number theory, not geometry (move it?). Overlapping skills that may be merged: GM032.2 / GM033.1, GM048.1 / GM058.1. GM019.1 may belong with the side-change skills (GM037). Pie-chart families GM134/GM135 sit in the circle section.
- Thin skills: many have only 1-2 source questions; they are marked in the sorting notes. Native Kazakh review needed (ЕКОЕ/ЕҮОБ wording, number case endings after units and letters, "жыртылмаған", "қиіз үйдің табаны"). First names were replaced by neutral words.

## Open points for Columnless calculation (topic id `bk-mental`)
- The books are bare drill lines. 71 lines lost a sign or a bracket when the Word files were read (BK-02-Q14..Q50 operator, BK-03-Q13..Q19 opening bracket, many BK-17 lines, BK-14-Q39, BK-15-Q1); they were used only as models, never guessed. Teacher to supply the missing signs/brackets if she wants them as exact exercises.
- BK20 (Gauss) repeats the same lists 3-4 times (79 lines flagged duplicate, kept); generators are parameterised.
- Readings of mine: `bk03-2` is (a+b)–c; the lost operator in BK02 is "–"; BK-19-Q11 read as three numbers.
- Skills that may be merged: BK02.1/BK02.4, BK09.2/BK09.3, BK06.1/BK06.2, BK21.1/BK21.2.
- Order-step variants in `bk17-*` fix independent steps in left-to-right order. Native Kazakh review needed (instruction "Бағансыз есепте:", "азайтқыш/азайғыш", "пропуск" in `bk08-4`).

## Motion problems (topic `mt-motion`, prefix MV, grade 6 placeholder)
- 176 skills in 16 subtopics and 2 sections (road motion; river motion), built from the SVT books (Drive "sortirovka svt": 717 questions sorted by an outside tool into 205 skills; 20 skills already covered by our database and 9 duplicates were left out). Each skill has 3-4 variants. Difficulty was re-rated from the source questions (10 skills at 1, 21 at 2, 58 at 3, 61 at 4, 26 at 5; mostly judged from the title and the first question): teacher pass still welcome. Kazakh wording and the summaries need a native check.
- Checks: check-skills 4/4 ok, check-coverage STALE 0. Several printed answer keys in the source are wrong (builders solved them themselves); about 60 questions had missing numbers or options and were rebuilt from the model. Comparison of the SVT skills with the database: `practice/content/proposals/svt-map.json` (proposal, names only).

## EduCon 1 (math): partly applied (proposal file `practice/content/proposals/educon-1-map.json`)
- 167 skills proposed by an outside tool for 800 exam questions (ids `ECM-<test>-<n>`, ids only). Page review of pages 127-288 gave about 400 flags; all per-question corrections are in the proposal file.
- Applied on the teacher's word: 11 clean question ids added to 7 existing skills (only one-to-one matches, unflagged), and topic `ec-educon` (grade 6 placeholder) with 10 new unbuilt skills `EC01.1`-`EC10.1` (75 ids, Kazakh names/sections/difficulty set by Claude, native check needed). No generators yet; 20 + 22 of those ids need a picture or single review.
- Not applied: everything else in the mapping (62 review skills, splits of ecm012/ecm044, moves, duplicates) stays a proposal.
- Built: EC01, EC02, EC03, EC04, EC05, EC08 (each one generator with several variants; check-skills 3/3 ok, check-coverage STALE 0, screen sweep ok). Still unbuilt: EC06, EC07, EC09 (picture), EC10 (single questions). Kazakh wording needs a native check. The EC02 builder found that 4 of its 5 source questions look wrongly sorted (ECM-10-38, 15-10, 11-34, 18-04).
- Splits applied (Claude's own proposal, teacher may change): ecm012 -> EC11-EC16, ecm044 -> EC17-EC20, all 10 built (check-skills 4/4 ok, STALE 0, screen sweep ok). Original ids stay on the old skills; nothing removed. Native Kazakh check needed. Nested fractions show flat.
- EduCon v2 (second GPT version, file `practice/content/proposals/educon-2-levels-prereq.json`): 378 finer skills, a level 1-3 for every question, a prerequisite (text) for every skill. Applied: the difficulty of our 20 EC skills now follows the mean v2 level (1->1, 2->3, 3->5): 11 skills changed by one or two steps. Not applied: prerequisites (the site has no prerequisite feature yet) and the 378-skill split (189 have one question only). The book answer key from v2 is NOT stored in the repo.
- Next: the picture families (EC09), EC06, EC07, EC10 single questions, the SVT catalog, a prerequisite feature if wanted.


## Textbook curriculum view (grades 5 and 6)
- `practice/content/curriculum.json` = merged table of contents of the Atamura and Mektep grade 5/6 textbooks (chapters and sections only).
- `practice/content/curriculum-map.json` = which section each skill sits in (ids only; "x" = outside both books). 1813 skills in sections, 262 extra (mostly motion). 275 placements are low confidence and need the teacher's check.
- Main page now has 5-сынып, 6-сынып, Қосымша тақырыптар; the old topic list stays under "Барлық тақырыптар".
- Gaps: 16 empty sections; no sections for probability, concentration/mixtures, ordinary motion. Crowded: percent word problems (113), part of a number (98), ratio division (67).

- Extra view now has real sections: road and river motion (by subtopic), work, mixtures, units and time, probability, number puzzles/logic, olympiad tasks (`curriculum.json` -> `extra`). No skill is left unplaced. 29 placements are still low confidence.

## Gap skills for empty textbook sections (topic cr-gaps, prefix CR)
- 31 new skills (CR01-CR12) fill empty textbook sections: coordinate ray, fractions on the ray, reading decimals, subsets, decimal division, multiplying by 10/0,1, periodic decimals, addition/multiplication properties, numeric equalities, direct proportion, substitution method.
- Still without skills (need pictures): measuring/constructing angles, spatial figures, vectors, graphs of processes. The three "repeat" sections are collections, not skills.
- Kazakh wording needs a native check (case endings after numbers, set braces are fullwidth, "ішкі жиын", "үлестірімділік қасиеті").

## Grade 5 Kazakh textbooks sorted (proposal, not applied)
- `practice/content/proposals/books-g5-kk-map.json`: 2372 numbered exercises of Atamura 2017 (parts 1-2) and Mektep 2017 (parts 1-2), each as ref, skill id (or "none" + short gap note), confidence, flag. Ids only, no exercise text.
- 1536 matched an existing skill (396 different skills); 836 are "none" (gaps); 902 flagged (pic/ocr/multi); 293 low confidence.
- Russian editions skipped (same content). Grade 6 Kazakh Mektep book is not on Drive yet.

## Grade 6 Kazakh Mektep textbook sorted (proposal, not applied)
- `practice/content/proposals/books-g6-mektep-map.json`: numbered exercises of the Mektep 2018 grade 6 book (parts 1-2) mapped to skill ids (or "none" + short gap note), with confidence and flags. Ids only, no exercise text.
## School book sorting: grade 6, Atamura (Kazakh) — proposal only
- `practice/content/proposals/books-g6-atamura-map.json`: 1648 numbered exercises from both parts mapped to our skill ids (ref = part-pdfpage-exercise; no exercise text in the repo). 1235 matched a skill (478 different skills used), 413 matched nothing ("gap" note in the file), 584 flagged (picture / OCR / several skills), 220 low confidence.
- Biggest gaps: river-current and raft motion, "check that a pair of numbers solves an equation or system", angles with perpendicular/intersecting lines, modulus equations, adding/multiplying numeric equalities and inequalities termwise, drawing vectors, plotting points, periodic decimals with mixed periods.
- Only the Atamura grade 6 Kazakh books (under 10 MB) could be downloaded from Drive. Grade 5 and Mektep grade 6 files are over the connector's 10 MB limit; Russian editions skipped (same content).
## Gap skills from the textbook sorting (topic bg-gaps, prefix BG)
- 36 new skills BG01-BG36 for the biggest computable gaps found in the grade 5-6 Kazakh book sorting (interval intersection, mixed numbers, percent of a number, rounding, river/chase motion, simple equations, decimal/fraction conversion, perimeter/area/volume, etc.). They sit in their textbook sections (curriculum-map) and in topic "bg-gaps" in the old list.
- Checked: check-skills 8 runs OK, coverage STALE 0, on-screen sweep clean.
- Kazakh wording needs a native check. Still missing (need pictures or drawing): constructions, measuring, reading charts, plotting points.

## Grade 5 textbooks re-sorted chapter by chapter (proposal, teacher review pending; 2026-12-28)
- `practice/content/proposals/books-g5-deep-map.json`: both Kazakh textbooks, 424 atomic skills, 2599 entries (ids and skill names only), 95 unassigned. 111 skills marked existing, 147 new but partly covered, 166 new (matched mostly by title; check generators before reusing).
- Replaces the shallow `books-g5-kk-map.json` as the basis for new generators. The new ones are now built (below).
- Teacher reviews the private board "Grade 5 sorting: review boards" (claude.ai/artifact/9iZnuwPxs426y73iFpnW59) and pastes "Copy my decisions" back. Exercise text lives only there.
- Teacher decided: drawing/measuring tasks become multiple-choice questions; decimal word problems stay separate skills from fraction/whole-number ones.
- Open: mistakes found in the books, native Kazakh check of titles.

## New grade 5 textbook skills built (merged in PR #150; 2026-12-28)
- 313 generators for the skills marked new or partly new in the deep sort: topics `g5-nt, g5-dv, g5-fc, g5-fd, g5-dc, g5-dd, g5-st, g5-pt, g5-gn, g5-dg, g5-mx` (ids `dv11-1` etc.), placed in the textbook chapters via `curriculum-map.json` (confidence "m"). Difficulty is the sorter's proposal.
- Checked: check-skills ok, check-coverage STALE 0, all 313 opened on screen without errors. The teacher has not reviewed questions or the sorting boards; Kazakh wording needs a native check.
- The site has no pictures: drawing, measuring and figure tasks were turned into word descriptions or multiple choice, or left out of the skill.
- The 111 "existing" matches were not re-verified against their generators.

## New grade 6 textbook skills built (merged 2026-12-28)
- All grade 6 Kazakh textbooks (both publishers) sorted chapter by chapter: 403 skills; map in `practice/content/proposals/books-g6-deep-map.json` (ids and skill names only).
- 230 generators for the new and partly new ones: topics `g6-rp, g6-in, g6-as, g6-md, g6-ae, g6-eq, g6-iq, g6-co, g6-sg, g6-sy` (ids `hrp01-1` etc.), placed in the grade 6 chapters (confidence "m").
- Checked: check-skills ok, coverage STALE 0, all 230 open on screen without errors. No teacher review; Kazakh needs a native check.
- Picture tasks (number lines, graphs, figures) are described in words; 6 drawing/measuring skills not built. The Mektep teacher's guide was not sorted.

## Grade 7 and deeper grade 6 (merged 2026-12-28)
- Grade 7 (newest 2025 editions: both algebra and both geometry books): 429 generators (ids j..), 10 chapters in the grade 7 view (curriculum.json), home page has a 7-сынып button. Proposal map: proposals/books-g7-map.json.
- Grade 6 second pass: gaps and too-broad skills filled; 425 grade 6 textbook generators (ids h..) in total.
- Pictures: a variant can have a "figure" (practice/figure.js, format in SKILL-FORMAT.md). Small exact decimals are no longer rounded away.
- Checked: check-skills, check-coverage (STALE 0), every new skill opened on a phone-size screen. NOT checked: teacher review, Kazakh by a native speaker, a second independent check of every question against the books.
- Book misprints found by the builders were not copied into questions.
- Next: grade 7 second pass, then grades 8 and 9.


## Grade 8 (merged 2026-12-28)
- All grade 8 books in the Drive folder (2018 editions, no newer ones there): 14 topics sorted into 603 skills, 603 generators (ids q..), 14 chapters in the grade 8 view, home page has a 8-сынып button. Proposal map: proposals/books-g8-map.json.
- Grades 6, 7 and 8 have all had a separate "check every question" pass. Teacher review and native Kazakh check are still needed.
- Scans gsm pages 104-105 are blank (start of the Smirnov area section is lost). Several book misprints and ambiguous exercises were not copied.

## Grade 9 textbooks (live; teacher review pending; 2026-12-29)
- `practice/content/proposals/books-g9-map.json`: 15 chapters from all grade 9 algebra and geometry books (ids and skill names only).
- All 684 new skills have generators, a separate check pass was run, and they are arranged in 15 chapters (g9-1..15). Merged (PR #181) and live. New Kazakh wording needs a native check. Printed pages 90-91 of the Abylkasymova vol. 1 scan are blank.

## Grade 10, social-humanities track (ҚГБ; live, merged in PR 184; 2026-12-29)
- Separate tile "10-сынып ҚГБ": 12 chapters `g10h-1..12`. 36 new skills (ids `x*`); everything else reuses existing skills.
- Curriculum sections may now list their own skill ids (third element), so one skill can sit in both grade 10 tracks. Teacher pages read it too.
- Map (ids only): `practice/content/proposals/books-g10s-map.json`. New generators had an independent answer check.
- Open: new Kazakh wording needs a native check; Солтан printed pages 75 and 88 are cut off in the scan.

## Grade 10, natural-math track (live, merged in PR 183; 2026-12-29)
- 18 chapters `g10-1..18`, 666 new skills (ids `w*`), 10-сынып tile in `practice/app.js`. 72 skills already on the site are not repeated in these chapters.
- Sorting map: `practice/content/proposals/books-g10-map.json` (ids and skill names only). Every batch got an independent answer check.
- 3D solids are described in words (the site cannot draw them). Drawing and proof tasks are multiple-choice.
- Open: new Kazakh wording needs a native check; some Солтан pages are cut off in the scan (printed pages 12, 59, 112, 153, 173, 185).
- Social-humanities books are not sorted.
- Older skill `ag57-2` (grade 8) can rarely produce a zero range; left unchanged.

## Grade 11, natural-math track (built 2026-12-29)
- 19 chapters `g11-1..19`, 587 new skills (ids `y*`), 426 older skills reused; 11-сынып tile in `practice/app.js`.
- Sorting map (ids only): `practice/content/proposals/books-g11-map.json`. Every batch got an independent answer check.
- Drawing and proof tasks are multiple-choice; 3D solids are mostly described in words; some exponents show with "^".
- Open: new Kazakh wording needs a native check; teacher to confirm water pressure answers (g = 10, kN) and that "axes of symmetry" counts line axes only.
- Social-humanities grade 11 books are not sorted.

## Grade 11, social-humanities track (ҚГБ; built 2026-12-29)
- Separate tile "11-сынып ҚГБ": 14 chapters `g11h-1..14`. 25 new skills (ids `z*`); everything else reuses existing skills.
- Map (ids only): `practice/content/proposals/books-g11s-map.json`. New generators had an independent answer check.
- Open: new Kazakh wording needs a native check; some book self-test questions have no correct option or broken data.

## Grade 4 (built 2026-12-29; Акпаева 2023, Kazakh)
- 4-сынып tile, 14 chapters `g4-1..14`, 135 new skills (ids `u*`), plus reused older skills. Map (ids only): `practice/content/proposals/books-g4-map.json`.
- Every batch got a separate answer check. Open puzzles, drawing and "make up your own problem" tasks are not asked.
- Open: new Kazakh wording needs a native check (clock phrases especially); several book exercises are misprinted or unsolvable.
- `practice/figure.js` can clip shape side labels of about 5+ characters (platform file, not changed here).

## Grade 3 (built 2026-12-29; all 2026 Kazakh books: Кененбаева 1-2, Оспанов 1-2, Каинбаева)
- 3-сынып tile, 14 chapters `g3-1..14`, 150 new skills (ids `t*`) plus 39 reused. Map (ids only): `practice/content/proposals/books-g3-map.json`.
- Every batch got a separate answer check. Drawing, measuring and "make up your own problem" tasks are not asked.
- Open: new Kazakh wording needs a native check; several book exercises are misprinted or have no single answer.

## Grade 2 (Оспанов 2022, parts 1-2; Акпаева 2019, parts 1-4)
- 2144 exercises sorted (ids only in `content/sorting.json`), 135 new `s*` skills plus 6 reused, 12 chapters (g2-1..12).
- Map of chapters to source ids: `content/proposals/books-g2-map.json`. Kazakh wording still needs a native check.
- Live (merged in PR 189).

## Grade 1 (Акпаева 2023, parts 1-2)
- 647 exercise entries sorted (ids only in `content/sorting.json`), 69 new `r*` skills plus 1 reused, 11 chapters (g1-1..11).
- Map of chapters to source ids: `content/proposals/books-g1-map.json`. Kazakh wording still needs a native check.
- Live (merged in PR 190).

## Deeper re-sort of the first topic sortings (one folder at a time)
The teacher wants every earlier topic sorting ("sort last" folders, "3 kitap", Educon) re-sorted much deeper and the
deeper version to replace the old one on the site. The old version is kept in `practice/content/archive/`.
- Бөлшектер 1: 136 skills (codes OH, OI) replace the 93 A/E skills. Live (merged in PR 193).
- "3 kitap": 693 skills (OA-OE) replace the 70 BK skills. Live (merged in PR 204).
- Typed decimal answers: margin narrowed from 0,011 to 0,005 (practice/engine.js).
- Percent ("sortirovka paiz"): 190 skills (OJ-OL) replace the 129 P skills. Live (merged in PR 196).
- Teacher sent Excel files of the three sorts; sorting files are session scratch files.
