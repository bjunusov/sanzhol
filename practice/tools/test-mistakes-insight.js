// node practice/tools/test-mistakes-insight.js : checks the pure analysis in mistakes-insight.html
const fs = require("fs"), h = fs.readFileSync(__dirname + "/../mistakes-insight.html", "utf8");
const a0 = h.indexOf("pure begin"), a1 = h.indexOf("pure end"), body = h.slice(h.indexOf("\n", a0), a1);
const { analyse, latestPerStudent } = new Function(body.slice(0, body.lastIndexOf("//")) + "\nreturn {analyse,latestPerStudent};")();
let n = 0; const ok = (c, m) => { n++; if (!c) { console.log("FAIL", m); process.exitCode = 1; } };
const R = (id, d, mk) => ({ id, d, group: "9Т", p: { mk } });
const recs = [
  R("A", "2026-12-01", [["s1", 5, 2, [["қосты", 1]]]]),                                   // older report of A: must be ignored
  R("A", "2026-12-10", [["s1", 10, 4, [["қосты", 3]]], ["s2", 5, 1, []], ["s3", 10, 4, []]]),
  R("B", "2026-12-09", [["s1", 8, 5, [["қосты", 2], ["таңба", 1]]], ["s3", 10, 4, []]]),
  R("C", "2026-12-08", [["s1", 12, 3, []], ["s3", 10, 4, []]]),
  R("D", "2026-12-07", undefined)];
ok(latestPerStudent(recs).length === 4, "one latest report per student");
const A = analyse(recs), s1 = A.skills.find((s) => s.id === "s1"), s3 = A.skills.find((s) => s.id === "s3");
ok(A.students === 4 && A.withData === 3, "students 4, with data 3");
ok(s1.a === 30 && s1.w === 12 && s1.stu === 3 && s1.stuW === 3 && s1.rate === 40, "s1 totals use latest reports only: 30 answers, 12 wrong, 40%");
ok(s1.tags[0].t === "қосты" && s1.tags[0].n === 5 && s1.tags[1].n === 1 && s1.tagged === 6 && s1.unexplained === 50, "s1 tags 5+1, 50% unexplained");
ok(!A.top.some((s) => s.id === "s2"), "s2 (5 answers, 1 student) is too little data");
ok(A.top.length === 2 && A.top[0].id === "s1" && A.top[1].id === "s3", "ranking by wrong count: s1 (12) then s3 (12) keeps order, both above thresholds");
ok(A.patterns.length === 2 && A.patterns[0].n === 5 && A.patterns[0].share === 42 && A.patterns[1].share === 8, "pattern shares 5/12=42%, 1/12=8%");
ok(s3.unexplained === 100 && A.gaps.length === 1 && A.gaps[0].id === "s3", "s3 has no explained mistakes: content gap; s1 (50%) is not");
ok(A.answers === 65 && A.wrong === 25, "totals over latest reports: 10+5+10+8+10+12+10 answers, 4+1+4+5+4+3+4 wrong");
ok(analyse([]).students === 0 && analyse([R("X", "2026-12-01", [])]).withData === 0, "empty");
if (!process.exitCode) console.log("OK " + n + " checks");
