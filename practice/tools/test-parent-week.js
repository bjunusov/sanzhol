// Checks for practice/parent-week.js. Run: node practice/tools/test-parent-week.js
const P = require("../parent-week.js"); let n = 0; const ok = (c, m) => { n++; if (!c) { console.log("FAIL " + m); process.exitCode = 1; } };
const today = "2026-12-31", T = (id) => ({ a: "Бөлшек", b: "x^2 теңдеу", c: "Пайыз", d: "Қатынас" }[id] || ""), O = { today, title: T };
const R = (date, r, s, x = {}) => ({ date, r, mn: 40, s, hw: {}, ...x });
const A = [R("2026-12-22", 50, [["a", 50, 0, "2026-12-22", 0, 8, 2], ["d", 100, 1, "2026-12-20", 1, 10, 0]]), R("2026-12-27", 70, [["a", 80, 0, "2026-12-27", 0, 12, 2], ["d", 100, 1, "2026-12-20", 1, 10, 0]]),
  R("2026-12-28", 80, [["a", 100, 1, "2026-12-28", 1, 14, 2], ["b", 20, 0, "2026-12-28", 0, 8, 5]]), R("2026-12-30", 96, [["a", 100, 1, "2026-12-28", 1, 14, 2], ["b", 30, 0, "2026-12-30", 0, 12, 7], ["c", 10, 0, "2026-12-30", 0, 1, 0], ["d", 100, 1, "2026-12-29", 2, 12, 0]], { mn: 55, hw: { h1: { a: [5, 1], b: [2, 0] }, h2: { a: [5, 1] } } })];
const f = P.facts([...A].reverse(), { ...O, hw: [{ id: "h1", t: "Үй 1", d: "2027-01-02", sk: ["a", "b"] }, { id: "h2", t: "Үй 2", d: "2026-12-29", sk: ["a"] }, { id: "h3", t: "Ескі", d: "2026-12-01", sk: ["a"] }] });
ok(f.st === "ok" && f.days === 4, "days of practice are counted from the skills, not from the reports: " + f.days); ok(f.mins === 55 && f.right === 46, "minutes and right answers of the week " + f.right);
ok(f.fresh.join() === "Бөлшек", "only the skill mastered this week is new (d was mastered before): " + f.fresh); ok(f.hard.join() === "x² теңдеу", "hard = weak rule; 'just started' is not called hard: " + f.hard);
ok(f.hw.map((h) => h.t + h.done + "/" + h.n).join() === "Үй 11/2,Үй 21/1", "unfinished homework first, old one left out");
const t = P.text(f, "Айша", { today, note: " Жиналыс 11:00 ", link: "https://x/#t=1" });
ok(/25\.12–31\.12/.test(t) && /4 күн/.test(t) && /55 минут/.test(t) && /2 дағдының 1 дайын/.test(t) && /орындалды/.test(t) && /📌 Жиналыс 11:00\n/.test(t) && t.endsWith("https://x/#t=1"), "text has it all:\n" + t);
ok(!/undefined|null|NaN|\^/.test(t) && t.length < 900, "clean and short");
const one = P.facts([A[3]], { ...O, daily: false }); ok(one.st === "ok" && one.days === null && one.right === null && !one.fresh.length && /Осы аптада жаттықты/.test(P.text(one, "", { today })) && /^Сәлеметсіз бе! Балаңыз/.test(P.text(one, "", { today })), "one pasted code: no day count, no growth, no name");
const first = P.facts([A[2]], O); ok(first.fresh.join() === "Бөлшек" && first.right === null, "first week with a card"); ok(P.facts([{ ...A[2], date: "2026-12-26", s: [["a", 50, 0, "2026-12-26", 0, 5, 1]] }], O).mins === null, "minutes of an older report are not shown");
const idle = P.facts(A.slice(0, 1), O), ti = P.text(idle, "Айша", { today }); ok(idle.st === "none" && idle.idle === 9 && /мәлімет түскен жоқ/.test(ti) && /1 дағды игерген/.test(ti) && !/қиындау/.test(ti), "no practice this week: careful words");
ok(P.facts([], { ...O, silent: true }).st === "never" && P.facts([], { ...O, silent: true, claimed: false }).st === "nologin" && /карточка/.test(P.text({ st: "nologin", hw: [], hard: [] }, "А", { today })), "never practised / never signed in");
ok(P.facts([R("2026-12-31", 0, [])], O).st === "none", "an empty report is not practice"); ok(P.facts([R("2026-12-31", 1, [["zz", 100, 1, today, 0, 5, 0]])], O).fresh.length === 0, "unknown skill has no empty quotes");
ok(P.wasSent("2026-12-28", today) && !P.wasSent("2026-12-24", today) && !P.wasSent(undefined, today), "sent mark lasts for this week only");
console.log("OK " + n + " checks");
