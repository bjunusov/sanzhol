// Checks for practice/smart.js. Run: node practice/tools/test-smart.js
const S = require("../smart.js"); let n = 0; const ok = (c, m) => { n++; if (!c) { console.log("FAIL " + m); process.exitCode = 1; } };
const days = (d) => d, cnt = { h1: { a: 4 } }, count = (h, s) => (cnt[h] || {})[s] || 0, done = (h, s) => count(h.id, s) >= h.n;
const H = [{ id: "h2", d: 6, m: "n", n: 5, sk: ["c"] }, { id: "h1", d: 1, m: "n", n: 5, sk: ["a", "b"] }, { id: "old", d: -9, m: "n", n: 5, sk: ["z"] }, { id: "gone", d: 1, m: "n", n: 5, sk: ["y"], x: 1 }];
const hw = S.homework(H, count, done, days);
ok(hw.map((x) => x.id).join() === "a,b,c,b,c", "nearest due first, each skill once, then again only where 2+ answers are missing: " + hw.map((x) => x.id));
ok(!hw.some((x) => ["z", "y"].includes(x.id)), "long overdue and archived homework is left out");
ok(S.homework([{ id: "q", d: 1, m: "n", n: 1, sk: ["a"] }], () => 1, () => true, days).length === 0, "finished homework gives nothing");
const kinds = (p) => p.reduce((o, x) => ((o[x.why] = (o[x.why] || 0) + 1), o), {}), twice = (p) => p.some((x, i) => i && p[i - 1].id === x.id);
const R = ["r1", "r2", "r3", "r4", "r5", "r6", "r7", "r8", "r9", "r10", "r11", "r12"], W = ["w1", "w2", "w3"];
let p = S.pick({ hw: hw.map((x) => ({ ...x, left: 5 })), rev: R, weak: W, fresh: ["f1", "f2"] });
ok(p.length === 10 && JSON.stringify(kinds(p)) === JSON.stringify({ rev: 3, hw: 3, weak: 2, new: 2 }), "full set is 3 review, 3 homework, 2 weak, 2 new: " + JSON.stringify(kinds(p)));
ok(p[0].why === "rev", "starts with something known"); ok(!twice(p), "no skill twice in a row");
p = S.pick({ hw, rev: R, weak: W, fresh: ["f1"] }); ok(kinds(p).hw === 5 && p.length === 10, "homework due tomorrow takes 5 places: " + JSON.stringify(kinds(p)));
p = S.pick({ rev: R }); ok(p.length === 10 && new Set(p.map((x) => x.id)).size === 10, "only reviews: 10 different skills");
p = S.pick({ hw: [{ id: "a", hw: "h", left: 3 }], rev: ["a", "b"], weak: ["b", "a"], fresh: ["a", "f"] }); ok(p.filter((x) => x.id === "a").length === 1 && p.filter((x) => x.id === "b").length === 1, "a skill is used by one kind only");
ok(p.find((x) => x.id === "a").hw === "h", "homework keeps its own id so the right homework is credited");
p = S.pick({ weak: ["w"], base: ["e"], cont: ["c"], fresh: ["f", "g"] }); ok(p.find((x) => x.id === "e").why === "base" && p.findIndex((x) => x.id === "e") < p.findIndex((x) => x.id === "w"), "the easier skill comes before the hard one"); ok(kinds(p).cont === 2 && !twice(p), "continues a started skill first");
ok(S.pick({}).length === 0 && S.pick({ rev: ["x"] }).length === 1, "empty and tiny inputs");
let bad = 0; for (let t = 0; t < 3000; t++) { const r = (k) => Array.from({ length: Math.floor(Math.random() * 7) }, () => k + Math.floor(Math.random() * 9)), q = S.pick({ hw: r("s").map((id) => ({ id, hw: "h", left: Math.floor(Math.random() * 6) })), rev: r("s"), weak: r("s"), base: r("s").slice(0, 1), fresh: r("s"), cont: r("s") }); if (q.length > 10 || q.some((x) => !x || !x.id || !x.why)) bad++; }
ok(bad === 0, "3000 random students: never more than 10, never a broken item (" + bad + ")");
if (!process.exitCode) console.log("OK " + n + " checks");
