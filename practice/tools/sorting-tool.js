// Two steps that connect a sorting file to the site, so every topic gets the same structure:
//   node practice/tools/sorting-tool.js import <sorting.json> <topic-id> <grade>
//        copies skills (codes, titles, difficulty, question IDS ONLY, never text) into content/sorting.json
//        and creates/updates the topic in content/index.json with its sections and subtopic groups.
//   node practice/tools/sorting-tool.js register <topic-id> <skill-id> [<skill-id> ...]
//        after question-designer wrote skills/<skill-id>.json: adds them to the topic (with group + difficulty)
//        and links the generator in content/sorting.json.
// The sorting file must have: topic, sections[{title, groups[{id,title}]}], skills[{code,title,family,difficulty 1-5}].
const fs = require("fs"), path = require("path");
// SZ_SUBJECT=physics works on content/physics/ (default: math, directly in content/).
const sub = process.env.SZ_SUBJECT && process.env.SZ_SUBJECT !== "math" ? process.env.SZ_SUBJECT : "";
const dir = path.join(__dirname, "..", "content", sub);
const read = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
const write = (f, o) => fs.writeFileSync(f, JSON.stringify(o, null, 1) + "\n");
const SF = path.join(dir, "sorting.json"), IF = path.join(dir, "index.json");
const fail = (m) => { console.error("ERROR " + m); process.exit(1); };
const [cmd, ...a] = process.argv.slice(2);

if (cmd === "import") {
  const [file, topicId, grade] = a;
  if (!file || !topicId || !grade) fail("usage: import <sorting.json> <topic-id> <grade>");
  const src = read(file), S = read(SF), I = read(IF);
  if (!Array.isArray(src.sections) || !src.sections.length) fail("sorting file has no `sections` (name the sections and subtopic groups)");
  const groups = src.sections.flatMap((s) => s.groups.map((g) => ({ id: g.id.toLowerCase(), section: s.title, title: g.title })));
  const gid = new Set(groups.map((g) => g.id));
  for (const s of src.skills) {
    if (!(s.difficulty >= 1 && s.difficulty <= 5)) fail(`${s.code}: difficulty must be 1-5`);
    if (!gid.has((s.family || s.code.split(".")[0]).toLowerCase())) fail(`${s.code}: its family is not in any section group`);
  }
  for (const s of src.skills) {
    const ids = (src.questions || []).filter((q) => q.skill === s.code).map((q) => q.id);
    const old = S.skills.find((x) => x.code === s.code);
    const rec = { code: s.code, title: s.title, difficulty: s.difficulty, questionIds: ids };
    if (s.family && s.family.toLowerCase() !== s.code.split(".")[0].toLowerCase()) rec.family = s.family;
    if (old) Object.assign(old, rec); else S.skills.push(rec);
  }
  let g = I.grades.find((x) => x.grade === Number(grade));
  if (!g) { g = { grade: Number(grade), topics: [] }; I.grades.push(g); }
  let t = g.topics.find((x) => x.id === topicId);
  if (!t) { t = { id: topicId, title: src.topic, about: src.about || "", skills: [] }; g.topics.push(t); }
  t.groups = groups;
  write(SF, S); write(IF, I);
  console.log(`Imported ${src.skills.length} skills into topic "${topicId}" (grade ${grade}), ${groups.length} subtopics in ${src.sections.length} sections.`);
} else if (cmd === "register") {
  const [topicId, ...ids] = a;
  if (!topicId || !ids.length) fail("usage: register <topic-id> <skill-id> ...");
  const S = read(SF), I = read(IF);
  const t = I.grades.flatMap((g) => g.topics).find((x) => x.id === topicId);
  if (!t) fail(`topic ${topicId} is not in index.json (run import first)`);
  for (const id of ids) {
    const f = path.join(dir, "skills", id + ".json");
    if (!fs.existsSync(f)) fail(`skills/${id}.json is missing`);
    const code = id.toUpperCase().replace("-", ".");
    const rec = S.skills.find((x) => x.code === code);
    if (!rec) fail(`${code} is not in sorting.json`);
    if (!rec.difficulty) fail(`${code} has no difficulty`);
    const group = (rec.family || id.split("-")[0]).toLowerCase();
    if (!(t.groups || []).some((x) => x.id === group)) fail(`${code}: group "${group}" is not defined for topic ${topicId}`);
    const entry = { id, title: read(f).title || rec.title, file: (sub ? sub + "/" : "") + "skills/" + id + ".json", group, difficulty: rec.difficulty };
    const i = t.skills.findIndex((x) => x.id === id);
    if (i >= 0) t.skills[i] = entry; else t.skills.push(entry);
    rec.generator = id; rec.builtFromIds = [...rec.questionIds];
  }
  const key = (s) => { const m = s.id.match(/^([a-z]+)(\d+)-(\d+)$/); return m ? [m[1], +m[2], +m[3]] : [s.id, 0, 0]; };
  t.skills.sort((x, y) => { const p = key(x), q = key(y); return p[0] < q[0] ? -1 : p[0] > q[0] ? 1 : p[1] - q[1] || p[2] - q[2]; });
  write(SF, S); write(IF, I);
  console.log(`Registered ${ids.length} skills in topic "${topicId}".`);
} else fail("commands: import | register");
