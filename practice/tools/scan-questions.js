// Looks for faults that check-skills.js cannot see. Nothing is changed; every finding is a suspicion with an example, a person or an agent decides.
// Usage: node practice/tools/scan-questions.js [k/n] [--n 150] [--ids a,b] [--json out.json]      (k/n = one part of n, to run several at the same time)
//   same    the same question text (and picture) has two different right answers  -> wrong key, or something is missing in the text
//   lost    one hidden number is changed: the text and picture stay the same, but the answer changes -> the text does not show that number
//   twin    two options mean the same (0,5 and (1/2); 2(x+1) and 2x+2), one of them is the right one
//   look    two options look the same on the screen
//   calc    "expression = ?" worked out here gives another answer than the key
//   sum     an equality in the explanation is not true
//   round   the typed answer is endless, but the text does not say how to round
//   raw     broken text: double words, signs side by side, 1x, + 0, a decimal point, Latin letters inside a Kazakh word, empty brackets
//   hint    the hint for a wrong option is shown together with the same number as the right answer
//   noex    no explanation
const fs = require("fs"), path = require("path"), E = require("../engine.js"), root = path.join(__dirname, "..", "content");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; }, part = (process.argv[2] || "").match(/^(\d+)\/(\d+)$/), N = +arg("--n", 150), ids = arg("--ids", "").split(",").filter(Boolean);
// ---- a small calculator for school notation: 3,5  2(1/3)  (3/4)  √(x)  ∛  x^2 x² · : ×  |x|  π  letters get random values
const SUP = { "⁰": 0, "¹": 1, "²": 2, "³": 3, "⁴": 4, "⁵": 5, "⁶": 6, "⁷": 7, "⁸": 8, "⁹": 9 };
function toks(s) {
  s = s.replace(/[\s\u00a0]+/g, " ").replace(/[−–]/g, "-").replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (m) => "^" + [...m].map((c) => SUP[c]).join("")).replace(/(\d) (?=\d{3}(?!\d))/g, "$1"); const T = []; let i = 0; if (/,\d+\(\d+\)(?!\/)/.test(s) || /,\(\d+\)/.test(s)) return null; // 0,1(6): an endless decimal
  while (i < s.length) { const c = s[i]; if (c === " ") { i++; continue; } let m = s.slice(i).match(/^\d+(?:,\d+)?/); if (m) { let v = parseFloat(m[0].replace(",", ".")); i += m[0].length; const f = s.slice(i).match(/^\((\d+)\/(\d+)\)/); if (f && !m[0].includes(",")) { v += f[1] / f[2]; i += f[0].length; } T.push(v); continue; }
    if ("()+-·×*:/^|√∛".includes(c)) { T.push(c === "×" || c === "*" ? "·" : c === ":" ? "/" : c); i++; continue; } if (/[a-zπ]/i.test(c)) { m = s.slice(i).match(/^(sin|cos|tg|ctg|log|ln|lg)/); if (m) return null; T.push({ v: c }); i++; continue; } return null; }
  return T;
}
function calc(s, V) {
  const T = toks(s); if (!T || !T.length) return NaN; let i = 0, abs = 0, bad = false; const pk = () => T[i];
  const sum = () => { let v = mul(); while (pk() === "+" || pk() === "-") { const o = T[i++], r = mul(); v = o === "+" ? v + r : v - r; } return v; };
  const start = (t) => typeof t === "number" || (t && t.v) || t === "(" || t === "√" || t === "∛" || (t === "|" && !abs);
  const mul = () => { let v = un(); for (;;) { const t = pk(); if (t === "·") { i++; v *= un(); } else if (t === "/") { i++; v /= un(); } else if (start(t) && !(typeof t === "number")) v *= pow(); else return v; } };
  const un = () => { if (pk() === "-") { i++; return -un(); } if (pk() === "+") { i++; return un(); } return pow(); };
  const pow = () => { const b = at(); if (pk() === "^") { i++; let e; if (pk() === "-") { i++; e = -at(); } else e = at(); if (pk() === "^") bad = true; return Math.pow(b, e); } return b; };
  const at = () => { const t = T[i++]; if (typeof t === "number") return t; if (t && t.v) return t.v === "π" ? Math.PI : V[t.v] ?? (V[t.v] = 0.37 + ((t.v.charCodeAt(0) * 7919) % 101) / 41); if (t === "(") { const a = abs; abs = 0; const v = sum(); abs = a; if (T[i++] !== ")") bad = true; return v; } if (t === "√") return Math.sqrt(at()); if (t === "∛") return Math.cbrt(at()); if (t === "|") { abs = 1; const v = sum(); if (T[i++] !== "|") bad = true; abs = 0; return Math.abs(v); } bad = true; return NaN; };
  const v = sum(); return bad || i < T.length ? NaN : v;
}
const near = (a, b) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
const unit = (o) => { const m = String(o).match(/^(.*?)\s*([а-яәғқңөұүһі%°][а-яәғқңөұүһі%°./²³ ]*)?$/i); return m ? [m[1].trim(), (m[2] || "").trim()] : [String(o), ""]; };
const val = (o) => { let [x, u] = unit(String(o).replace(/^[A-Za-z](?:\([a-z]\))?\s*=\s*/, "")); if (!x) return null; const a = calc(x, {}), b = calc(x, { x: 1.7, y: 2.3, a: 3.1, b: 0.9, c: 1.3, n: 2.6, m: 3.7, k: 1.9 }); return Number.isFinite(a) && Number.isFinite(b) ? [a, b, u] : null; };
const norm = (s) => String(s).replace(/[\s\u00a0]+/g, "").replace(/[−–]/g, "-").toLowerCase();
const CYR = "а-яәғқңөұүһіё", RAW = [[/(?<![\p{L}-])([\p{L}]{2,}) \1(?![\p{L}-])/iu, "double word"], [/[+−·:] ?[+·:](?! ?\))|− ?−|\+ ?−(?!∞)/, "two signs"], [/(?<![\d,.(\/^_])1[a-z](?![a-z])/, "1x"], [/(?<![\d,])0[a-z](?![a-z])/, "0x"], [/[+−] 0(?![,\d])(?! ?[a-zа-я°])/, "+ 0"], [/\d\.\d/, "decimal point"], [/\(\s*\)|\[\s*\]|«\s*»/, "empty brackets"], [new RegExp(`[${CYR}][a-z]|[a-z][${CYR}]`, "i"), "Latin in a Kazakh word"], [/ [,.;?!](?!\.)|[,;]{2}|\?\?|!!|(?<!\.)\.\.(?!\.)/, "punctuation"], [/\bnull\b|\btrue\b|\bfalse\b|=>|\[object/, "code"], [/ {2,}/, "two spaces"]];
const files = []; if (ids.length) for (const f of ["skills", "physics/skills", "kazakh/skills"]) for (const id of ids) { const p = path.join(root, f, id + ".json"); if (fs.existsSync(p)) files.push(p); }
if (!ids.length) for (const s of ["", "physics", "kazakh"]) { const p = path.join(root, s, "index.json"); if (!fs.existsSync(p)) continue; const ix = JSON.parse(fs.readFileSync(p, "utf8")); for (const g of ix.grades) for (const t of g.topics) for (const k of t.skills) files.push(path.join(root, k.file)); }
const L = part ? files.filter((_, i) => i % +part[2] === +part[1] - 1) : files, out = [], cnt = {};
for (const f of [...new Set(L)]) {
  const sk = JSON.parse(fs.readFileSync(f, "utf8")), seen = new Map(), hit = {}, put = (k, d, q) => { if (hit[k]) { hit[k].c++; return; } hit[k] = { id: sk.id, k, d, q: q.text, a: E.correctText(q), o: q.options, e: q.explain, c: 1 }; };
  const math = !/kazakh/.test(f), phys = /physics/.test(f);
  try { for (let i = 0; i < N; i++) {
    const q = E.makeQuestion(sk), right = E.correctText(q), key = q.type + q.text + JSON.stringify(q.figure || "");
    const optk = q.type === "text" ? q.options.slice().sort().join("|") : "";
    if (seen.has(key)) { const p = seen.get(key); if (q.type !== "order" && p.r !== right && (!q.options || q.options.some((o) => (q.type === "choice" ? E.correctText({ type: "choice", answer: o, unit: q.unit }) : o) === p.r))) put("same", p.r + "  /  " + right, q); } else seen.set(key, { r: right, o: optk });
    if (q.options) { const sh = q.options.map((o) => (q.type === "choice" ? E.fmt(o) : String(o))), ai = q.options.indexOf(q.answer); if (new Set(sh.map((x) => (math ? x.replace(/[\s\u00a0]+/g, "").replace(/[−–]/g, "-") : x.trim()))).size !== sh.length) put("look", sh.join(" | "), q);
      if (math && q.type === "text") { const v = sh.map(val); v.forEach((x, j) => { if (j !== ai && x && v[ai] && near(x[0], v[ai][0]) && near(x[1], v[ai][1]) && x[2] === v[ai][2]) put("twin", sh[ai] + "  ==  " + sh[j], q); }); } }
    if (math) { const m = q.text.match(/(?:^|[:.] )\s*([^:=?А-Яа-яӘәҒғҚқҢңӨөҰұҮүҺһІі]*\d[^=?А-Яа-яӘәҒғҚқҢңӨөҰұҮүҺһІі]*?)\s*(?:= ?\??|[.?])?\s*$/); const pre = m ? q.text.slice(0, m.index) : ""; if (m && !/[\d)xyzab]\s*$/i.test(pre) && !/[=■□*?★]|алым|бөлім|модул|қарама|дөңгел|жуық|кері сан|дәреже түр|қатынас/i.test(q.text.slice(0, m.index + 1).replace(/=\s*$/, "")) && !/[a-z;<>≤≥]/i.test(m[1]) && /[+−·:√^²³]/.test(m[1])) { const v = calc(m[1].trim(), {}); if (Number.isFinite(v)) { const a = q.type === "number" ? (q.fields.length === 1 && !q.fields[0].label ? q.fields[0].answer : NaN) : q.type === "choice" ? q.answer : (val(q.answer) || [NaN])[0]; if (Number.isFinite(a) && Math.abs(a - v) > 0.006 * Math.max(1, 0)) put("calc", m[1].trim() + " = " + v, q); } }
      for (const s of String(q.explain).split(/[;⇒→≈]|\.(?=\s|$)|\n|, |: (?=[^\d(√])/)) { const p = s.split("="); for (let j = 1; j < p.length; j++) { // left side: all of it up to the last Kazakh word; right side: a number or an expression up to a word or a unit
        const lm = p[j - 1].match(/(?:^|[А-Яа-яӘәҒғҚқҢңӨөҰұҮүҺһІі»—] )\s*([(√∛\d−|][^А-Яа-яӘәҒғҚқҢңӨөҰұҮүҺһІіa-zA-Z%°<>]*)$/), rm = p[j].match(/^\s*([(√∛\d−|][^А-Яа-яӘәҒғҚқҢңӨөҰұҮүҺһІіa-zA-Z%°<>]*)(.*)$/); if (!lm || !rm || (/^[a-z²³%°]/i.test(rm[2]) && /[·:+−(/]\s*$/.test(rm[1]))) continue; const l = lm[1].trim(), r = rm[1].trim().replace(/[\s(,:]+$/, ""); if (/^\d+$/.test(l) && /:\s*$/.test(l)) continue;
        if (!/\d.*[·:+−√^²³/].*\d/.test(l) && !/\d.*[·:+−√^²³/].*\d/.test(r)) continue; const near2 = (P) => { const f = (t) => (P ? calc(t.replace(/π/g, "(" + P + ")"), {}) : calc(t, {})), x = f(l), y = f(r); return !Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x - y) <= 0.011 * Math.max(1, Math.abs(y) / 100); }; if (!near2() && !near2("3,14") && !near2("3") && !near2("(22/7)")) put(rm[2] && phys ? "sum units" : "sum", l + " = " + r + rm[2].slice(0, 12), q); } } }
    if (q.type === "number") for (const x of q.fields) { const e = Math.abs(x.answer * 1e4 - Math.round(x.answer * 1e4)) < 1e-6; if (!e && !/дөңгелек|жуық|дәлдік|дейінгі|≈|бүтін бөлі|ондық|жүздік|мәндес/i.test(q.text + (x.label || ""))) put("round", String(x.answer), q); }
    const all = q.text + "\n" + (q.options || []).map((o) => (q.type === "choice" ? E.fmt(o) : o)).join("\n") + "\n" + q.explain + "\n" + Object.values(q.msgs || {}).join("\n") + (q.mistakes || []).map((m) => m.msg).join("\n"); for (const [re, n] of RAW) { if (!math && n === "double word") continue; const m = all.match(re); if (m) put("raw: " + n, all.slice(Math.max(0, m.index - 20), m.index + 25).replace(/\n/g, "⏎"), q); }
    if (!q.explain || q.explain.length < 4) put("noex", "", q);
  } } catch (e) { out.push({ id: sk.id, k: "error", d: e.message, c: 1 }); }
  // one hidden number at a time
  try { const vs = sk.variants.filter((x) => x.type !== "order"), P = sk.params || {}, names = Object.keys(P); const draw = (o) => { const v = {}; for (const k of names) { const s = P[k]; v[k] = o && k in o ? o[k] : s.pick ? s.pick[Math.floor(Math.random() * s.pick.length)] : s.int[0] + (s.step || 1) * Math.floor(Math.random() * (Math.floor((s.int[1] - s.int[0]) / (s.step || 1)) + 1)); } return v; };
    const fixed = (v, x) => { const p = {}; for (const k of names) p[k] = { pick: [v[k]] }; const o = { ...sk, params: p, variants: [x] }; const keep = Math.random; let n = 0; Math.random = () => { if (++n > 400) throw new Error("no"); return keep(); }; try { return E.makeQuestion(o); } catch (e) { return null; } finally { Math.random = keep; } };
    const okv = (v) => (sk.where || []).every((c) => { try { return new Function(...names, "Math", "return (" + c + ")")(...names.map((k) => v[k]), Math); } catch (e) { return true; } });
    if (names.length) for (const x of vs) for (let i = 0, t = 0; i < 6 && t < 600; t++) { const v = draw(); if (!okv(v)) continue; const q = fixed(v, x); i++; if (!q) continue; const R = q.type === "number" ? q.fields.map((f) => E.fmt(f.answer)).join(";") : q.type === "choice" ? E.fmt(q.answer) : q.answer, T = q.text + JSON.stringify(q.figure || "") + (q.type === "number" ? q.fields.map((f) => f.label + f.unit) : "");
      for (const k of names) for (let j = 0; j < 5; j++) { const w = draw(v); w[k] = draw()[k]; if (JSON.stringify(w[k]) === JSON.stringify(v[k]) || !okv(w)) continue; const z = fixed(w, x); if (!z) continue; const R2 = z.type === "number" ? z.fields.map((f) => E.fmt(f.answer)).join(";") : z.type === "choice" ? E.fmt(z.answer) : z.answer; if (R2 === R || T !== z.text + JSON.stringify(z.figure || "") + (z.type === "number" ? z.fields.map((f) => f.label + f.unit) : "")) continue;
        if (z.type !== "number" && !(z.options.map((o) => (typeof o === "number" ? E.fmt(o) : o)).includes(R) || !/қай|таңда|артық|та[пб]|көрсет|сәйкес|дұрыс|белгіле|анықта/i.test(z.text))) continue; put("lost", k + ": " + R.slice(0, 60) + "  /  " + R2.slice(0, 60), z); } } } catch (e) { out.push({ id: sk.id, k: "error", d: "lost test: " + e.message, c: 1 }); }
  for (const k in hit) out.push(hit[k]);
}
for (const x of out) cnt[x.k] = (cnt[x.k] || 0) + 1; const J = arg("--json"); if (J) fs.writeFileSync(J, JSON.stringify(out)); else for (const x of out) console.log(`${x.k}  ${x.id} (${x.c}/${N})  ${x.d}\n     ${x.q}  → ${x.a}`); console.log(L.length + " skills", cnt);
