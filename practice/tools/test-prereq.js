// node practice/tools/test-prereq.js : checks the step-back and graph helpers
const P = require("../prereq.js"); let n = 0; const ok = (c, m) => { n++; if (!c) { console.log("FAIL", m); process.exitCode = 1; } };
// --- title similarity (Kazakh endings ignored, filler words ignored)
ok(P.similar("Бөлшектерді қосу", "Бөлшекті қосу") > 0.9, "same words with different endings are similar");
ok(P.similar("Пайызды табу", "Бөлшектерді қосу") === 0, "different topics share nothing (and filler 'табу' is ignored)");
ok(P.similar("", "Бөлшек") === 0, "empty title");
// --- links: cycles
const L = require("../content/prereq-links.json").links;
ok(P.cycles(L).length === 0, "the real chapter graph (grades 1-11) has no loops");
ok(Object.keys(L).length >= 180, "links now cover all grades: " + Object.keys(L).length);
const cur = require("../content/curriculum.json"), ids = new Set(cur.grades.flatMap((g) => g.chapters.map((c) => c.id)));
ok(Object.entries(L).every(([c, ps]) => ids.has(c) && ps.every((p) => ids.has(p))), "every linked chapter id exists in curriculum.json");
ok(P.before(L, "g8-3", 3).includes("g7-5") && P.before(L, "g11-9", 6).includes("g10-1"), "chains cross grades: g8-3 needs g7-5; g11-9 reaches g10-1");
// --- stepBack on a small made-up curriculum
const sk = (id, title, difficulty) => ({ id, title, difficulty });
const A = [sk("a1", "Бөлшектерді салыстыру", 1), sk("a2", "Бөлшектерді қосу", 2), sk("a3", "Бөлшектерді азайту", 3)];
const B = [sk("b1", "Пайызды табу", 1), sk("b2", "Аралас бөлшектерді қысқарту", 1), sk("b3", "Сан түзуі", 1)];
const C = [sk("c1", "Аралас бөлшектерді қосу", 4), sk("c2", "Аралас бөлшектерді азайту", 4), sk("c3", "Теңдеу", 2)];
const PP = [{ grade: 5, chap: { id: "p", title: "p" }, secs: [{ skills: A }], skills: A }, { grade: 5, chap: { id: "q", title: "q" }, secs: [{ skills: B }], skills: B },
  { grade: 6, chap: { id: "r", title: "r" }, secs: [{ skills: C.slice(0, 2) }, { skills: [C[2]] }], skills: C }];
const links = { r: ["q", "p"], q: ["p"] };
const done = new Set();
let s = P.stepBack(PP, links, "c1", (i) => done.has(i), 2);
ok(s.length === 2 && !s.some((x) => x.id === "c2"), "c2 has the same difficulty, so it is not offered as easier");
ok(s[0].why === "related" && s[0].id === "a2", "related skill 'Бөлшектерді қосу' comes first (shares the words), got " + JSON.stringify(s));
ok(s.some((x) => x.id === "b2") && !s.some((x) => x.id === "b1"), "related skill is preferred over the unrelated 'Пайызды табу'");
done.add("a2"); s = P.stepBack(PP, links, "c1", (i) => done.has(i), 2);
ok(!s.some((x) => x.id === "a2"), "mastered skills are not offered");
const skip = new Set(["c1>b2"]); s = P.stepBack(PP, links, "c1", (i) => done.has(i), 3, skip);
ok(!s.some((x) => x.id === "b2"), "a pair the teacher excluded is never offered");
// unrelated titles fall back to the old rule: easiest basic skills of prerequisite chapters
const X = [sk("x1", "Теңдеуді шешу", 3)], Y = [sk("y1", "Сан түзуі", 1), sk("y2", "Сандарды салыстыру", 2)];
const P2 = [{ grade: 5, chap: { id: "y" }, secs: [{ skills: Y }], skills: Y }, { grade: 6, chap: { id: "x" }, secs: [{ skills: X }], skills: X }];
s = P.stepBack(P2, { x: ["y"] }, "x1", () => false, 2);
ok(s.length === 2 && s[0].id === "y1" && s[0].why === "chapter", "no title match: old rule (easiest basic skills of the prerequisite chapter)");
ok(P.stepBack(PP, links, "nope", () => false, 2).length === 0, "unknown skill");
// --- real data regression: suggestions for a combinatorics skill stay inside its own chapter or the chapters linked before it, and are not harder than it
{
  const map = require("../content/curriculum-map.json"), ix = require("../content/index.json"), mp = map.map || map, meta = {};
  for (const g of ix.grades) for (const t of g.topics) for (const k of t.skills) meta[k.id] = k;
  const by = {}; for (const id in mp) (by[mp[id][0]] ||= []).push(meta[id]); const RP = [];
  for (const g of cur.grades) for (const c of g.chapters) { const secs = c.sections.map(([sid, title, sids]) => ({ sid, title, skills: (sids ? sids.map((i) => meta[i]) : by[sid] || []).filter(Boolean).sort((a, b) => (a.difficulty || 0) - (b.difficulty || 0) || (a.id < b.id ? -1 : 1)) })).filter((x) => x.skills.length); if (secs.length) RP.push({ grade: g.grade, chap: c, secs, skills: secs.flatMap((x) => x.skills) }); }
  const home = RP.find((c) => c.skills.some((k) => k.id === "wcb03-1")), allowed = new Set([home.chap.id, ...P.before(L, home.chap.id, 2)]);
  const r = P.stepBack(RP, L, "wcb03-1", () => false, 4), where = (id) => RP.find((c) => c.skills.some((k) => k.id === id)).chap.id;
  ok(r.length >= 2, "the permutation skill gets suggestions: " + r.length);
  ok(r.every((x) => allowed.has(where(x.id)) || x.why === "section"), "suggestions come from its own chapter or the chapters linked before it");
  ok(r.every((x) => (x.difficulty || 3) <= Math.max(2, meta["wcb03-1"].difficulty)), "no suggestion is harder than the skill");
  ok(RP.filter((c) => c.skills.some((k) => k.id === "wcb03-1"))[0] === home && home.chap.id === "g10-5", "the skill's first chapter (not a later revision chapter) is its home: " + home.chap.id);
}
if (!process.exitCode) console.log("OK " + n + " checks");
