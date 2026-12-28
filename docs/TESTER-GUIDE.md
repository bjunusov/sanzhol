# Санжол: how to test the platform (for the tester teacher)

You are testing **how the site works**, not the maths. Do not check whether a problem is mathematically good. Check: does every button do what it says, is anything confusing, broken, or slow, and is the Kazakh text easy to understand?

Site: https://bjunusov.github.io/sanzhol/
Time needed: about 90 minutes (you can split it over several days). Use **made-up student names** only (for example "Test Bala 1"), never real children.

## Before you start
1. Use two devices if you can: a **computer** (you as teacher) and a **phone** (you as student). One device is fine; use two different browsers (for example Chrome and a private window).
2. Open the site and press **Ctrl+Shift+R** (Mac: **Cmd+Shift+R**) to load the newest version. On a phone: close the tab and open it again.
3. Do not clear the browser data during the test (progress is saved in the browser).
4. Keep a notes file. For every problem write: **where** (page and button), **what you did**, **what you expected**, **what happened**, a **screenshot**, and the device (for example "iPhone Safari" or "Windows Chrome").

## How to rate each step
Write **OK**, **Problem** (something broke or is wrong) or **Confusing** (works, but you hesitated or did not understand). "Confusing" is as important as "Problem".

---

## Part A: Student side (on the phone)
**A1. First look.** Open the site. Is the home page clear? Do you know what to press first? Are all texts readable and in Kazakh?

**A2. Find and practise a skill.** Use the search box (type a word such as "бөлшек"), or open a grade and chapter. Open one skill. Answer 5 questions: some right, some wrong.
- After a wrong answer: do you see the correct answer and an explanation? On some skills you also see a yellow box "💡 Ықтимал қате". Is it clear?
- Is the "Әрі қарай" (next) button always easy to find?
- Do fractions look stacked (numerator over denominator)?
- Does the progress bar of the skill move?

**A3. Typed answers.** Find a question with a typed number. Type with a comma (2,5) and with a dot (2.5). Leave it empty and press the button. Does the site behave sensibly each time?

**A4. Daily review.** On the home page open "🔁 Бүгінгі қайталау" (if it says nothing is due, practise more skills first and come back the next day). Does it make sense?

**A5. Mixed practice.** Open "🔀 Аралас жаттығу". Questions should come from different chapters.

**A6. Speed drill.** Open "⚡ Жылдам есептеу". Does the 60-second timer work? Is the result screen clear? Is your record saved when you play again?

**A7. Level, goal, quests.** On the home page and on "Жетістіктер" (tile on the home page) check: XP bar and level, avatar (can you change it?), daily goal ring, daily quests and the chest. Do they change after you answer questions? Is anything unclear or cheating-friendly (can you get a reward without really working)?

**A8. Boss battle.** In a chapter list find the "👹" boss link. Play a battle. Do lives, the timer and the end screen work?

**A9. Learning path and placement test.** Open "🧭" (path or "next skill") and the placement test "🎯 Деңгейімді анықтау". Does "next skill" send you somewhere sensible?

**A10. Certificate.** If a certificate button appears (after mastering skills), open it and try printing or saving as PDF.

**A11. Phone comfort.** Rotate the phone. Zoom the page. Use it with one thumb. Are buttons big enough? Is any text cut off?

**A11b. Welcome back.** (Needs a student who has not practised for 3+ days. If you cannot wait, ask the owner to simulate it.) The home page should show a green card "👋 Қайта оралғаныңа қуаныштымыз!". Press it: exactly 3 easy questions. The text should feel friendly, not scolding.

**A12. Wrong turns.** Press the browser's Back button in the middle of a skill. Close the tab and reopen the site: is your progress still there?

**A13. Mini-games.** On the home page press "🎮 Мини-ойын". Play "❤️ Тірі қал" until you lose 3 lives, then "⏱ Уақытқа қарсы" (10 questions). Do the records appear on the menu? Is it fun? Does it feel too hard or too easy?

**A14. Cards, seasons and medals.** Open "🏅 Жетістіктер". Press "🃏 Карточкаларым": locked chapters show "?", chapters with mastered skills show an animal in bronze, silver or gold; a red "ЖАҢА!" tag shows once. Press the season button: the page shows a theme, days left and a medal that depends on active days (not on talent). Is it clear how to get the next medal?

**A15. Links from the teacher (team, class goal, trophies, prize).** Ask the teacher part (B13-B16) to make the links, then open each one on the phone: the team link (pick your name; the home page shows your team), the class goal link (a thermometer card), the trophy shelf link (a shelf card) and a prize link (XP and a game medal; open it twice: the second time it must say it was already taken). Do the cards look right and is the text understandable for a child?

**A16. Study with a friend and the first-time tour.** Open "🤝 Доспен", make a duel link and play it in a private window: both players must get the same questions. In a private window also check the short first-time tour: can you skip it? Is it clear?

**A17. Display settings.** On the achievements page change the text size, "calm" mode and high contrast. Do all pages stay readable?

---

## Part B: Teacher side (on the computer)
**B1. Homework link.** Open the site, open "👩‍🏫 Мұғалім панелі" at the bottom of the home page, then "Үй тапсырмасы (сілтеме)" (page `homework.html`). Create a homework: a title, group "TEST", a due date, choose 3 skills in the tree, rule "5 right answers per skill", weekly minutes 30. Press the button to make the link.
- Copy the link and open it **on the phone**. The checklist should show your 3 skills.
- On the phone, answer questions in those skills. Does the checklist tick when you reach 5 right answers?

**B2. Class settings.** Open `class-settings.html` (in the Мұғалім панелі). Group "TEST". Switch off two things (for example the drill and quests). Add one reward (for example "Мақтау қағазы" at 10 XP). Make the link and open it **on the phone**.
- The switched-off items should disappear from the phone's home page.
- The reward should appear in a box. Answer questions until you reach 10 XP: a message "Сыйлық ашылды" should appear.

**B3. Student report.** On the phone: "Жетістіктер" (tile on the home page) → enter the name "Test Bala 1" and group "TEST" → create the report code. Copy it (or send it to the computer by WhatsApp).

**B4. Results page.** On the computer open `results.html`. Find the practice section and paste the code. Check:
- The student appears with the right name and group.
- Minutes, days, skills mastered look reasonable.
- The homework section shows progress (for example "3/5" or "1/3") for your homework.
- The reward line "🎁 Ашқан сыйлықтары" shows the reward you unlocked.
- Open the student's detail view: weak skills, mistake notebook.
- Try the buttons for the weekly parent message and **"👪 Ата-ана беттері"**: open a parent link. Is the page clear for a parent? Print it (Ctrl+P): does it fit one page?

**B5. Class lists.** On the results page add a group list with 4 fake names. Import the report of "Test Bala 1" and also one more report from a second browser. Does "Есеп жібермегендер" (not sent) show the missing names correctly?

**B6. "Қазір көмек керек".** If this box appears, press one of its buttons (homework or worksheet). Does the next page open with the skills already chosen?

**B7. Worksheets.** Open `worksheet.html`. Choose skills and the number of questions, make a worksheet. Print or save as PDF. Check that the questions, the answer key page and the layout look right.

**B8. Online test and sheets.** Open `diag.html` and create a short test with 5 questions. Make the student link, open it on the phone, take the test, send the result code back and import it on the results page. Then, optional: open `scan.html` and try the answer-sheet scanner with a printed sheet (the instructions are on the page). Tell us how well it reads pencil marks, in good and in poor light.

**B9. Class challenge.** On the results page find the class challenge box. Create one, send the link to the phone, play it, and see whether the result code can be returned.

**B10. Backup.** On the results page save a backup file, then (optional) restore it in a private window. Is your data back?

**B11. Classroom games hub.** Open the teacher panel, then "🎮 Сынып ойындары" (`game-hub.html`). Check that every card opens a game page. Then play at least **six different games** with 3 teams and 8 questions, with someone watching the "projector" screen: a race (Бәйге), tug of war, football, Mystery boxes, Boss battle, Millionaire, Auction, Treasure hunt, Territory wars or Escape room. For each game note: is the rule understandable without explanation, is the screen readable from the back of a class, are the buttons easy to press during a lesson, any wrong score or stuck screen?

**B12. Game helpers.** In a game check: the Space key (reveal / next), the timer and the last-5-seconds ticks, the power-ups (⚡ ×2, 🔍 50/50, ⏳ +15 s, 🛡 shield), the 🔊/🔇 button, the winners screen with confetti, and the exit button. After the game read the teacher report: weak skills and hardest questions. Press "📚 Әлсіз дағдылардан үй тапсырмасы": the homework page must open with those skills ticked.

**B13. Teams.** Save a class list on the results page first (at least 4 names). Open `teams.html`, make 3 teams, reshuffle, check the team board, send the link and open it on the phone (A15).

**B14. Class quiz (Kahoot style) and team quiz show.** Make a class quiz link (`quiz.html`), open it on two devices, play with different speed, copy both result codes and paste them on the quiz page: podium and table should appear. Then open `board.html` (team quiz) and `jeopardy.html` (topic grid) and play a short game.

**B15. Class goal.** Open `class-goal.html`, choose the group, a goal and a reward. Does the thermometer show a sensible number from the uploaded reports? Send the link and check the phone card (A15).

**B16. Trophies and prizes.** In a game choose "Кубок үшін топ", finish with a clear winner and open `trophies.html`: a trophy should be on the shelf. Add one trophy by hand. At the end of a game copy a team's prize link and test it on the phone (A15).

**B17. Today box, auto homework, class report.** On the teacher panel read the "Today" box (is it useful?), try the one-click weekly homework, and open the printable class report (`class-report.html`) with the "hide names" switch.

---

## Part C: General quality
- **Speed:** which pages feel slow? How many seconds does the first load take on mobile data?
- **Language:** write down every Kazakh sentence that sounds unnatural, too strict, too childish or too hard. Give your better wording.
- **Mistakes the site may not catch:** double-click buttons quickly; press Back many times; refresh in the middle of a task; open the same page in two tabs.
- **Fun and motivation:** which part would your students like? Which part would they ignore? Is anything unfair or could be abused?
- **Time cost:** how many minutes would the weekly routine (collect reports → results → parent messages) take you for a real class? Is any step too long?

## What to send back
1. Your notes (a list of Problem / Confusing items with screenshots).
2. Your top 3 things you liked and top 3 things to fix first.
3. The answer to one question: *"Would I use this with my class next week? If not, what stops me?"*

Thank you. Anything you cannot find, just write "could not find X"; that is also useful information.
