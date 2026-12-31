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

  const parse = (s) => Number(String(s).trim().replace(",", ".").replace(/\s+/g, ""));
  // response: number -> choice value; string[] -> number fields; string[] of steps -> order
  function check(q, response) {
    if (q.type === "choice") return Math.abs(Number(response) - q.answer) < 1e-9;
    if (q.type === "text") return response === q.answer;
    if (q.type === "number") return q.fields.every((f, i) => Math.abs(parse(response[i]) - f.answer) < tol(f.answer, q.strict));
    if (q.type === "order") return JSON.stringify(response) === JSON.stringify(q.steps);
    return false;
  }
  // a short message about the most likely mistake behind a wrong response, or ""
  function diagnose(q, response) {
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
