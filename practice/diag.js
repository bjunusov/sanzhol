// Санжол diagnostics, part 1: choose skills -> printable multiple-choice test (A-E) + answer key.
// Students answer on ZipGrade sheets; the ZipGrade CSV import and the charts come next.
// Everything is stored in this browser only (localStorage); names of students never go to the repository.
const E = window.SanzholEngine;
const $ = (id) => document.getElementById(id);
const store = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const frac = (n, d) => `<span class="fr"><span>${n}</span><span>${d}</span></span>`;
const rich = (t) => String(esc(t))
  .replace(/(\d+) ?\((\d+)\/(\d+)\)/g, (m, w, n, d) => `<span class="mx">${w}</span>${frac(n, d)}`)
  .replace(/\((\d+)\/(\d+)\)/g, (m, n, d) => frac(n, d))
  .replace(/(?<![\d\/])(\d+) (\d+)\/(\d+)(?![\d\/])/g, (m, w, n, d) => `<span class="mx">${w}</span>${frac(n, d)}`)
  .replace(/(?<![\d\/])(\d+)\/(\d+)(?![\d\/])/g, (m, n, d) => frac(n, d));
const code = (id) => id.replace("-", ".").toUpperCase();
const LET = "ABCDE";
const MAX_Q = 100; // one ZipGrade sheet holds up to 100 questions

let index = null;
const skillCache = {};
async function loadJSON(path) {
  const r = await fetch(path + "?v=" + (window.SANZHOL_V || ""));
  if (!r.ok) throw new Error(path + " (" + r.status + ")");
  return r.json();
}

// ---- turn one generated question into A-E options (order questions are skipped)
function numberOptions(a) {
  const isInt = Number.isInteger(a);
  const cand = [a + 1, a - 1, a + 2, a - 2, a * 2, a / 2, a * 10, a / 10, a + 10, a - 10, a + 5, a - 5, a * 3, a / 3, a + 0.5, a - 0.5];
  const seen = new Set([E.fmt(a)]);
  const wrong = [];
  for (const c of E.shuffle(cand)) {
    const v = Math.round(c * 100) / 100;
    if (!(v > 0) || !Number.isFinite(v) || (isInt && !Number.isInteger(v))) continue;
    const f = E.fmt(v);
    if (seen.has(f)) continue;
    seen.add(f); wrong.push(v);
    if (wrong.length === 4) break;
  }
  return wrong.length === 4 ? wrong : null;
}
function toMC(q) {
  if (q.type === "choice") {
    const u = q.unit ? " " + q.unit : "";
    return { text: q.text, opts: q.options.map((x) => E.fmt(x) + u), key: q.options.findIndex((x) => Math.abs(x - q.answer) < 1e-9) };
  }
  if (q.type === "text") return { text: q.text, opts: q.options.slice(), key: q.options.indexOf(q.answer) };
  if (q.type === "number" && q.fields.length === 1) {
    const f = q.fields[0], a = f.answer;
    const wrong = numberOptions(a);
    if (!wrong) return null;
    const u = f.unit ? " " + f.unit : "";
    const label = f.label ? f.label.trim() + " " : "";
    const all = E.shuffle([a, ...wrong]);
    return { text: q.text, opts: all.map((x) => label + E.fmt(x) + u), key: all.indexOf(a) };
  }
  return null;
}
function makeItem(skill) {
  for (let i = 0; i < 80; i++) {
    const m = toMC(E.makeQuestion(skill));
    if (m && m.key >= 0 && m.opts.length >= 2 && m.opts.length <= 5 && new Set(m.opts).size === m.opts.length) return m;
  }
  return null;
}

// ---- the tree of skills
async function buildTree() {
  index = await loadJSON("content/index.json");
  const out = [];
  for (const g of index.grades) {
    out.push(`<h2>${g.grade}-сынып (уақытша)</h2>`);
    for (const t of g.topics) {
      const rows = t.skills.map((s) => `<label class="sk"><input type="checkbox" data-sid="${s.id}" data-file="${esc(s.file)}"> <b>${code(s.id)}</b> ${esc(s.title)} <small>${"●".repeat(s.difficulty || 0)}</small></label>`).join("");
      out.push(`<details><summary>${esc(t.title)} <small>(${t.skills.length})</small></summary><div class="row"><button type="button" class="dbtn" data-all="1">Бәрін белгілеу</button><button type="button" class="dbtn" data-all="0">Белгіні алу</button></div>${rows}</details>`);
    }
  }
  $("tree").innerHTML = out.join("");
  $("tree").addEventListener("change", updateCount);
  $("tree").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-all]");
    if (!b) return;
    b.closest("details").querySelectorAll("input[type=checkbox]").forEach((c) => { c.checked = b.dataset.all === "1"; });
    updateCount();
  });
  const pre = store.get("sanzhol.diag.preselect", []);
  if (pre.length) {
    document.querySelectorAll("#tree input[type=checkbox]").forEach((c) => { if (pre.includes(c.dataset.sid)) { c.checked = true; c.closest("details").open = true; } });
    store.set("sanzhol.diag.preselect", []);
    $("msg").textContent = "Әлсіз дағдылар белгіленді: қажет болса өзгертіңіз де «Тест жасау» батырмасын басыңыз.";
  }
  updateCount();
}
const picked = () => [...document.querySelectorAll("#tree input[type=checkbox]:checked")];
function updateCount() {
  const per = Math.max(1, Math.min(5, Number($("per").value) || 1));
  const tot = Number($("total").value) || 0;
  const n = tot || picked().length * per;
  $("count").textContent = `Таңдалған дағды: ${picked().length} · сұрақ: ${n}` + (n > MAX_Q ? ` — ZipGrade парағына ең көбі ${MAX_Q} сұрақ сияды` : "");
}
$("per").addEventListener("input", updateCount);
$("total").addEventListener("input", updateCount);

// ---- make, save, show
function tests() { return store.get("sanzhol.diag.tests", []); }
async function makeTest() {
  const per = Math.max(1, Math.min(5, Number($("per").value) || 1));
  const sel = picked();
  if (!sel.length) { $("msg").textContent = "Алдымен дағдыларды таңдаңыз."; return; }
  const total = Math.floor(Number($("total").value) || 0);
  const want = total || sel.length * per;
  if (want > MAX_Q) { $("msg").textContent = `Тым көп сұрақ (${want}). Ең көбі ${MAX_Q}.`; return; }
  // quota per skill: equal share, the remainder goes to randomly chosen skills
  const quota = sel.map(() => (total ? Math.floor(total / sel.length) : per));
  if (total) { const idx = sel.map((_, i) => i).sort(() => Math.random() - 0.5); const rem = total % sel.length; for (let k = 0; k < rem; k++) quota[idx[k]]++; }
  $("msg").textContent = "Жасалып жатыр…";
  const items = [], skipped = [];
  for (const [ci, c] of sel.entries()) {
    const per = quota[ci];
    if (!per) continue;
    const skill = await loadJSON("content/" + c.dataset.file);
    const seen = new Set();
    let got = 0;
    for (let tries = 0; tries < 40 && got < per; tries++) {
      const m = makeItem(skill);
      if (!m || seen.has(m.text)) continue;
      seen.add(m.text); got++;
      items.push({ n: items.length + 1, skillId: c.dataset.sid, text: m.text, opts: m.opts, key: LET[m.key] });
    }
    if (got < per) skipped.push(code(c.dataset.sid));
  }
  if ($("mix").checked) { // Fisher-Yates shuffle, then renumber
    for (let i = items.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [items[i], items[j]] = [items[j], items[i]]; }
    items.forEach((it, i) => { it.n = i + 1; });
  }
  if (!items.length) { $("msg").textContent = "Бұл дағдылардан тест жасалмады (тек реттеу сұрақтары болуы мүмкін)."; return; }
  const t = { id: "T" + Date.now().toString(36), name: $("tname").value.trim() || "Тест", date: new Date().toISOString().slice(0, 10), items };
  store.set("sanzhol.diag.tests", [t, ...tests()]);
  $("msg").textContent = `Дайын: ${items.length} сұрақ.` + (skipped.length ? ` Толық болмаған дағдылар: ${skipped.join(", ")}.` : "");
  renderList();
  $("msg").textContent += " Тізімнен тестті басып, алдын ала қарап шығыңыз.";
  $("list").scrollIntoView();
}
function show(t) {
  const q = t.items.map((it) => `<div class="qi"><b>${it.n}.</b> ${rich(it.text)}${it.opts.map((o, i) => `<span class="o">${LET[i]}) ${rich(o)}</span>`).join("")}</div>`).join("");
  const key = `<table class="key"><tr><th>№</th><th>Жауап</th><th>Дағды</th></tr>${t.items.map((it) => `<tr><td>${it.n}</td><td><b>${it.key}</b></td><td>${code(it.skillId)}</td></tr>`).join("")}</table>`;
  $("sheet").innerHTML = `<div class="noprint row"><button class="dbtn" id="close">✕ Жабу</button><button class="dbtn solid" id="ptest">Тестті PDF-ке сақтау</button><button class="dbtn" id="pkey">Кілтті PDF-ке сақтау</button><button class="dbtn" id="csv">Кілт (CSV)</button><button class="dbtn" id="json">Тестті сақтау (JSON)</button></div>
  <p class="sub noprint">PDF: ашылған терезеде «Принтер» орнына «PDF ретінде сақтау» (Save as PDF) таңдаңыз.</p>
  <div id="testView"><div class="head"><span>Санжол · ${esc(t.name)} · ${t.date} · №${t.id}</span><span>Аты-жөні: ____________________</span></div><div class="qs">${q}</div></div>
  <div id="keyView"><h1>Кілт: ${esc(t.name)} · ${t.date} · №${t.id}</h1>${key}</div>`;
  // The document title becomes the suggested PDF file name.
  const toPdf = (mode, name) => { const old = document.title; document.title = name; document.body.dataset.mode = mode; window.print(); document.body.dataset.mode = "test"; document.title = old; };
  $("ptest").onclick = () => toPdf("test", `${t.name} - тест`);
  $("pkey").onclick = () => toPdf("key", `${t.name} - кілт`);
  $("csv").onclick = () => download(`${t.id}-key.csv`, "n,key,skill\n" + t.items.map((it) => `${it.n},${it.key},${it.skillId}`).join("\n"), "text/csv");
  $("json").onclick = () => download(`${t.id}.json`, JSON.stringify(t, null, 1), "application/json");
  document.body.dataset.mode = "test";
  $("sheet").classList.add("open"); $("sheet").scrollTop = 0;
  $("close").onclick = () => $("sheet").classList.remove("open");
}
function download(name, text, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff" + text], { type: type + ";charset=utf-8" }));
  a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function renderList() {
  const L = tests();
  $("list").innerHTML = L.length ? L.map((t) => `<div class="card" style="cursor:pointer"><b>${esc(t.name)}</b><span>${t.date} · ${t.items.length} сұрақ · №${t.id}</span><div class="row"><button class="dbtn" data-open="${t.id}">Ашу</button><button class="dbtn" data-del="${t.id}">Жою</button></div></div>`).join("") : '<p class="sub">Әзірге тест жоқ.</p>';
}
$("list").addEventListener("click", (e) => {
  const o = e.target.closest("[data-open]"), d = e.target.closest("[data-del]");
  const c = e.target.closest(".card");
  if (c && !d && !o) { const b = c.querySelector("[data-open]"); if (b) return show(tests().find((t) => t.id === b.dataset.open)); }
  if (o) show(tests().find((t) => t.id === o.dataset.open));
  if (d && confirm("Бұл тестті жою керек пе?")) { store.set("sanzhol.diag.tests", tests().filter((t) => t.id !== d.dataset.del)); renderList(); }
});
$("make").addEventListener("click", () => makeTest().catch((e) => { $("msg").textContent = "Қате: " + e.message; }));
buildTree().catch((e) => { $("tree").textContent = "Қате: " + e.message; });
renderList();
