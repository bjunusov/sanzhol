// Usage: node practice/tools/review-skill.js <skill-id|file.json> [more ...] [--n 20]   (SZ_SUBJECT=physics for other subjects)
// Quality report for question generators: draws 300 questions per skill and prints numbers a reviewer needs
// (variety, answer position, weak distractors, answer size, explanation coverage) plus 6 readable samples.
// It judges nothing by itself: the question-reviewer agent reads this and decides. Does not change any file.
const fs = require("fs"), path = require("path");
const E = require("../engine.js");
const root = path.join(__dirname, "..", "content");
const sub = process.env.SZ_SUBJECT && process.env.SZ_SUBJECT !== "math" ? process.env.SZ_SUBJECT : "";
let args = process.argv.slice(2), NS = 6; const ni = args.indexOf("--n"); if (ni >= 0) { NS = Math.max(1, +args[ni + 1] || 6); args.splice(ni, 2); }
const diffOf = {}; for (const d of ["", "physics"]) { try { const idx = JSON.parse(fs.readFileSync(path.join(root, d, "index.json"), "utf8")); for (const g of idx.grades) for (const t of g.topics) for (const s of t.skills) diffOf[s.id] = s.difficulty; } catch (e) {} }
if (!args.length) { console.log("Usage: node practice/tools/review-skill.js <skill-id|file.json> ..."); process.exit(1); }
const num = (s) => { const v = parseFloat(String(s).replace(",", ".").replace(/[^\d.\-]/g, "")); return Number.isFinite(v) ? v : null; };
for (const a of args) {
  const file = a.endsWith(".json") ? path.resolve(a) : path.join(root, /^ph\d/.test(a) ? "physics" : sub, "skills", a + ".json");
  if (!fs.existsSync(file)) { console.log(`MISSING ${a}`); continue; }
  const skill = JSON.parse(fs.readFileSync(file, "utf8")), N = 300, texts = new Set(), types = {}, pos = [0, 0, 0, 0], samples = [];
  let dotOpt = 0, big = 0, small = 0, ch = 0, weak = 0, close = 0, dist = 0, noExpl = 0, len = 0, maxLen = 0, ints = 0, nn = 0, amin = Infinity, amax = -Infinity, hint = 0;
  const perVariant = {};
  for (let i = 0; i < N; i++) {
    let q; try { q = E.makeQuestion(skill); } catch (e) { console.log(`ERROR ${skill.id}: ${e.message}`); break; }
    texts.add(q.text); types[q.type] = (types[q.type] || 0) + 1; len += q.text.length; maxLen = Math.max(maxLen, q.text.length);
    if (!q.explain || q.explain.length < 8) noExpl++; if (q.hint) hint++;
    if (samples.length < NS && i % Math.max(1, Math.floor(N / NS)) === 0) samples.push(q);
    if ((q.options || []).some((o) => typeof o === "string" && /\d\.\d/.test(o))) dotOpt++;
    if (q.type === "choice") {
      ch++; pos[q.options.indexOf(q.answer)]++;
      const v = q.options.map(num), ans = num(q.answer);
      if (ans !== null && v.every((x) => x !== null)) {
        if (ans === Math.max(...v)) big++; if (ans === Math.min(...v)) small++;
        for (const x of v) { if (x === ans) continue; dist++; const r = Math.abs(x) / (Math.abs(ans) || 1); if (r > 10 || r < 0.1) weak++; if (Math.abs(x - ans) / (Math.abs(ans) || 1) < 0.02) close++; }
      }
    } else if (q.type === "number") q.fields.forEach((f) => { nn++; if (Number.isInteger(f.answer)) ints++; amin = Math.min(amin, f.answer); amax = Math.max(amax, f.answer); });
  }
  const pc = (x, n) => (n ? Math.round((100 * x) / n) + "%" : "-");
  console.log(`\n=== ${skill.id}  ${skill.title || ""}`);
  console.log(`difficulty in index: ${diffOf[skill.id] ?? "not registered"}   types: ${JSON.stringify(types)}   variants in file: ${(skill.variants || []).length}`);
  console.log(`variety: ${texts.size} different texts of ${N}   avg length ${Math.round(len / N)} chars (max ${maxLen})   explanation missing/short: ${pc(noExpl, N)}   hint present: ${pc(hint, N)}`);
  if (ch) console.log(`choice: answer position A/B/C/D = ${pos.map((x) => pc(x, ch)).join(" / ")}   answer is the biggest option: ${pc(big, ch)}, the smallest: ${pc(small, ch)}   weak distractors (>10x or <0.1x of answer): ${pc(weak, dist)}   near-duplicate distractors (<2%): ${pc(close, dist)}`);
  if (dotOpt) console.log(`WARNING: ${pc(dotOpt, N)} of questions show a decimal POINT in options (the site writes a comma)`);
  if (nn) console.log(`number: answers from ${amin} to ${amax}   whole numbers: ${pc(ints, nn)}`);
  console.log("samples:");
  for (const q of samples) {
    const opts = q.type === "choice" || q.type === "text" ? "  options: " + q.options.join(" | ") + "  → " + q.answer : q.type === "number" ? "  answer: " + q.fields.map((f) => E.fmt(f.answer)).join(", ") : "  steps: " + q.steps.join(" → ");
    console.log(`- [${q.type}] ${q.text.replace(/\n/g, " ")}\n${opts}\n  explain: ${String(q.explain || "").replace(/\n/g, " ").slice(0, 160)}`);
  }
}
