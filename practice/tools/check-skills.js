// Usage: node practice/tools/check-skills.js
// Generates 500 questions per skill and checks them. Run after adding or editing any skill.
const fs = require("fs"), path = require("path");
const E = require("../engine.js");
const root = path.join(__dirname, "..", "content");
const index = JSON.parse(fs.readFileSync(path.join(root, "index.json"), "utf8"));
let bad = 0, total = 0;
for (const g of index.grades) for (const t of g.topics) for (const s of t.skills) {
  const skill = JSON.parse(fs.readFileSync(path.join(root, s.file), "utf8"));
  const seen = new Set(); const types = {};
  try {
    for (let i = 0; i < 500; i++) {
      const q = E.makeQuestion(skill);
      total++; seen.add(q.text); types[q.type] = (types[q.type] || 0) + 1;
      if (/[{}]|NaN|undefined|Infinity/.test(q.text + q.explain)) throw new Error("bad text: " + q.text);
      if (q.type === "choice") {
        if (new Set(q.options).size !== 4 || !q.options.includes(q.answer)) throw new Error("bad options: " + q.text);
        if (!E.check(q, q.answer)) throw new Error("choice answer rejected");
      }
      if (q.type === "number") {
        q.fields.forEach((f) => { if (!Number.isFinite(f.answer) || f.answer <= 0) throw new Error("bad answer: " + q.text); });
        if (!E.check(q, q.fields.map((f) => E.fmt(f.answer)))) throw new Error("number answer rejected: " + q.text);
      }
      if (q.type === "order" && (!E.check(q, q.steps) || q.steps.some((x) => /[{}]/.test(x)))) throw new Error("bad steps");
    }
    console.log(`OK   ${skill.id}  ${seen.size} different questions of 500  ${JSON.stringify(types)}`);
  } catch (e) { bad++; console.log(`FAIL ${skill.id}: ${e.message}`); }
}
console.log(bad ? `\n${bad} skill(s) FAILED` : `\nAll skills OK (${total} questions checked)`);
process.exit(bad ? 1 : 0);
