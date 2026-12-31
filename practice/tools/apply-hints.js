#!/usr/bin/env node
// Adds "likely mistake" hints to skills from a small file and checks every hint on random questions. Nothing else in a skill is changed.
//   node practice/tools/apply-hints.js <hints.json> [--write]      without --write it only checks
// hints.json: { "oh01-1": { "0": { "mistakes": [{ "field": 0, "answer": "a+b", "msg": "..." }] }, "2": { "hints": ["...", "", "..."] } } }   (keys inside a skill = variant numbers from 0)
const fs = require("fs"), path = require("path"), E = require("../engine.js"), P = path.join(__dirname, "..", "content"), file = process.argv[2], WRITE = process.argv.includes("--write"), H = JSON.parse(fs.readFileSync(file, "utf8"));
const at = (id) => path.join(P, /^ph\d/.test(id) ? "physics" : /^kz\d/.test(id) ? "kazakh" : "", "skills", id + ".json"); let bad = 0, nh = 0, ns = 0; const say = (id, i, t) => { bad++; console.log(`${id} [${i}] ${t}`); };
for (const [id, vs] of Object.entries(H)) {
  if (!fs.existsSync(at(id))) { say(id, "-", "no such skill"); continue; }
  const raw = fs.readFileSync(at(id), "utf8"), sk = JSON.parse(raw), before = bad;
  for (const [i, add] of Object.entries(vs)) {
    const v = sk.variants[i]; if (!v) { say(id, i, "no such variant"); continue; } if (v.type === "order") { say(id, i, "'order' variants take no hints"); continue; }
    if ((v.hints && v.hints.some(Boolean)) || (v.mistakes && v.mistakes.length)) { say(id, i, "already has hints: left alone"); continue; }
    if (v.type === "number") {
      if (!Array.isArray(add.mistakes) || !add.mistakes.length || add.hints) { say(id, i, "a number variant needs mistakes:[{field,answer,msg}]"); continue; }
      if (add.mistakes.some((m) => typeof m.answer !== "string" || !m.msg || (m.field || 0) >= v.fields.length)) { say(id, i, "every mistake needs answer (an expression in quotes), msg and an existing field"); continue; }
      v.mistakes = add.mistakes.map((m) => ({ field: m.field || 0, answer: m.answer, msg: m.msg }));
    } else {
      const list = v.type === "choice" ? v.distractors : v.options; if (!Array.isArray(add.hints) || add.hints.length !== list.length || !add.hints.some(Boolean)) { say(id, i, `hints must be a list of ${list.length} texts ("" where the cause is unclear)`); continue; }
      v.hints = add.hints;
    }
    const msgs = v.mistakes ? v.mistakes.map((m) => m.msg) : v.hints.filter(Boolean); nh += msgs.length;
    for (const m of msgs) { if (m.length > 150) say(id, i, "too long: " + m); if (/[ыэщъ]\b.*(это|нужно|нельзя)/i.test(m) || /[a-z]{4,}/i.test(m.replace(/\{[^}]*\}/g, ""))) say(id, i, "not Kazakh? " + m); }
    const one = { ...sk, variants: [v] }, hit = msgs.map(() => 0), same = msgs.map(() => 0), odd = msgs.map(() => 0), tells = msgs.map(() => 0); let N = 150, ex;
    try { for (let k = 0; k < N; k++) { const q = E.makeQuestion(one);
      if (v.type === "number") q.mistakes.forEach((m, j) => { const f = q.fields[m.field].answer; if (!Number.isFinite(m.answer)) odd[j]++; else if (Math.abs(m.answer - f) < 0.005) same[j]++; else hit[j]++; if (/\{|\}|undefined|NaN/.test(m.msg)) ex = m.msg; if (Math.abs(f) >= 10 && new RegExp("(^|[^\\d,])" + E.fmt(f).replace(/[-−]/, "[-−]") + "([^\\d,]|$)").test(m.msg)) tells[j]++; });
      else { const t = Object.values(q.msgs); if (t.some((x) => /\{|\}|undefined|NaN/.test(x))) ex = t.join(); let j = 0; (v.hints).forEach((h, a) => { if (!h) return; if (v.type === "text") { hit[j]++; if (Object.keys(q.msgs).length === 0) same[j]++; } else hit[j]++; j++; }); } } } catch (e) { say(id, i, "ERROR " + e.message.slice(0, 160)); continue; }
    if (ex) say(id, i, "unfilled text: " + ex);
    if (v.type === "number") msgs.forEach((m, j) => { if (odd[j]) say(id, i, `mistake ${j}: the wrong answer is not a number in ${odd[j]} of ${N}`); if (same[j] > N * 0.25) say(id, i, `mistake ${j}: equals the right answer in ${same[j]} of ${N}`); if (tells[j] > N * 0.3) say(id, i, `mistake ${j}: the text shows the right answer`); });
    if (v.type === "text" && /^\d+$/.test(String(v.answerIndex)) && v.hints[+v.answerIndex]) say(id, i, `option ${v.answerIndex} is the right one: its hint must be ""`);
  }
  ns++;
  if (WRITE && bad === before) { const ind = [1, 2, 0].find((n) => JSON.stringify(JSON.parse(raw), null, n) === raw.trim()); let out = JSON.stringify(sk, null, ind === undefined ? 1 : ind);
    if (ind === undefined) { const O = JSON.parse(raw); out = raw; let pos = 0; // a file laid out by hand: put the new lines right after "type"
      for (const [i, v] of sk.variants.entries()) { const m = /"type"\s*:\s*"(?:number|choice|text|order)"\s*,/g; m.lastIndex = Math.max(pos, i ? pos : out.indexOf('"variants"')); const r = m.exec(out); pos = r.index + r[0].length; const k = vs[i] && (vs[i].hints ? "hints" : "mistakes"); if (k && JSON.stringify(v[k]) !== JSON.stringify(O.variants[i][k])) { const ins = ` "${k}": ${JSON.stringify(v[k])},`; out = out.slice(0, pos) + ins + out.slice(pos); pos += ins.length; } } }
    const strip = (j) => JSON.stringify({ ...j, variants: j.variants.map(({ hints, mistakes, ...r }) => r) }); if (strip(JSON.parse(out)) !== strip(JSON.parse(raw))) { say(id, "-", "NOT written: something else would change"); continue; }
    fs.writeFileSync(at(id), out + (raw.endsWith("\n") && !out.endsWith("\n") ? "\n" : "")); }
}
console.log(`${ns} skills, ${nh} hints, ${bad} problems${WRITE ? "; written where there was no problem" : " (only checked)"}`); process.exit(bad ? 1 : 0);
