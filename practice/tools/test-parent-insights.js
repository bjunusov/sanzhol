// unit test of parent-insights.js: node practice/tools/test-parent-insights.js
const P = require("../parent-insights.js"), A = require("assert"); let n = 0; const eq = (a, b, m) => { A.deepStrictEqual(a, b, m); n++; };
const T = "2027-01-14" /* Thursday */, day = (k) => new Date(Date.parse(T) - k * 864e5).toISOString().slice(0, 10), rep = (k, p) => ({ d: day(k), p });
eq(P.weeks([], T), []);
{ const w = P.weeks([rep(10, { m: 2, sc: { [day(10)]: 600 }, dy: [day(10)] }), rep(1, { m: 5, sc: { [day(10)]: 600, [day(1)]: 61 }, dy: [day(10), day(1)] })], T);
  eq(w.map((x) => [x.from, x.min, x.days, x.got, x.now]), [["2027-01-04", 10, 1, 0, false], ["2027-01-11", 2, 1, 3, true]]); }
{ const H = Array.from({ length: 56 }, (_, i) => rep(55 - i, { m: i, sc: { [day(55 - i)]: i < 25 ? 120 : 600 } })), w = P.weeks(H, T); eq(w.length, 8); eq(P.trend(w), "up"); eq(w[3].got, 7); eq(w[7].days, 4); eq(w[3].days, 7);
  eq(P.trend(P.weeks(H.map((r, i) => rep(55 - i, { sc: { [day(55 - i)]: i < 25 ? 600 : 60 } })), T)), "down"); eq(P.trend(w.slice(-5)), null); }
{ const mw = (k, key, c, s = "op01-1") => [day(k), s, key, c];
  eq(P.mistakes([rep(1, { mw: [mw(1, "sign", 2), mw(3, "sign", 1), mw(2, "~x", 9), mw(2, "?", 9), mw(2, "op", 2), mw(29, "units", 9)] }), rep(0, { mw: [mw(1, "sign", 2)] })], T), [{ kind: "sign", n: 3, less: false }]);
  const old = rep(20, { mw: [mw(20, "sign", 6)], sc: { [day(20)]: 600 } });
  eq(P.mistakes([old, rep(1, { mw: [mw(1, "sign", 1)], sc: { [day(1)]: 600 } })], T)[0].less, true); eq(P.mistakes([old], T)[0].less, false, "no practice is no progress"); }
eq(P.level([], 5), "none"); eq(P.level([["a", 100, 1], ["b", 90, 0, "", 0, 10, 1], ["c", 80, 0, "", 0, 9, 1]], 6), "good"); eq(P.level([["a", 100, 1]], 6), "mid", "one skill of six is not enough");
eq(P.level([["a", 20, 0, "", 0, 9, 6]], 3), "weak"); eq(P.level([["a", 10, 0, "", 0, 1, 0]], 3), "mid", "just started is not weak");
{ const r = P.ready(["x", "y", "z", "q"], { x: ["a", "b"], y: ["c"], z: ["d", "e"] }, [["a", 20, 0, "", 0, 9, 6], ["d", 100, 1], ["e", 100, 1]]); eq(r.rows, [["x", "weak"], ["y", "none"], ["z", "good"]]); eq(r.todo, ["a", "c"]); }
{ const s = P.sections(require("../content/curriculum.json"), require("../content/curriculum-map.json").map); eq(Object.values(s.SK).flat().length > 2000, true); eq(Object.keys(s.SK).every((k) => s.T[k]), true); }
{ const cur = { grades: [{ grade: 5, chapters: [{ title: "A", sections: [["x", "X"], ["y", "Y"]] }] }, { grade: 7, chapters: [{ title: "B", sections: [["z", "Z"], ["e", "E"]] }, { title: "C", sections: [["e2", "E"]] }] }] }, SK = { x: ["a"], y: ["b"], z: ["c"] };
  const g = (t, s) => P.gradeOf(t, cur, SK, s); eq(["7А", "5 «Білім және тәрбие» тобы", "7-сынып", "7 A", "Математика 7Б"].map((t) => g(t, [])), ["7", "5", "7", "7", "7"]); eq(["2-топ", "17Б", "9А", "Кешкі топ", "7 оқушы", ""].map((t) => g(t, [])), [null, null, null, null, null, null]); eq(g("2-топ", [["c", 50, 0]]), "7");
  eq(P.year(7, cur, SK, [["c", 100, 1]]), { good: 1, mid: 0, none: 0, all: 1, chapters: [{ title: "B", good: 1, mid: 0, none: 0, all: 1 }] }); eq(P.year("5", cur, SK, [["a", 20, 0, "", 0, 9, 6]]).mid, 1); eq(P.year(12, cur, SK, []).all, 0); }
{ const H = (l) => [rep(0, { sc: Object.fromEntries(l.map(([k, m]) => [day(k), m * 60])) })], m = P.month(H([[0, 10], [3, 12]]), T); eq([m.days.length, m.days[0].d, m.days[34].d, m.n, m.habit], [35, "2026-12-14", "2027-01-17", 2, "rare"]); eq(m.days.filter((x) => x.future).length, 3); eq(P.month(H([[2, 60], [9, 5]]), T).habit, "rush"); eq(P.month(H(Array.from({ length: 12 }, (_, i) => [2 * i, 15])), T).habit, "good"); eq(P.month(H([]), T).habit, null); }
{ const a = [rep(5, { m: 3, r: 40, sc: { [day(5)]: 600 } })], b = [...a, rep(1, { m: 5, r: 60, sc: { [day(5)]: 900, [day(1)]: 300 } })]; let v = P.visit(null, P.snap(a, day(5))); eq(v.prev, undefined); eq(P.since(v.prev, a, day(5)), null);
  v = P.visit(v, P.snap(b, T)); eq(P.since(v.prev, b, T), { d: day(5), min: 10, got: 2, right: 20, less: [] }); const w = P.visit(v, P.snap(b, T)); eq(w.prev, v.prev, "a second visit the same day keeps the comparison"); }
console.log("OK " + n + " checks");
