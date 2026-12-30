// Checks for practice/hw-status.js. Run: node practice/tools/test-hw-status.js
const H = require("../hw-status.js"); let n = 0; const ok = (c, m) => { n++; if (!c) { console.log("FAIL " + m); process.exitCode = 1; } };
const a = { id: "h", group_id: "g", group: "9Т", title: "Бөлшек", skills: ["a", "b"], due: "2026-12-31", created: "2026-12-28T10:00:00Z" }, S = ["s1", "s2", "s3", "s4", "s5", "s6"].map((id, i) => ({ id, num: i + 1, claimed: id !== "s5" }));
const R = [{ id: "s1", d: "2026-12-29", p: { hw: { h: { a: [5, 1], b: [5, 1] } } } }, { id: "s2", d: "2026-12-27", p: {} }, { id: "s2", d: "2026-12-29", p: { hw: { h: { a: [5, 1], b: [2, 0] } } } }, { id: "s3", d: "2026-12-28", p: { hw: { other: { a: [5, 1] } } } }, { id: "s4", d: "2026-12-20", p: {} }, { id: "s6", d: "2026-12-29", p: { hw: { h: { a: [1, 0] } } } }];
const st = H.statuses(a, S, R), by = Object.fromEntries(st.map((x) => [x.id, x.st]));
ok(JSON.stringify(by) === JSON.stringify({ s1: "done", s2: "part", s3: "none", s4: "unknown", s5: "nologin", s6: "part" }), "each student gets the right status: " + JSON.stringify(by));
ok(H.unfinished(st).map((x) => x.id).join() === "s3,s6,s2,s4,s5", "not started first, no login last: " + H.unfinished(st).map((x) => x.id));
ok(/бүгін/.test(H.when("2026-12-31", "2026-12-31")) && /ертең/.test(H.when("2026-12-31", "2026-12-30")) && /31\.12, 3 күн/.test(H.when("2026-12-31", "2026-12-28")) && /өтіп кетті/.test(H.when("2026-12-31", "2027-01-02")), "due wording: today, tomorrow, in 3 days, over the new year");
const url = "https://x/", names = ["Айша", "Нұрлан"];
ok(!names.some((x) => H.msgGroup(a, "2026-12-30", url).includes(x)) && H.msgGroup(a, "2026-12-30", url).includes(url), "class message has the link and no names");
ok(H.msgStudent(a, st[1], "Айша", "2026-12-30", url).includes("1 / 2") && /^Сәлем!/.test(H.msgStudent(a, st[2], "", "2026-12-30", url)), "student message: progress; works without a name");
ok(/мәлімет әлі түскен жоқ/.test(H.msgParent(a, st[3], "Айша", "2026-12-30")) && !/бастаған жоқ/.test(H.msgParent(a, st[3], "Айша", "2026-12-30")), "no report: the parent is not told the child did nothing"); ok(/^.*Балаңыз/.test(H.msgParent(a, st[2], "", "2026-12-30")), "parent message without a name");
const G = [{ id: "g", students: S }]; ok(H.urgent([a, { ...a, id: "z", due: "2027-01-20" }, { ...a, id: "y", archived: true }, { ...a, id: "w", due: "2026-12-20" }], G, R, "2026-12-30").map((x) => x.id + x.open).join() === "h5", "urgent: only due soon or just late, with 5 unfinished");
ok(H.urgent([a], G, S.map((s) => ({ id: s.id, d: "2026-12-30", p: { hw: { h: { a: [5, 1], b: [5, 1] } } } })), "2026-12-30").length === 0, "everybody done: nothing urgent"); ok(H.statuses(a, undefined, R).length === 0, "missing group is safe");
if (!process.exitCode) console.log("OK " + n + " checks");
