// Checks for practice/weak.js. Run: node practice/tools/test-weak.js
const W = require("../weak.js"); let n = 0; const ok = (c, m) => { n++; if (!c) { console.log("FAIL " + m); process.exitCode = 1; } };
const y = (sc, a, w, m = 0) => ["x", sc, m, "2026-01-01", 0, a, w];
ok(!W.is(y(30, 3, 0)) && W.early(y(30, 3, 0)), "3 of 3 right: just started"); ok(!W.is(y(0, 1, 1)), "one wrong answer proves nothing"); ok(W.is(y(0, 2, 2)), "2 of 2 wrong: weak"); ok(W.is(y(0, 3, 2)), "2 of 3 wrong: weak"); ok(W.is(y(45, 10, 3)), "3 of 10 wrong and under 60: weak");
ok(!W.is(y(50, 8, 2)), "2 of 8 wrong: not weak"); ok(!W.is(y(65, 20, 10)) && !W.early(y(65, 20, 10)), "over 60 points: on the way"); ok(!W.is(y(0, 9, 9, 1)) && !W.early(y(0, 9, 9, 1)), "mastered is never weak"); ok(W.is(["x", 40, 0, "2026-01-01"]) && !W.is(["x", 60, 0]) && W.is(["x", 40, 0, "", 1, null, null]), "old rows: points alone");
if (!process.exitCode) console.log("OK " + n + " checks");
