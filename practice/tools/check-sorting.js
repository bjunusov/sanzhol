// Usage: node practice/tools/check-sorting.js <sorting.json>
// Checks a sorting file (see content/SORTING-FORMAT.md) before it goes on the Sorting Board.
const fs = require("fs");
const file = process.argv[2];
if (!file) { console.log("Usage: node practice/tools/check-sorting.js <sorting.json>"); process.exit(2); }
const errors = [], warns = [];
let d;
try { d = JSON.parse(fs.readFileSync(file, "utf8")); } catch (e) { console.log("FAIL not valid JSON: " + e.message); process.exit(1); }
if (!d.topic) errors.push("missing topic");
if (!Array.isArray(d.skills) || !d.skills.length) errors.push("no skills");
if (!Array.isArray(d.questions) || !d.questions.length) errors.push("no questions");
const codes = new Set();
(d.skills || []).forEach((s) => {
  if (!/^[A-Za-z]+\d+(\.\d+)?$/.test(s.code || "")) errors.push("bad skill code: " + s.code);
  if (codes.has(s.code)) errors.push("duplicate skill code " + s.code);
  codes.add(s.code);
  if (!s.title) errors.push("skill " + s.code + " has no title");
  if (!s.summary) warns.push("skill " + s.code + " has no summary");
  (s.prereq || []).forEach((p) => { if (!(d.skills || []).some((x) => x.code === p)) errors.push("skill " + s.code + " prereq " + p + " does not exist"); });
});
const ids = new Set(), per = {}, flags = {};
(d.questions || []).forEach((q) => {
  if (!q.id) errors.push("a question has no id");
  if (ids.has(q.id)) errors.push("duplicate question id " + q.id);
  ids.add(q.id);
  if (!q.text || !String(q.text).trim()) errors.push("question " + q.id + " has no text");
  if (q.skill != null && !codes.has(q.skill)) errors.push("question " + q.id + " uses unknown skill " + q.skill);
  if (q.skill == null && !(q.flags || []).length) errors.push("question " + q.id + " is unassigned but has no flag explaining why");
  if (q.skill != null) per[q.skill] = (per[q.skill] || 0) + 1;
  (q.flags || []).forEach((f) => { flags[f] = (flags[f] || 0) + 1; });
});
codes.forEach((c) => { if (!per[c]) errors.push("skill " + c + " has no questions"); else if (per[c] < 3) warns.push("skill " + c + " has only " + per[c] + " question(s): merge or justify"); });
console.log(`${(d.skills || []).length} skills, ${(d.questions || []).length} questions, ${(d.questions || []).filter((q) => q.skill == null).length} unassigned, flags ${JSON.stringify(flags)}`);
warns.forEach((w) => console.log("warn  " + w));
errors.forEach((e) => console.log("ERROR " + e));
console.log(errors.length ? `\n${errors.length} problem(s)` : "\nSorting OK");
process.exit(errors.length ? 1 : 0);
