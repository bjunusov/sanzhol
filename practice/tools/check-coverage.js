// Usage: node practice/tools/check-coverage.js
// Compares the active sorting (content/sorting.json: which source questions belong to which skill)
// with the generators that exist, and tells you what is current, stale or not built yet.
// Stale = the questions of that skill changed after its generator was built (a question was moved in/out).
// sorting.json holds only question ids, never exercise text.
const fs = require("fs"), path = require("path");
const sub = process.env.SZ_SUBJECT && process.env.SZ_SUBJECT !== "math" ? process.env.SZ_SUBJECT : "";
const dir = path.join(__dirname, "..", "content", sub);
const S = JSON.parse(fs.readFileSync(path.join(dir, "sorting.json"), "utf8"));
const idx = JSON.parse(fs.readFileSync(path.join(dir, "index.json"), "utf8"));
const registered = new Set(idx.grades.flatMap((g) => g.topics.flatMap((t) => t.skills.map((s) => s.id))));
// Skills replaced by a deeper sorting are kept as a backup in content/archive/.
const arch = path.join(dir, "archive");
const archived = new Set(fs.existsSync(arch) ? fs.readdirSync(arch).filter((f) => f.endsWith(".json")).flatMap((f) => JSON.parse(fs.readFileSync(path.join(arch, f), "utf8")).topic.skills.map((s) => s.id)) : []);
let current = 0, stale = [], todo = [], problems = [];
for (const s of S.skills) {
  if (!s.generator) { todo.push(s); continue; }
  if (!registered.has(s.generator) && !archived.has(s.generator)) problems.push(`${s.code}: generator ${s.generator} is not registered in content/index.json`);
  if (!fs.existsSync(path.join(dir, "skills", s.generator + ".json"))) problems.push(`${s.code}: file skills/${s.generator}.json is missing`);
  const built = new Set(s.builtFromIds || []), now = new Set(s.questionIds);
  const added = [...now].filter((x) => !built.has(x)), removed = [...built].filter((x) => !now.has(x));
  if (added.length || removed.length) stale.push({ s, added, removed }); else current++;
}
const codeOf = (g) => g.toUpperCase().replace("-", ".");
for (const g of registered) if (!S.skills.some((s) => s.generator === g)) problems.push(`generator ${g} is registered but not linked to any skill in sorting.json`);
console.log(`Sorting "${S.sortingVersion}": ${S.skills.length} skills, ${S.skills.reduce((n, s) => n + s.questionIds.length, 0)} questions`);
console.log(`  up to date : ${current}`);
console.log(`  STALE      : ${stale.length}`);
stale.forEach(({ s, added, removed }) => console.log(`     ${s.code} ${s.generator}: +${added.length} -${removed.length} questions since it was built (${added.concat(removed).slice(0, 4).join(", ")}${added.length + removed.length > 4 ? ", …" : ""})`));
console.log(`  not built  : ${todo.length}  ${todo.filter((s) => s.questionIds.length).map((s) => s.code + "(" + s.questionIds.length + ")").join(" ")}`);
const noDiff = S.skills.filter((s) => !s.difficulty).map((s) => s.code);
if (noDiff.length) console.log(`  no difficulty (1-5) yet: ${noDiff.length} (${noDiff.slice(0, 6).join(", ")}${noDiff.length > 6 ? ", …" : ""}). New topics must have one for every skill.`);
problems.forEach((p) => console.log("PROBLEM " + p));
process.exit(problems.length ? 1 : 0);
