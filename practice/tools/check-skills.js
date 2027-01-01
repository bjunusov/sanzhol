// Usage: node practice/tools/check-skills.js            (all skills listed in content/index.json)
//        node practice/tools/check-skills.js file.json  (just the given skill file(s))
// Generates 500 questions per skill and checks them. Run after adding or editing any skill.
const fs = require("fs"), path = require("path");
const E = require("../engine.js");
const F = require("../figure.js");
const root = path.join(__dirname, "..", "content");
// SZ_SUBJECT=physics checks the skills listed in content/physics/index.json ("file" is always relative to content/).
const sub = process.env.SZ_SUBJECT && process.env.SZ_SUBJECT !== "math" ? process.env.SZ_SUBJECT : "";
const index = JSON.parse(fs.readFileSync(path.join(root, sub, "index.json"), "utf8"));
let bad = 0, total = 0;
const files = process.argv.slice(2).map((f) => path.resolve(f));
const targets = files.length ? files : index.grades.flatMap((g) => g.topics.flatMap((t) => t.skills.map((s) => path.join(root, s.file))));
for (const file of targets) {
  const skill = JSON.parse(fs.readFileSync(file, "utf8"));
  const seen = new Set(); const types = {};
  try {
    for (let i = 0; i < 500; i++) {
      const q = E.makeQuestion(skill);
      total++; seen.add(q.text + JSON.stringify(q.figure || "")); types[q.type] = (types[q.type] || 0) + 1;
      if (/[{}]|NaN|undefined|Infinity/.test(q.text + q.explain + (q.unit || "") + E.correctText(q))) throw new Error("bad text: " + q.text);
      const hints = [...(q.mistakes || []).map((m) => m.msg), ...Object.values(q.msgs || {})];
      const badHint = hints.find((h) => /[{}]|NaN|undefined|Infinity/.test(h || ""));
      const badOpt = [...(q.type === "text" ? q.options : []), ...(q.steps || []), ...(q.fields || []).flatMap((f) => [f.label, f.unit])].find((h) => /[{}]|NaN|undefined|Infinity/.test(h || ""));
      if (badOpt) throw new Error("bad answer option or label: " + badOpt);
      if (badHint) throw new Error("bad hint: " + badHint);
      // makeQuestion already rejects a wrong description; this also checks the stored form (test links) can be drawn
      if (q.figure && !F.svg(JSON.parse(JSON.stringify(q.figure))).includes("<svg")) throw new Error("picture cannot be drawn: " + q.text);
      if (q.type === "choice") {
        if (new Set(q.options).size !== 4 || !q.options.includes(q.answer)) throw new Error("bad options: " + q.text);
        if (!E.check(q, q.answer)) throw new Error("choice answer rejected");
      }
      if (q.type === "text") {
        if (new Set(q.options).size !== q.options.length || !q.options.includes(q.answer) || !E.check(q, q.answer) || E.check(q, "~nope~")) throw new Error("bad text options: " + q.text);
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
