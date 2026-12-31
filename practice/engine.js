// Санжол question engine. Turns a skill "generator" (JSON) into endless random questions.
// Works in the browser and in Node (used by tools/check-skills.js).
(function (root) {
  const rnd = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
  const pick = (arr) => arr[rnd(0, arr.length - 1)];
  const shuffle = (arr) => arr.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);

  function evalExpr(expr, vars) {
    const keys = Object.keys(vars);
    // Expressions come from our own reviewed skill files, never from students.
    return new Function(...keys, "Math", `"use strict"; return (${expr});`)(...keys.map((k) => vars[k]), Math);
  }
  // Exact decimals up to 4 places are kept (46,4 · 0,001 = 0,0464); anything longer is rounded to 2.
  const exact = (x, k) => Math.abs(x * k - Math.round(x * k)) < 1e-6;
  const round2 = (x) => (exact(x, 1e4) ? Math.round(x * 1e4) / 1e4 : Math.round(x * 100) / 100);
  // typed answers: a margin of half a hundredth for rounded values (0,05 must not pass for 0,04),
  // a strict one for exact 3-4 place decimals
  const tol = (a, strict) => (strict || (!exact(a, 100) && exact(a, 1e4)) ? 0.00005 : 0.005);
  function fmt(x) {
    if (typeof x !== "number") return String(x);
    return String(round2(x)).replace(".", ",");
  }
  function fill(tpl, vars) {
    return tidy(String(tpl).replace(/\{([\w.]+)\}/g, (m, path) => {
      let v = vars;
      for (const p of path.split(".")) v = v == null ? undefined : v[p];
      if (v === undefined) throw new Error("Unknown {" + path + "} in: " + tpl);
      // a negative number inside a sentence gets a real minus sign
      return fmt(v);
    }));
  }
  // a hint can come from a derived string that itself holds {placeholders}, so fill it twice
  const fillHint = (tpl, vars) => fill(fill(tpl, vars), vars);
  // the Kazakh ending after a number follows how the number is read: 16-сы (он алты), 20-ға (жиырма), 5-ке (бес)
  const NUM = { 0: "нөл", 1: "бір", 2: "екі", 3: "үш", 4: "төрт", 5: "бес", 6: "алты", 7: "жеті", 8: "сегіз", 9: "тоғыз", 10: "он", 20: "жиырма", 30: "отыз", 40: "қырық", 50: "елу", 60: "алпыс", 70: "жетпіс", 80: "сексен", 90: "тоқсан", 100: "жүз", 1000: "мың", 1000000: "миллион" };
  function numWord(num) {
    const n = Number(num.replace(/[\s\u00a0]/g, "").split(",").pop());
    return NUM[!n ? 0 : n % 10 ? n % 10 : n % 100 ? n % 100 : n % 1000 ? 100 : n % 1e6 ? 1000 : 1e6];
  }
  const ENDS = [ // [endings of one family, the right one for (front vowel, last sound: v vowel, t voiceless, n, z other)]
    ["ке қа ге ға", (f, e) => (e === "t" ? (f ? "ке" : "қа") : f ? "ге" : "ға")],
    ["ні ны ді ды ті ты", (f, e) => (e === "v" ? "н" : e === "t" ? "т" : "д") + (f ? "і" : "ы")],
    ["нен нан ден дан тен тан", (f, e) => (e === "n" ? "н" : e === "t" ? "т" : "д") + (f ? "ен" : "ан")],
    ["де да те та", (f, e) => (e === "t" ? "т" : "д") + (f ? "е" : "а")],
    ["нің ның дің дың тің тың", (f, e) => (e === "v" || e === "n" ? "н" : e === "t" ? "т" : "д") + (f ? "ің" : "ың")],
    ["і ы сі сы", (f, e, w) => (e === "v" && w !== "елу" ? "с" : "") + (f ? "і" : "ы")],
    ["ші шы", (f) => (f ? "ші" : "шы")],
    ["мен бен пен", (f, e, w) => (e === "t" ? "пен" : /з$/.test(w) ? "бен" : "мен")],
  ].map(([l, g]) => [l.split(" "), g]);
  let plainEnds = false; // Kazakh language questions are about the endings themselves: leave them as written
  const endings = (t) => (plainEnds ? t : t.replace(/(^\(?|[^\p{L}\d.,/^(]|[^^]\()((?:\d{1,3}(?:[ \u00a0]\d{3})+|\d+)(?:,\d+)?)-([а-яәғқңөұүһі]{1,3})(?![-\d\p{L}])/gu, (m, a, num, end) => {
    const fam = ENDS.find((x) => x[0].includes(end));
    if (!fam || /^0\d/.test(num)) return m; // 13:00-де
    const w = numWord(num);
    return a + num + "-" + fam[1](/[әіөүе]/.test(w), /[аыіу]$/.test(w) ? "v" : /[шстқ]$/.test(w) ? "t" : /[нң]$/.test(w) ? "n" : "z", w);
  }));
  // real minus signs, and brackets around a negative number that follows an operation: "x + (−5)"
  const tidy = (t) => endings(t).replace(/(^|[ (;|=])-(?=\d)/g, "$1−").replace(/([+−·]) (−\d+(?:,\d+)?(?:\(\d+\/\d+\))?[a-z²³]*)/g, "$1 ($2)").replace(/(^\(?|[^\p{L}\d\p{No},.\/_^(]|[^^]\()1(?=([a-df-z])(?![\p{L}\d]| сан)(?! ?[=<>≤≥][^;]*[,.] (?:\p{L}+ )?\2 ?[=<>≤≥]))/gu, "$1"); // 1x -> x

  function drawParams(skill) {
    const v = {};
    for (const [k, spec] of Object.entries(skill.params || {})) {
      if (spec.pick) v[k] = pick(spec.pick);
      else if (spec.int) {
        const step = spec.step || 1;
        v[k] = rnd(0, Math.floor((spec.int[1] - spec.int[0]) / step)) * step + spec.int[0];
      }
    }
    return v;
  }

  // pictures (see figure.js): loaded by the page, or required in Node
  const figures = () => root.SanzholFigure || (typeof require === "function" ? require("./figure.js") : null);

  function makeQuestion(skill) {
    plainEnds = /^kz/.test(skill.id || "");
    for (let guard = 0; guard < 10000; guard++) {
      const v = drawParams(skill);
      if ((skill.where || []).some((c) => !evalExpr(c, v))) continue;
      for (const [k, e] of Object.entries(skill.derive || {})) v[k] = evalExpr(e, v);
      // "Put the steps in order" questions are switched off (the teacher does not want them); the variants stay in the files.
      // A skill that has only order variants still uses them.
      const noOrder = skill.variants.filter((x) => x.type !== "order");
      const variant = pick(noOrder.length ? noOrder : skill.variants);
      const q = { type: variant.type, text: fill(variant.text, v), explain: variant.explain ? fill(variant.explain, v) : "" };
      if (skill.strict) q.strict = true;
      if (plainEnds) q.plain = true;
      if (variant.type === "number") {
        q.fields = variant.fields.map((f) => ({ label: f.label ? fill(f.label, v) : "", unit: f.unit ? fill(f.unit, v) : "", answer: evalExpr(f.answer, v) }));
        // optional mistakes: [{field?:0, answer:"expr", msg:"text"}] = typical wrong numbers and what causes them
        q.mistakes = (variant.mistakes || []).map((m) => ({ field: m.field || 0, answer: evalExpr(m.answer, v), msg: fillHint(m.msg, v) }));
      } else if (variant.type === "choice") {
        const correct = evalExpr(variant.answer, v);
        const wrong = [...new Set(variant.distractors.map((d) => round2(evalExpr(d, v))))].filter((x) => Number.isFinite(x) && x > 0 && x !== correct);
        // optional hints[i] = Kazakh message for distractors[i] (what the student most likely did wrong)
        q.msgs = {};
        (variant.hints || []).forEach((h, i) => { if (h && variant.distractors[i]) { const val = round2(evalExpr(variant.distractors[i], v)); if (val !== correct && !(val in q.msgs)) q.msgs[val] = fillHint(h, v); } });
        if (wrong.length < 3) continue;
        q.options = shuffle([correct, ...shuffle(wrong).slice(0, 3)]);
        q.answer = correct;
        q.unit = variant.unit ? fill(variant.unit, v) : "";
      } else if (variant.type === "text") {
        // text options, e.g. ["{n1}", "{n2}", "Екеуі де тең"]; answerIndex = expression giving the right option's index
        const opts = variant.options.map((o) => fill(o, v));
        const idx = evalExpr(variant.answerIndex, v);
        if (!Number.isInteger(idx) || idx < 0 || idx >= opts.length || new Set(opts).size !== opts.length) continue;
        q.answer = opts[idx];
        q.options = variant.shuffle === false ? opts : shuffle(opts);
        // optional hints[i] = message shown when the student taps options[i] ("" for the right one)
        q.msgs = {};
        (variant.hints || []).forEach((h, i) => { if (h && i !== idx && i < opts.length) q.msgs[opts[i]] = fillHint(h, v); });
      } else if (variant.type === "order") {
        q.steps = variant.steps.map((s) => fill(s, v)); // correct order
      } else throw new Error("Unknown type " + variant.type);
      if (variant.figure) q.figure = figures().resolve(variant.figure, v, evalExpr, fill); // plain data; drawn by figures().svg()
      return q;
    }
    throw new Error("Could not generate a valid question for skill " + skill.id + " (constraints too strict?)");
  }

  const parse = (s) => (String(s ?? "").trim() === "" ? NaN : Number(String(s).trim().replace(",", ".").replace(/\s+/g, "")));
  // response: number -> choice value; string[] -> number fields; string[] of steps -> order
  function check(q, response) {
    if (q.type === "choice") return Math.abs(Number(response) - q.answer) < 1e-9;
    if (q.type === "text") return response === q.answer;
    if (q.type === "number") return q.fields.every((f, i) => Math.abs(parse(response[i]) - f.answer) < tol(f.answer, q.strict));
    if (q.type === "order") return JSON.stringify(response) === JSON.stringify(q.steps);
    return false;
  }
  // a short message about the most likely mistake behind a wrong response, or ""
  function diagnose(q, response) { return written(q, response) || slip(q, response); }
  // slips that can be recognised in any question, used only when the skill has no written hint for this answer
  function slipNumber(g, a, unit, typed) {
    const near = (x, y) => Math.abs(x - y) < 1e-6 * Math.max(1, Math.abs(y)), int = Number.isInteger(g) && Number.isInteger(a);
    if (!Number.isFinite(g) || !Number.isFinite(a) || !a || !g || near(g, a)) return "";
    if (near(g, -a)) return "Саны дұрыс, бірақ таңбасы қате: плюс пен минусты тексер.";
    for (const k of [10, 100, 1000]) { if (near(g, a * k) || near(g * k, a)) return `Жауабың ${k} есе ${near(g, a * k) ? "үлкен" : "кіші"}: үтірдің орнын, нөлдердің санын немесе өлшем бірлігін тексер.`; }
    if (unit === "%" && near(g + a, 100)) return "Бұл — қалған бөлігі. Сұрақта нені табу керегін қайта оқы.";
    if (near(g * a, 1)) return "Бөлудің реті ауысып кеткен сияқты: нені неге бөлетініңді тексер.";
    if (!typed) return ""; // the rest can be a coincidence between ready-made options
    if (Math.abs(a) >= 10 && near(g, 2 * a)) return "Жауабың екі есе үлкен: 2-ге бөлу керек емес пе еді немесе бір нәрсе екі рет саналған жоқ па?";
    if (Math.abs(a) >= 10 && near(2 * g, a)) return "Жауабың екі есе кіші: 2-ге көбейту керек емес пе еді?";
    if (int && Math.abs(a) >= 10) { const x = String(g), y = String(a), d = [...x].map((c, i) => (c === y[i] ? -1 : i)).filter((i) => i >= 0); if (x.length === y.length && d.length === 2 && d[1] === d[0] + 1 && x[d[0]] === y[d[1]] && x[d[1]] === y[d[0]]) return "Екі цифрдың орны ауысып кеткен сияқты."; }
    if (int && Math.abs(a) >= 10 && Math.abs(g - a) === 1) return "Жауабың өте жақын, айырмасы — 1. Есептеуіңді немесе шеткі санды тексер.";
    return "";
  }
  function slipText(g, a) { // two options that differ only in signs, in one number or in the order of the numbers
    const num = /\d+(?:,\d+)?/g, val = (t) => Number(t.replace(",", ".")), G = g.match(num) || [], A = a.match(num) || [], sg = g.replace(num, "#"), sa = a.replace(num, "#");
    const flat = (t, re, c) => t.replace(re, c), same = (re, c) => sg !== sa && flat(sg, re, c) === flat(sa, re, c) && G.join() === A.join();
    if (!A.length || G.length !== A.length) return "";
    if (flat(g, /[−+\s]/g, "") === flat(a, /[−+\s]/g, "")) return "Сандары дұрыс, бірақ таңбасы қате: плюс пен минусты тексер.";
    if (same(/[<>≤≥]/g, "?")) return flat(flat(sg, /≤/g, "<"), /≥/g, ">") === flat(flat(sa, /≤/g, "<"), /≥/g, ">") ? "Шеткі сан кіре ме, соны тексер: қатаң және қатаң емес теңсіздік." : "Теңсіздік белгісінің бағытын тексер.";
    if (sg !== sa) return "";
    const d = A.map((x, i) => (x === G[i] ? -1 : i)).filter((i) => i >= 0);
    if (d.length === 2 && G[d[0]] === A[d[1]] && G[d[1]] === A[d[0]]) return A.length === 2 && /#\/#/.test(sa) ? "Бөлшек аударылып қалған: алымы мен бөлімінің орнын тексер." : /;/.test(sa) && !/=/.test(sa) ? "Сандардың орны ауысып кеткен: ретін тексер." : "";
    if (d.length === 1 && A.length === 1 && /^−?#\s?(?:[а-яёәіңғүұқөһ/]+[²³]?|°|%)?$/i.test(sa)) return slipNumber(val(G[0]), val(A[0]), /#\s*%/.test(sa) ? "%" : "");
    return "";
  }
  function slip(q, response) {
    if (q.plain) return ""; // Kazakh language questions: only written hints
    if (q.type === "choice") return slipValue(q, Number(response), q.answer) || slipNumber(Number(response), q.answer, q.unit);
    if (q.type === "text") return q.options.includes(response) ? slipValue(q, valueOf(response), valueOf(q.answer)) || slipText(response, q.answer) : "";
    if (q.type !== "number") return "";
    const F = q.fields, R = F.map((f, i) => parse(response[i])), ok = F.map((f, i) => Math.abs(R[i] - f.answer) < tol(f.answer, q.strict)), n = F.length, name = (i) => String(F[i].label || "").trim().replace(/\s*[:=/]$/, "");
    if (n === 1) return slipValue(q, R[0], F[0].answer) || slipNumber(R[0], F[0].answer, F[0].unit, true);
    const frac = (z) => (n === 2 && /^алым/i.test(name(0)) && /^бөлім/i.test(name(1)) ? z[0] / z[1] : n === 3 && /^бүтін/i.test(name(0)) && /^алым/i.test(name(1)) && /^бөлім/i.test(name(2)) ? z[0] + z[1] / z[2] : NaN), fa = frac(F.map((f) => f.answer));
    if (Number.isFinite(fa)) { const m = slipValue(q, frac(R), fa); if (m) return m; }
    if (n === 2 && !ok[0] && !ok[1]) {
      if (/^алым/i.test(name(0)) && /^бөлім/i.test(name(1)) && R[1] && Math.abs(R[0] * F[1].answer - R[1] * F[0].answer) < 1e-9 && R[0] !== R[1]) return Math.abs(R[1]) > Math.abs(F[1].answer) ? "Бөлшегің тең, бірақ оны әлі қысқартуға болады." : "";
      if (Math.abs(R[0] - F[1].answer) < 1e-9 && Math.abs(R[1] - F[0].answer) < 1e-9) return "Сандары дұрыс, бірақ орны ауысып кеткен: қай ұяшыққа не жазылатынын қара.";
    }
    const wrong = ok.map((x, i) => (x ? -1 : i)).filter((i) => i >= 0);
    if (wrong.length !== 1) return "";
    const i = wrong[0], m = slipNumber(R[i], F[i].answer, F[i].unit, true), l = name(i);
    return (l && l.length < 30 ? `«${l}» жауабын ғана түзет, қалғаны дұрыс.` : `${i + 1}-жауапты ғана түзет, қалғаны дұрыс.`) + (m ? " " + m : "");
  }
  // --- "which step went wrong": reads the sum or equation in the question, makes the typical mistakes in it and
  // compares. It speaks only when the sum it read really gives the right answer and the student's number fits a mistake exactly.
  const LV = { "+": 1, "-": 1, "*": 2, ":": 2 };
  const op = (o, a, b) => ({ o, a, b }), lit = (v, x) => ({ v, ...x });
  function readSum(str) { // -> tree or null; numbers: 3 | 2,5 | (3/4) | 2(1/3) | x | 3x
    const t = str.replace(/[−–]/g, "-").replace(/[·×⋅*]/g, "*").replace(/÷/g, ":").replace(/\[|\{/g, "(").replace(/\]|\}/g, ")"); let i = 0, n = 0, deep = 0;
    const eat = (re) => { re.lastIndex = i; const m = re.exec(t); if (m) i = re.lastIndex; return m; }, ws = () => eat(/\s*/y), D = (z) => Number(z.replace(/[\s\u00a0]/g, "").replace(",", "."));
    function atom() {
      if (++n > 60) throw 0; ws(); let m, r;
      if (eat(/-/y)) { r = atom(); return "v" in r && !r.pw ? { ...r, v: -r.v, neg: !r.neg } : { neg1: true, a: r }; }
      if ((m = eat(/(\d+)?\((\d+)\/(\d+)\)/y))) { const w = Number(m[1] || 0), p = Number(m[2]), q = Number(m[3]); r = lit(w + p / q, { w, p, q }); }
      else if ((m = eat(/\d{1,3}(?:[ \u00a0]\d{3})+(?![\d])(?:,\d+)?|\d+(?:,\d+)?/y))) r = lit(D(m[0]));
      else if (eat(/x/y)) r = { x: true };
      else if (eat(/\(/y)) { if (++deep > 6) throw 0; r = { ...sum(), br: true }; if (!eat(/\)/y)) throw 0; deep--; }
      else throw 0;
      if ((m = eat(/[²³]/y))) r = { sq: m[0] === "²" ? 2 : 3, a: r };
      if (!r.x) { eat(/\s(?=x)/y); if (eat(/x/y)) r = op("*", r, { x: true }); }
      return r;
    }
    function prod() { let a = atom(); for (;;) { ws(); const m = eat(/[*:]/y); if (!m) return a; a = op(m[0], a, atom()); } }
    function sum() { let a = prod(); for (;;) { ws(); const m = eat(/[+-]/y); if (!m) return a; a = op(m[0], a, prod()); } }
    try { const e = sum(); ws(); return i === t.length ? e : null; } catch (e) { return null; }
  }
  const val = (e) => "v" in e ? e.v : e.x ? NaN : e.neg1 ? -val(e.a) : e.sq ? val(e.a) ** e.sq : e.o === "+" ? val(e.a) + val(e.b) : e.o === "-" ? val(e.a) - val(e.b) : e.o === "*" ? val(e.a) * val(e.b) : val(e.a) / val(e.b);
  const hasX = (e) => !!e.x || (e.a ? hasX(e.a) : false) || (e.b ? hasX(e.b) : false);
  const nodes = (e, out = []) => { out.push(e); if (e.a) nodes(e.a, out); if (e.b) nodes(e.b, out); return out; };
  const swap = (e, from, to) => (e === from ? to : e.a ? { ...e, a: swap(e.a, from, to), ...(e.b ? { b: swap(e.b, from, to) } : {}) } : e);
  const change = (e, f) => { const g = f(e); return g !== e ? g : e.a ? { ...e, a: change(e.a, f), ...(e.b ? { b: change(e.b, f) } : {}) } : e; };
  function solve(l, r) { // x stands once, on one side: undo the steps one by one
    if (hasX(r)) [l, r] = [r, l]; if (hasX(r)) return null;
    for (let k = 0; k < 12; k++) {
      if (l.x) return r; if (l.neg1) { r = op("*", r, lit(-1, { quiet: true })); l = l.a; continue; } if (!l.o) return null;
      const L = hasX(l.a), R = hasX(l.b); if (L && R) return null; const c = L ? l.b : l.a;
      r = l.o === "+" ? op("-", r, c) : l.o === "*" ? op(":", r, c) : l.o === "-" ? (L ? op("+", r, c) : op("-", c, r)) : L ? op("*", r, c) : op(":", c, r); l = L ? l.a : l.b;
    } return null;
  }
  const flatRow = (e) => { // the row of numbers and signs without brackets
    const w = []; (function go(q) { if (q.o) { go(q.a); w.push(q.o); go(q.b); } else w.push(q); })(e); return w; };
  function byRow(w, order) { // order=false: strictly from left to right
    const A = w.slice(); if (order) for (let i = 1; i < A.length;) { if (LV[A[i]] === 2) A.splice(i - 1, 3, op(A[i], A[i - 1], A[i + 1])); else i += 2; }
    let e = A[0]; for (let i = 1; i < A.length; i += 2) e = op(A[i], e, A[i + 1]); return e; }
  const NAME = { "+": "қосу", "-": "азайту", "*": "көбейту", ":": "бөлу" }, OTHER = { "+": "-", "-": "+", "*": ":", ":": "*" };
  const MIX = "Аралас санды бұрыс бөлшекке айналдыруды тексер: бүтін бөлігін бөліміне көбейтіп, оған алымын қосамыз.", ORDER = "Амалдар ретін тексер: алдымен көбейту мен бөлу, содан кейін қосу мен азайту.";
  function mistakesOf(e, eq) { // [value, message], the likeliest first
    const out = [], all = nodes(e), ops = all.filter((x) => x.o && !(x.b && x.b.quiet)), add = (x, m) => { const v = typeof x === "number" ? x : val(x); if (Number.isFinite(v)) out.push([v, m]); };
    const one = ops.length === 1 ? ops[0] : null, fr = (x) => x && x.q && !x.w && !x.neg;
    if (one && e === one && fr(one.a) && fr(one.b) && LV[one.o] === 1) { const { a, b } = one, s = one.o === "+" ? 1 : -1;
      if (a.q !== b.q) { let x = a.q, y = b.q; while (y) [x, y] = [y, x % y]; const l = (a.q * b.q) / x, m = "Ортақ бөлімге келтіргенде бөлшектің алымын да сол санға көбейту керек."; add((a.p + s * b.p) / l, m); add((a.p + s * b.p) / (a.q * b.q), m); }
      if (a.q + s * b.q) add((a.p + s * b.p) / (a.q + s * b.q), "Бөлімдерін " + (s > 0 ? "қоспаймыз" : "азайтпаймыз") + ": алдымен ортақ бөлімге келтіріп, тек алымдарымен амал орындаймыз."); }
    if (!eq) for (const x of ops) if (x.o === "-" && x.b.br && x.b.o && LV[x.b.o] === 1) add(swap(e, x, op(x.b.o, op("-", x.a, x.b.a), x.b.b)), "Жақшаның алдында минус тұр: жақша ашылғанда ішіндегі әр мүшенің таңбасы өзгереді.");
    for (const x of ops) add(swap(e, x, { ...x, o: OTHER[x.o] }), eq ? `x-ті табу үшін қай амалды орындау керегін тексер: ${NAME[x.o]} керек жерде ${NAME[OTHER[x.o]]} орындалған сияқты.` : one ? `${NAME[x.o][0].toUpperCase() + NAME[x.o].slice(1)} керек еді, ал сен ${NAME[OTHER[x.o]]} амалын орындаған сияқтысың.` : `Амал таңбаларын тексер: бір жерде ${NAME[x.o]} орнына ${NAME[OTHER[x.o]]} орындалған сияқты.`);
    if (all.some((x) => x.w)) add(change(e, (x) => (x.w ? lit(((x.neg ? -1 : 1) * (x.w + x.p)) / x.q) : x)), MIX);
    if (!eq && ops.length > 1) {
      for (const x of ops) if (x.o === "*") for (const [k, z] of [[x.a, x.b], [x.b, x.a]]) if (z.br && LV[z.o] === 1) { add(swap(e, x, op(z.o, op("*", k, z.a), z.b)), "Жақша сыртындағы санды жақшадағы әр мүшеге көбейту керек."); }
      if (!all.some((x) => x.sq || x.neg1)) { const w = flatRow(e); if (ops.some((x) => x.br || (x.b && x.b.br) || (x.a && x.a.br))) add(byRow(w, true), "Жақшаны ескермеген сияқтысың: алдымен жақшаның ішін есептейміз."); else add(byRow(w, false), ORDER); }
    }
    for (const x of all) if (x.neg && x.v) add(swap(e, x, { ...x, v: -x.v }), "Теріс санның минусы ескерілмеген сияқты: таңбаларын тексер.");
    for (const x of all) if (x.sq) add(swap(e, x, op("*", x.a, lit(x.sq))), x.sq === 2 ? "Квадраттау — санды 2-ге көбейту емес, өзін өзіне көбейту." : "Кубқа шығару — санды 3-ке көбейту емес, өзін үш рет көбейту.");
    if (ops.length > 1 && e.o) for (const x of [e.a, e.b]) if (x.o || x.sq) add(x, "Бұл — аралық нәтиже: соңғы амалды орындау қалып қойған сияқты.");
    if (one && e === one && !eq && [one.a, one.b].every((x) => Number.isInteger(x.v) && x.v > 0)) { const v = val(e), A = one.a.v, B = one.b.v;
      if (LV[one.o] === 1) for (const k of [10, 100, 1000]) if (v > k) for (const s of [1, -1]) add(v + s * k, `Жауабың ${k}-ға ${s > 0 ? "артық" : "кем"}: ${one.o === "+" ? "келесі разрядқа өткен бірлікті" : "үлкен разрядтан алған бірлікті"} тексер.`);
      if (one.o === "*" && A > 2 && B > 2) for (const [k, z] of [[A, B], [B, A]]) if (z < 100) for (const s of [1, -1]) add(v + s * k, `Көбейтуді тексер: бір ${fmt(k)} ${s > 0 ? "артық" : "кем"} саналған сияқты.`); }
    return out;
  }
  const valueOf = (t) => { const m = /^\s*(?:x\s*=\s*)?(.+?)\s*$/.exec(String(t)); if (!m || /[+*:·]|\d\s*[-−]/.test(m[1])) return NaN; const e = readSum(m[1]); return e && !hasX(e) ? val(e) : NaN; };
  const eqv = (x, y) => Math.abs(x - y) < 1e-7 * Math.max(1, Math.abs(y)), eqr = (x, y) => eqv(x, y) || (!eqv(Math.round(y * 100), y * 100) && Math.abs(x - round2(y)) < 1e-9);
  function slipSum(q, g, a) {
    if (!Number.isFinite(g) || !Number.isFinite(a) || eqr(g, a)) return "";
    const runs = String(q.text).match(/[\dx(\[{−–-](?:[\dx()\[\]{}+−–\-·×⋅*:÷/²³,=]|[ \u00a0])*/g) || [];
    for (let t of runs) {
      t = t.replace(/[\s,:=]+$/, "").trim(); if (!/\d/.test(t) || t.length < 2 || t.length > 220) continue;
      const side = t.split("="); let e = null, eq = false;
      if (side.length === 1 && !/x/.test(t)) e = readSum(t); else if (side.length === 2 && /x/.test(t)) { const l = readSum(side[0]), r = readSum(side[1]); if (l && r) { e = solve(l, r); eq = true; } }
      if (!e || !e.o && !e.sq && !e.neg1 || !eqr(val(e), a) && !eqv(val(e), a)) continue;
      const m = mistakesOf(e, eq).find(([v]) => eqr(g, v) && !eqr(v, a)); if (m) return m[1];
    }
    return "";
  }
  // a question told in words: is the answer simply two of its numbers put together, or a number copied from the text?
  const permN = (n, k) => { let r = 1; for (let i = 0; i < k; i++) r *= n - i; return r; }, gcd2 = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };
  function classic(T, nums, g, a) { // well-known mix-ups; both the right answer and the wrong one must fit exactly
    const V = nums.map((x) => x.v), has = (re) => re.test(T), pc = [...T.matchAll(/(\d+(?:,\d+)?)\s?%/g)].map((m) => Number(m[1].replace(",", "."))), rest = V.filter((v) => !pc.includes(v));
    if (V.length <= 3 && V.every((v) => Number.isInteger(v) && v > 1)) { const G = V.reduce(gcd2), L = V.reduce((x, y) => (x * y) / gcd2(x, y)), P = V.reduce((x, y) => x * y);
      if (a === L && g === G && L !== P) return "Ең үлкен ортақ бөлгішті тапқан сияқтысың, ал бұл жерде ең кіші ортақ еселік керек.";
      if (a === G && G > 1 && g === L) return "Ең кіші ортақ еселікті тапқан сияқтысың, ал бұл жерде ең үлкен ортақ бөлгіш керек.";
      if (a === L && g === P) return "Сандарды жай ғана көбейткен сияқтысың: бұл ортақ еселік, бірақ ең кішісі емес."; }
    if (has(/неше (?:түрлі )?(?:тәсіл|жол|әдіс|нұсқа|сан|сөз)|қанша (?:түрлі )?(?:тәсіл|жол|әдіс|нұсқа)/i)) for (const n of V) for (const k of V) if (Number.isInteger(n) && Number.isInteger(k) && n <= 40 && k >= 2 && k <= 8 && n > k) {
      const A = permN(n, k), C = A / permN(k, k), R = n ** k;
      if (a === C && g === A) return "Мұнда таңдау реті маңызды емес: бірдей топтар бірнеше рет саналып кеткен."; if (a === A && g === C) return "Мұнда таңдау реті маңызды: бір топтың ішіндегі орын ауыстырулар да бөлек саналады.";
      if (a === A && g === R) return "Мұнда қайталауға болмайды: әр келесі таңдауда бір нұсқа азаяды."; if (a === R && g === A) return "Мұнда қайталауға болады: әр таңдауда нұсқа саны өзгермейді."; if (a === R && g === k ** n) return "Дәреженің негізі мен көрсеткіші ауысып кеткен: әр таңдауда неше нұсқа бар екенін қайта қара."; }
    for (const x of V) for (const y of V) if (x !== y) {
      if (has(/аудан/i) && !has(/периметр/i) && eqv(a, x * y) && eqv(g, 2 * (x + y))) return "Периметрді тапқан сияқтысың, ал сұрақта аудан керек.";
      if (has(/периметр/i) && !has(/аудан/i) && eqv(a, 2 * (x + y))) { if (eqv(g, x * y)) return "Ауданды тапқан сияқтысың, ал сұрақта периметр керек."; if (eqv(g, x + y)) return "Екі қабырғасын ғана қосқан сияқтысың: тіктөртбұрышта төрт қабырға бар."; }
      if (has(/орташа жылдамдық/i) && x > y && eqr(g, (x + y) / 2)) return "Орташа жылдамдық — жылдамдықтардың жарты қосындысы емес: бүкіл жолды бүкіл уақытқа бөлеміз."; }
    if (pc.length === 1 && rest.length === 1) { const x = rest[0], p = pc[0] / 100, k = x * p, tag = pc[0] + "%";
      for (const s of [1, -1]) if (eqr(a, x + s * k)) { if (eqr(g, k)) return `Бұл — ${tag}-дың өзі ғана: оны бастапқы шамаға ${s > 0 ? "қосу" : "одан азайту"} қалды.`.replace("шамаға одан", "шамадан"); if (eqr(g, x - s * k)) return s > 0 ? "Мұнда шама артады, ал сен оны кеміткен сияқтысың." : "Мұнда шама кемиді, ал сен оны арттырған сияқтысың."; if (eqr(g, x + s * pc[0])) return "Пайызды санның өзіндей қосып-азайтуға болмайды: алдымен берілген санның пайызын тап."; }
      if (eqr(a, k)) { if (eqr(g, x / p)) return "Мұнда санның пайызын табу керек: көбейтеміз, бөлмейміз."; if (eqr(g, x - k)) return "Бұл — қалған бөлігі. Сұрақта нені табу керегін қайта оқы."; }
      if (eqr(a, x / p) && eqr(g, k)) return "Берілген сан — бүтіннің бөлігі: бүтінді табу үшін оны пайызына бөлеміз."; }
    return "";
  }
  function slipStory(q, g, a) {
    if (!Number.isFinite(g) || !Number.isFinite(a) || eqr(g, a) || !/[а-яәіңғүұқөһ]{3,}[^.?!]*[а-яәіңғүұқөһ]{3,}/i.test(q.text)) return "";
    const raw = String(q.text).replace(/\d+\s*[-–]?\s*(?:сынып|есеп|сурет)/gi, " "); if (/[=√∫²³⁰-⁹ⁿ^⋯…|]|[\d)]\s*[·×*:+−]\s*[\d(−]|−\s*\(?\d|(?<![а-яәіңғүұқөһ])[a-z](?![а-яәіңғүұқөһ])\s*[+−:·<>≤≥]/i.test(raw)) return "";
    const nums = [...new Set((raw.match(/\d*\(\d+\/\d+\)|\d{1,3}(?:[ \u00a0]\d{3})+(?!\d)(?:,\d+)?|\d+(?:,\d+)?/g) || []).map((x) => x.trim()))].map((s) => ({ s, v: valueOf(s) })).filter((x) => x.v > 0);
    if (nums.length < 2 || nums.length > 4) return "";
    const known = classic(raw, nums, g, a); if (known) return known;
    if ((Number.isInteger(g) && Math.abs(g) < 10) || nums.some((x) => eqv(x.v, a))) return "";
    if (nums.some((x) => eqv(x.v, g))) return "Бұл сан есептің шартында берілген, ал табу керегі — басқа шама. Сұрақты қайта оқы.";
    const hit = []; for (const x of nums) for (const y of nums) { if (x === y) continue; if (x.v >= y.v && eqr(g, x.v + y.v)) hit.push(`${x.s} + ${y.s}`); if (x.v > y.v && eqr(g, x.v - y.v)) hit.push(`${x.s} − ${y.s}`); if (x.v >= y.v && x.v !== 1 && y.v !== 1 && eqr(g, x.v * y.v)) hit.push(`${x.s} · ${y.s}`); if (y.v !== 1 && eqr(g, x.v / y.v)) hit.push(`${x.s} : ${y.s}`); }
    return hit.length === 1 ? `Шартын қайта оқы: басқа амал керек немесе тағы бір амал қалып қойған. Сен ${hit[0]} амалын орындаған сияқтысың.` : "";
  }
  // a fraction answer that is right in one part only
  function slipPart(g, a) {
    if (!Number.isFinite(g) || !Number.isFinite(a) || Number.isInteger(a) || Number.isInteger(g) || g * a <= 0 || eqr(g, a) || Math.abs(a) < 1 && Math.abs(g) < 1) return "";
    return eqv(Math.round(g - a), g - a) ? "Бөлшек бөлігі дұрыс, ал бүтін бөлігін қайта тексер." : "";
  }
  const slipValue = (q, g, a) => slipSum(q, g, a) || slipStory(q, g, a) || slipPart(g, a);
  // hints written in the skill file
  function written(q, response) {
    if (q.type === "choice") return (q.msgs && q.msgs[round2(Number(response))]) || "";
    if (q.type === "text") return (q.msgs && Object.prototype.hasOwnProperty.call(q.msgs, response) && q.msgs[response]) || "";
    if (q.type === "number" && q.mistakes) { const m = q.mistakes.find((x) => { const v = parse(response[x.field]), f = q.fields && q.fields[x.field]; return Math.abs(v - x.answer) < tol(x.answer, q.strict) && !(f && Math.abs(v - f.answer) < tol(f.answer, q.strict)); }); return m ? m.msg : ""; }
    return "";
  }
  function correctText(q) {
    if (q.type === "text") return q.answer;
    if (q.type === "choice") return fmt(q.answer) + (q.unit ? (q.unit === "°" ? "" : " ") + q.unit : "");
    if (q.type === "number") return q.fields.map((f) => {
      const val = fmt(f.answer) + (f.unit ? (f.unit === "°" ? "" : " ") + f.unit : "");
      const label = (f.label || "").trim().replace(/\s*:$/, "");
      if (!label) return val;
      return /[\/=]$/.test(label) ? label + " " + val : label + ": " + val; // "1 /" + 30 -> "1 / 30"
    }).join("; ");
    return q.steps.map((s, i) => i + 1 + ") " + s).join(" ");
  }

  const api = { endings, makeQuestion, check, correctText, diagnose, fmt, shuffle };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.SanzholEngine = api;
})(typeof window !== "undefined" ? window : globalThis);
