// node practice/tools/test-today.js : unit tests of the pure block in today.html
const fs = require("fs"), path = require("path"), assert = require("assert");
const html = fs.readFileSync(path.join(__dirname, "../today.html"), "utf8");
const pure = html.match(/\/\/ ==PURE-START==([\s\S]*?)\/\/ ==PURE-END==/)[1];
const intv = html.match(/(const latest = [\s\S]*?)\/\/ ---- page/)[1];
const M = new Function(pure + intv + "; return {findIdle,findDrops,findPlans,findIdleGroups,findPraise,buildCards,setTick,tickedFor,snapshot,measure,idleDays,avgOf};")();
let n = 0; const ck = (a, b, m) => { assert.deepStrictEqual(a, b, m); n++; };
const T = "2026-12-30", R = (id, group, d, s) => ({ id, name: id, group, d, p: { s } });
// idle: A last 2026-12-20 -> 10 days; B 12-23 -> 7 (idle); C 12-24 -> 6 (not); D never
const recs = [R("A", "g1", "2026-12-25", [["s1", 50, false, "2026-12-20"]]), R("B", "g1", "2026-12-25", [["s1", 90, false, "2026-12-23"]]), R("C", "g1", "2026-12-25", [["s1", 90, false, "2026-12-24"]]), R("D", "g2", "2026-12-25", [])];
ck(M.idleDays(recs[0], T), 10, "idle A"); ck(M.idleDays(recs[1], T), 7); ck(M.idleDays(recs[2], T), 6); ck(M.idleDays(recs[3], T), null);
ck(M.findIdle(recs, T).map((x) => x.id), ["A", "B", "D"], "idle list");
// latest record wins for idle: newer report for A with practice yesterday
const recs2 = recs.concat([R("A", "g1", "2026-12-29", [["s1", 50, false, "2026-12-29"]])]);
ck(M.findIdle(recs2, T).map((x) => x.id), ["B", "D"], "latest wins");
// drops: E 80,60 -> avg 70 ; later avg 59 => -11 flagged; F 70 -> 61 = -9 not
const dr = [R("E", "g1", "2026-12-01", [["a", 80, 0, "x"], ["b", 60, 0, "x"]]), R("E", "g1", "2026-12-10", [["a", 60, 0, "x"], ["b", 58, 0, "x"]]), R("F", "g1", "2026-12-01", [["a", 70, 0, "x"]]), R("F", "g1", "2026-12-10", [["a", 61, 0, "x"]]), R("G", "g1", "2026-12-10", [["a", 10, 0, "x"]])];
ck(M.avgOf(dr[1]), 59, "avg"); ck(M.findDrops(dr, T).map((x) => [x.id, x.from, x.to]), [["E", 70, 59]], "drops");
ck(M.findDrops([R("H", "g", "2026-12-01", [["a", 70, 0, "x"]]), R("H", "g", "2026-12-10", [["a", 60, 0, "x"]])], T).length, 1, "exactly 10 flagged");
// idle groups: g1 3 students 1 idle = 33% no; 5 students 2 idle =40% yes; 2 students 2 idle too small
const mk = (g, id, last) => R(id, g, "2026-12-25", [["s", 50, false, last]]);
const gr = [mk("x", "1", "2026-12-29"), mk("x", "2", "2026-12-29"), mk("x", "3", "2026-12-01"), mk("y", "4", "2026-12-29"), mk("y", "5", "2026-12-29"), mk("y", "6", "2026-12-29"), mk("y", "7", "2026-12-01"), mk("y", "8", "2026-12-01"), mk("z", "9", "2026-12-01"), mk("z", "10", "2026-12-01")];
ck(M.findIdleGroups(gr, T), [{ group: "y", n: 5, idle: 2 }], "groups");
// praise: 3 skills 80-99 non-mastered; 100/mastered/79 don't count
ck(M.findPraise([R("P", "g", "2026-12-25", [["a", 80, 0], ["b", 99, 0], ["c", 85, 0], ["d", 100, 1], ["e", 79, 0]]), R("Q", "g", "2026-12-25", [["a", 80, 0], ["b", 90, 0], ["c", 90, 1]])]).map((x) => [x.id, x.k]), [["P", 3]], "praise");
// plans: base 3 students avg 20, now 40 => delta 20 => ok. skill t1.
const base = M.snapshot([R("a", "g", "d", [["t1", 20, 0]]), R("b", "g", "d", [["t1", 20, 0]]), R("c", "g", "d", [["t1", 20, 0]])], "g", ["t1"]);
const now = [R("a", "g", "d", [["t1", 40, 0]]), R("b", "g", "d", [["t1", 40, 0]]), R("c", "g", "d", [["t1", 40, 0]])];
const P = (id, end) => ({ id, group: "g", chapter: "ch", targets: ["t1"], start: "2026-11-01", end, goal: 70, base });
const fp = M.findPlans([P(1, "2026-12-30"), P(2, "2027-01-06"), P(3, "2027-01-07"), P(4, "2026-12-16"), P(5, "2026-12-15")], now, T, M.snapshot, M.measure);
ck(fp.map((p) => p.id), [4, 1, 2], "plan ids"); // ended 14 days ago kept (4), today(1), +7(2); +8 and -15 dropped
ck(fp.map((p) => p.left), [-14, 0, 7], "plan left"); ck(fp[1].verdict, "ok", "verdict ok"); ck(fp[0].ended && fp[1].ended && !fp[2].ended, true, "ended flags");
// cards: priority order and calm
const cards = M.buildCards(recs.concat(dr), [P(1, "2026-12-29")], T, M.snapshot, M.measure);
ck(cards.map((c) => c.id), ["plans", "groups", "idle", "drops"].filter((x) => cards.some((c) => c.id === x)), "order by prio");
ck(cards[0].id, "plans", "ended plan first"); ck(cards[0].prio, 95);
ck(cards.every((c, i) => i === 0 || cards[i - 1].prio >= c.prio), true, "sorted");
ck(M.buildCards([], [], T, M.snapshot, M.measure), [], "calm = no cards");
// max 3 names + "+N"
const many = ["a", "b", "c", "d", "e"].map((i) => R(i, "g", "2026-12-01", [["s", 1, 0, "2026-12-01"]]));
const ic = M.buildCards(many, [], T, M.snapshot, M.measure).find((c) => c.id === "idle");
ck(ic.count, 5); ck(ic.items, ["a", "b", "c", "+2"], "3 names + N");
// ticks: only today's date kept
let s = M.setTick({ "2026-12-29": { idle: true } }, T, "idle", true); ck(s, { [T]: { idle: true } }, "old date dropped");
ck(M.tickedFor(s, "2026-12-31"), {}, "other date empty"); ck(M.setTick(s, T, "idle", false), { [T]: {} }, "untick");
console.log("OK", n, "checks");
