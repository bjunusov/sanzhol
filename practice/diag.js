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
const rich = window.SZMath.rich;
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
    return { text: q.text, figure: q.figure, opts: q.options.map((x) => E.fmt(x) + u), key: q.options.findIndex((x) => Math.abs(x - q.answer) < 1e-9) };
  }
  if (q.type === "text") return { text: q.text, figure: q.figure, opts: q.options.slice(), key: q.options.indexOf(q.answer) };
  if (q.type === "number" && q.fields.length === 1) {
    const f = q.fields[0], a = f.answer;
    const wrong = numberOptions(a);
    if (!wrong) return null;
    const u = f.unit ? " " + f.unit : "";
    const label = f.label ? f.label.trim() + " " : "";
    const all = E.shuffle([a, ...wrong]);
    return { text: q.text, figure: q.figure, opts: all.map((x) => label + E.fmt(x) + u), key: all.indexOf(a) };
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

// ---- the tree of skills (same grades > topics > subtopics as the site)
let CUR = null, BYSEC = {}, TT = {};
async function buildTree() {
  let map; [index, CUR, { map }] = await Promise.all(["index.json", "curriculum.json", "curriculum-map.json"].map((f) => loadJSON(SZ.p(f))));
  const meta = {};
  for (const g of index.grades) for (const t of g.topics) for (const s of t.skills) meta[s.id] = s;
  TT = meta; BYSEC = {}; fillNames();
  for (const id in map) (BYSEC[map[id][0]] = BYSEC[map[id][0]] || []).push(meta[id]);
  for (const g of CUR.grades) for (const c of g.chapters) for (const x of c.sections) if (x[2]) BYSEC[x[0]] = x[2].map((i) => meta[i]).filter(Boolean);
  for (const k in BYSEC) BYSEC[k].sort((a, b) => (a.difficulty || 0) - (b.difficulty || 0) || (a.id < b.id ? -1 : 1));
  const row = (s, n) => `<label class="sk"><input type="checkbox" data-sid="${s.id}" data-n="${n}"${ON.has(n) ? " checked" : ""}> <b>${code(s.id)}</b> ${esc(s.title)} <small>${"●".repeat(s.difficulty || 0)}</small></label>`;
  const out = [], late = []; ROWS.length = 0; ON.clear(); WAIT.clear();
  for (const g of CUR.grades) {
    const chs = g.chapters.filter((c) => c.sections.some((x) => (BYSEC[x[0]] || []).length));
    out.push(`<h2>${g.grade}-сынып</h2><div class="row">${/^\d+$/.test(String(g.grade)) && Number(g.grade) > 1 ? `<button type="button" class="dbtn solid" data-entry="${g.grade}">🎯 ${g.grade}-сыныпқа кіру тесті</button>` : ""}<button type="button" class="dbtn solid" data-bulk="g:${g.grade}">▶ ${g.grade}-сыныптың барлық бөлімдеріне тест жасау (әр бөлімге бір тест)</button></div>`);
    for (const c of chs) {
      const n = c.sections.reduce((a, x) => a + (BYSEC[x[0]] || []).length, 0);
      const L = c.sections.filter((x) => (BYSEC[x[0]] || []).length).map((x) => { const from = ROWS.length; ROWS.push(...BYSEC[x[0]]); return [x, from]; });
      late.push({ ids: new Set(L.flatMap(([x]) => BYSEC[x[0]].map((s) => s.id))), html: () => L.map(([x, from]) =>
        `<div class="secbox"><div class="row"><b>${esc(x[1])}</b> <small>(${BYSEC[x[0]].length})</small><button type="button" class="dbtn solid" data-one="s:${x[0]}">▶ Тест жасау</button><button type="button" class="dbtn" data-all="1" data-scope="sec">Белгілеу</button><button type="button" class="dbtn" data-all="0" data-scope="sec">Белгіні алу</button></div>${BYSEC[x[0]].map((s, i) => row(s, from + i)).join("")}</div>`).join("") });
      out.push(`<details data-chapter="${c.id}"><summary>${esc(c.title)} <small>(${n})</small></summary><div class="row"><button type="button" class="dbtn solid" data-one="c:${c.id}">▶ Бүкіл тараудан тест жасау</button><button type="button" class="dbtn" data-all="1">Бәрін белгілеу</button><button type="button" class="dbtn" data-all="0">Белгіні алу</button></div></details>`);
    }
  }
  $("tree").innerHTML = out.join(""); $("tree").querySelectorAll("details").forEach((d, i) => WAIT.set(d, late[i]));
  $("tree").addEventListener("change", (e) => { if (e.target.dataset.n) mark(e.target); updateCount(); });
  $("tree").addEventListener("click", (e) => { const s = e.target.closest("summary"); if (s) fill(s.parentElement); }); $("tree").addEventListener("toggle", (e) => fill(e.target), true);
  $("tree").addEventListener("click", (e) => {
    const ent = e.target.closest("button[data-entry]");
    if (ent) return once(entryTest)(ent.dataset.entry);
    const one = e.target.closest("button[data-one]"), bulk = e.target.closest("button[data-bulk]");
    if (one) return once(oneClick)(one.dataset.one);
    if (bulk) return once(bulkMake)(bulk.dataset.bulk);
    const b = e.target.closest("button[data-all]");
    if (!b) return;
    if (b.dataset.scope !== "sec") fill(b.closest("details"));
    (b.dataset.scope === "sec" ? b.closest(".secbox") : b.closest("details")).querySelectorAll("input[type=checkbox]").forEach((c) => { c.checked = b.dataset.all === "1"; mark(c); });
    updateCount();
  });
  const pre = store.get("sanzhol.diag.preselect", []);
  if (pre.length) {
    ROWS.forEach((s, n) => { if (pre.includes(s.id)) ON.add(n); }); for (const [d, l] of [...WAIT]) if (pre.some((i) => l.ids.has(i))) { fill(d); d.open = true; }
    store.set("sanzhol.diag.preselect", []);
    $("msg").textContent = "Әлсіз дағдылар белгіленді: қажет болса өзгертіңіз де «Тест жасау» батырмасын басыңыз.";
  }
  updateCount();
  const idle = (f) => (window.requestIdleCallback ? requestIdleCallback(f) : setTimeout(f, 50)), step = () => { const [d] = WAIT.keys(); if (d) { fill(d); idle(step); } }; idle(step); // the closed chapters, one by one, so that Ctrl+F finds every skill
}
const fillNames = () => document.querySelectorAll("data[value]").forEach((e) => { e.textContent = (TT[e.value] || {}).title || ""; }); // an answer key opened before the list arrived
// almost 10,000 rows: a chapter is built when it is opened. ROWS[n] = skill of row n in page order, ON = numbers of the chosen rows, WAIT = chapters not built yet
const ROWS = [], ON = new Set(), WAIT = new Map(), mark = (c) => (c.checked ? ON.add(+c.dataset.n) : ON.delete(+c.dataset.n));
function fill(d) { const l = WAIT.get(d); if (l) { WAIT.delete(d); d.insertAdjacentHTML("beforeend", l.html()); } }
const picked = () => [...new Set([...ON].sort((a, b) => a - b).map((n) => ROWS[n]))]; // a skill that stands in two chapters counts once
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
// a full browser store must never look like success: the test would be gone after a reload
function saveTests(L) { try { localStorage.setItem("sanzhol.diag.tests", JSON.stringify(L)); } catch (e) { throw new Error("браузер жады толды, тест сақталмады. Тізімнен ескі тесттерді жойып, қайта көріңіз."); } }
let busy = false; const once = (f) => async (...a) => { if (busy) return; busy = true; try { return await f(...a); } catch (e) { $("msg").textContent = "Қате: " + e.message; } finally { busy = false; } }; // a double click makes one test, not two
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
    const skill = await loadJSON("content/" + c.file);
    const seen = new Set();
    let got = 0;
    for (let tries = 0; tries < 40 && got < per; tries++) {
      const m = makeItem(skill);
      const same = m && m.text + JSON.stringify(m.figure || ""); // same words, different picture = different question
      if (!m || seen.has(same)) continue;
      seen.add(same); got++;
      items.push({ n: items.length + 1, skillId: c.id, text: m.text, figure: m.figure, opts: m.opts, key: LET[m.key] });
    }
    if (got < per) skipped.push(code(c.id));
  }
  if ($("mix").checked) { // Fisher-Yates shuffle, then renumber
    for (let i = items.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [items[i], items[j]] = [items[j], items[i]]; }
    items.forEach((it, i) => { it.n = i + 1; });
  }
  if (!items.length) { $("msg").textContent = "Бұл дағдылардан тест жасалмады (тек реттеу сұрақтары болуы мүмкін)."; return; }
  const t = { id: "T" + Date.now().toString(36), name: $("tname").value.trim() || "Тест", date: new Date().toISOString().slice(0, 10), items };
  saveTests([t, ...tests()]);
  $("msg").textContent = `Дайын: ${items.length} сұрақ.` + (skipped.length ? ` Толық болмаған дағдылар: ${skipped.join(", ")}.` : "");
  renderList();
  $("msg").textContent += " Тізімнен тестті басып, алдын ала қарап шығыңыз.";
  $("list").scrollIntoView();
}
// ---- one click: one question per skill, in the order of the list (easiest first), not shuffled
async function buildOne(list, name) {
  const items = [], skipped = [];
  for (const sk of list) {
    const skill = await loadJSON("content/" + sk.file);
    const m = makeItem(skill);
    if (!m) { skipped.push(code(sk.id)); continue; }
    items.push({ n: items.length + 1, skillId: sk.id, text: m.text, figure: m.figure, opts: m.opts, key: LET[m.key] });
  }
  const made = [], PART = 75, parts = Math.ceil(items.length / PART); // our own answer sheet holds 75
  for (let p = 0; p < parts; p++) {
    const part = items.slice(p * PART, (p + 1) * PART).map((it, i) => ({ ...it, n: i + 1 }));
    made.push({ id: "T" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: name + (parts > 1 ? ` (${p + 1}/${parts})` : ""), date: new Date().toISOString().slice(0, 10), items: part });
  }
  return { made, skipped };
}
function scopeOf(spec) { // "s:<section id>" or "c:<chapter id>" -> { name, list }
  const [kind, id] = spec.split(":");
  for (const g of CUR.grades) for (const c of g.chapters) {
    if (kind === "c" && c.id === id) return { name: `${g.grade}-сынып · ${c.title}`, list: c.sections.flatMap((x) => BYSEC[x[0]] || []) };
    if (kind === "s") { const x = c.sections.find((q) => q[0] === id); if (x) return { name: `${g.grade}-сынып · ${c.title} · ${x[1]}`, list: BYSEC[id] || [] }; }
  }
  return { name: "Тест", list: [] };
}
async function oneClick(spec) {
  const { name, list } = scopeOf(spec);
  if (!list.length) { $("msg").textContent = "Мұнда дағды жоқ."; return; }
  $("msg").textContent = "Жасалып жатыр…";
  const { made, skipped } = await buildOne(list, name);
  saveTests([...made, ...tests()]);
  renderList();
  $("msg").textContent = `Дайын: «${name}» — ${made.reduce((a, t) => a + t.items.length, 0)} сұрақ (әр дағдыдан біреу, реті сақталды).` + (skipped.length ? ` Жасалмаған дағдылар: ${skipped.join(", ")}.` : "") + " Төмендегі «Сақталған тесттер» тізімінен ашыңыз.";
  $("list").scrollIntoView();
}
// ---- entry test for a new grade: the key (middle-difficulty) skills of the PREVIOUS grade, a few per chapter, one question each
const ENTRY_MAX = 40;
function entryList(grade) {
  const prev = CUR.grades.find((x) => String(x.grade) === String(Number(grade) - 1));
  if (!prev) return null;
  const pool = []; // [chapter order, skill], two per chapter from different sections, difficulty nearest to 3 (key skills)
  for (const c of prev.chapters) {
    const picks = [];
    for (const x of c.sections) {
      const sk = (BYSEC[x[0]] || []).slice().sort((p, q) => Math.abs((p.difficulty || 3) - 3) - Math.abs((q.difficulty || 3) - 3) || (p.id < q.id ? -1 : 1))[0];
      if (sk) picks.push(sk);
    }
    picks.sort(() => Math.random() - 0.5);
    picks.slice(0, 2).forEach((s) => pool.push(s));
  }
  if (pool.length > ENTRY_MAX) { // keep an even spread over the chapters
    const step = pool.length / ENTRY_MAX; return Array.from({ length: ENTRY_MAX }, (_, i) => pool[Math.floor(i * step)]);
  }
  return pool;
}
async function entryTest(grade) {
  const list = entryList(grade);
  if (!list || !list.length) { $("msg").textContent = "Алдыңғы сынып дағдылары жоқ."; return; }
  $("msg").textContent = "Жасалып жатыр…";
  const { made, skipped } = await buildOne(list, `Кіру тесті · ${grade}-сыныпқа келгендер (${Number(grade) - 1}-сынып негізгі дағдылары)`);
  saveTests([...made, ...tests()]);
  renderList();
  $("msg").textContent = `Дайын: кіру тесті — ${made.reduce((a, t) => a + t.items.length, 0)} сұрақ, әр тараудан 1–2 негізгі дағды.` + (skipped.length ? ` Жасалмаған: ${skipped.join(", ")}.` : "") + " Бұлтқа жариялап, оқушыларға кодын беріңіз: нәтиже «Бұлттағы тесттер» бетінде.";
  $("list").scrollIntoView();
}
async function bulkMake(spec) {
  const grade = spec.slice(spec.indexOf(":") + 1), g = CUR.grades.find((x) => String(x.grade) === grade);
  const secs = g.chapters.flatMap((c) => c.sections.filter((x) => (BYSEC[x[0]] || []).length).map((x) => "s:" + x[0]));
  if (!confirm(`${grade}-сынып: ${secs.length} тест жасалады. Жалғастырамыз ба?`)) return;
  let all = [], n = 0;
  for (const sp of secs) {
    $("msg").textContent = `Жасалып жатыр… ${++n}/${secs.length}`;
    const { name, list } = scopeOf(sp);
    all = all.concat((await buildOne(list, name)).made);
  }
  saveTests([...all, ...tests()]);
  renderList();
  $("msg").textContent = `Дайын: ${all.length} тест (${all.reduce((a, t) => a + t.items.length, 0)} сұрақ). «Сақталған тесттер» тізімінде.`;
  $("list").scrollIntoView();
}
function show(t) {
  const q = t.items.map((it) => `<div class="qi"><b>${it.n}.</b> <small class="sc">[${code(it.skillId)}]</small> ${rich(it.text)}${window.SanzholFigure.svg(it.figure)}${it.opts.map((o, i) => `<span class="o">${LET[i]}) ${rich(o)}</span>`).join("")}</div>`).join("");
  const key = `<table class="key"><tr><th>№</th><th>Жауап</th><th>Код</th><th>Дағды</th></tr>${t.items.map((it) => `<tr><td>${it.n}</td><td><b>${it.key}</b></td><td>${code(it.skillId)}</td><td style="text-align:left"><data value="${esc(it.skillId)}">${esc((TT[it.skillId] || {}).title || "")}</data></td></tr>`).join("")}</table>`;
  $("sheet").innerHTML = `<div class="noprint row"><button class="dbtn" id="close">✕ Жабу</button><button class="dbtn solid" id="ptest">Тестті PDF-ке сақтау</button><button class="dbtn" id="pkey">Кілтті PDF-ке сақтау</button><button class="dbtn" id="csv">Кілт (CSV)</button><button class="dbtn" id="json">Тестті сақтау (JSON)</button><label class="sub"><input type="checkbox" id="showcode" checked> Сұрақ жанында дағды кодын көрсету</label></div>
  <p class="sub noprint">PDF: ашылған терезеде «Принтер» орнына «PDF ретінде сақтау» (Save as PDF) таңдаңыз.</p>
  <div id="testView"><div class="head"><span>Санжол · ${esc(t.name)} · ${t.date} · №${t.id}</span><span>Аты-жөні: ____________________</span></div><div class="qs">${q}</div></div>
  <div id="keyView"><h1>Кілт: ${esc(t.name)} · ${t.date} · №${t.id}</h1>${key}</div>`;
  $("showcode").onchange = () => { $("sheet").classList.toggle("nocode", !$("showcode").checked); };
  $("sheet").classList.remove("nocode");
  // The document title becomes the suggested PDF file name.
  const toPdf = (mode, name) => { const old = document.title; document.title = name; document.body.dataset.mode = mode; window.print(); document.body.dataset.mode = "test"; document.title = old; };
  $("ptest").onclick = () => toPdf("test", `${t.name} - тест`);
  $("pkey").onclick = async () => { await TREE; toPdf("key", `${t.name} - кілт`); }; // the names of the skills are in the key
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
  $("list").innerHTML = L.length ? L.map((t) => `<div class="card" style="cursor:pointer"><b>${esc(t.name)}</b><span>${t.date} · ${t.items.length} сұрақ · №${t.id}</span><div class="row"><button class="dbtn" data-open="${t.id}">Ашу</button><button class="dbtn solid" data-link="${t.id}">🔗 Онлайн сілтеме</button><button class="dbtn solid" data-cloud="${t.id}">☁️ Бұлтқа жариялау</button><button class="dbtn" data-retest="${t.id}">🔁 Қайта тест</button><button class="dbtn" data-del="${t.id}">Жою</button></div></div>`).join("") : '<p class="sub">Әзірге тест жоқ.</p>';
}
// ---- online test link: the test (without answers) is packed into the link itself; no server needed
const b64u = (u8) => btoa(String.fromCharCode(...u8)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function packTest(t) {
  const o = { v: 1, i: t.id, n: t.name, d: t.date, q: t.items.map((it) => (it.figure ? [it.text, it.opts, it.figure] : [it.text, it.opts])) };
  const r = new Response(new Blob([new TextEncoder().encode(JSON.stringify(o))]).stream().pipeThrough(new CompressionStream("deflate-raw")));
  return b64u(new Uint8Array(await r.arrayBuffer()));
}
// ---- cloud test: questions + answer key go to the school database; logged-in students answer at test.html#c=<code>, the database grades it
// retest: the same skills (same number of questions per skill, same order), brand-new questions; compare the two on growth.html
async function retest(t) {
  $("msg").textContent = "Қайта тест жасалып жатыр…"; await TREE;
  const items = [], skipped = [], cache = {};
  for (const it of t.items) {
    const meta = TT[it.skillId]; if (!meta) { skipped.push(code(it.skillId)); continue; }
    const skill = (cache[it.skillId] ||= await loadJSON("content/" + meta.file));
    let m = null; for (let k = 0; k < 40 && !m; k++) { const c = makeItem(skill); if (c && !items.some((x) => x.skillId === it.skillId && x.text === c.text && JSON.stringify(x.figure || "") === JSON.stringify(c.figure || ""))) m = c; }
    if (!m) { skipped.push(code(it.skillId)); continue; }
    items.push({ n: items.length + 1, skillId: it.skillId, text: m.text, figure: m.figure, opts: m.opts, key: LET[m.key] });
  }
  if (!items.length) { $("msg").textContent = "Қайта тест жасалмады."; return; }
  const nt = { id: "T" + Date.now().toString(36), name: "Қайталау · " + t.name.replace(/^Қайталау · /, ""), date: new Date().toISOString().slice(0, 10), items };
  saveTests([nt, ...tests()]); renderList();
  $("msg").textContent = `Дайын: «${nt.name}» — ${items.length} сұрақ, сол дағдылар, жаңа есептер.` + (skipped.length ? ` Жасалмаған: ${skipped.join(", ")}.` : "") + " Бұлтқа жариялап, оқушыларға беріңіз; өсуді «Өсу» бетінде көресіз.";
  $("list").scrollIntoView();
}
async function publishCloud(t) {
  const note = (h) => { let box = document.getElementById("linkbox"); if (!box) { box = document.createElement("div"); box.id = "linkbox"; box.style.cssText = "position:fixed;inset:0;background:rgba(20,40,80,.45);z-index:80;display:flex;align-items:center;justify-content:center;padding:14px"; document.body.appendChild(box); } box.innerHTML = `<div style="background:#fff;border-radius:14px;padding:16px;max-width:560px;width:100%">${h}<div class="row"><button class="dbtn" id="lkx">Жабу</button></div></div>`; $("lkx").onclick = () => box.remove(); return box; };
  if (!window.AuthAPI || !AuthAPI.ok || !AuthAPI.signedIn()) { note(`<h2 style="margin-top:0">Алдымен кіріңіз</h2><p class="sub">Бұлтқа жариялау үшін «🔑 Кабинет» бетінде мұғалім ретінде кіріңіз.</p>`); return; }
  let code = store.get("sanzhol.diag.cloud", {})[t.id], old = !!code; const payload = { v: 1, i: t.id, n: t.name, d: t.date, q: t.items.map((it) => [it.text, it.opts, it.figure || null, it.skillId]) };
  if (old) { try { old = (await AuthAPI.rpc("acct_test_list")).some((x) => x.code === code); } catch (e) {} } // this very test is in the cloud already: the same code again, so the results stay together
  if (!old) try { code = await AuthAPI.rpc("acct_test_publish", { p_title: t.name, p_payload: payload, p_key: t.items.map((it) => it.key).join(""), p_skills: t.items.map((it) => it.skillId) }); }
  catch (e) { note(`<h2 style="margin-top:0">Қате</h2><p class="sub">${esc(e.message)}. Интернетті тексеріп, қайта көріңіз.</p>`); return; }
  if (!old) store.set("sanzhol.diag.cloud", { ...store.get("sanzhol.diag.cloud", {}), [t.id]: code });
  const url = new URL("test.html", location.href).href.split("#")[0] + "#c=" + code, msg = `Сәлеметсіздер ме! Санжолда тест: ${t.name}. Карточкаңмен кіріп (${new URL("login.html", location.href).href}), мына сілтемені аш:\n${url}`;
  const box = note(`<h2 style="margin-top:0">☁️ ${old ? "Бұрын жарияланған" : "Жарияланды"}: ${esc(t.name)}</h2><p class="sub">Тест коды: <b style="font-size:20px">${code}</b>. Оқушылар карточкамен кіріп, сілтемені ашады; нәтиже өздігінен «Бұлт тесттері» бетінде көрінеді. Бір оқушы бір рет тапсырады.</p><textarea id="lk" readonly style="width:100%;height:100px;font:13px monospace;box-sizing:border-box">${esc(msg)}</textarea><div class="row"><button class="dbtn solid" id="lkc">Хабарламаны көшіру</button><a class="dbtn" href="cloud-tests.html">📊 Нәтижелер</a></div><p class="sub" id="lkm"></p>`);
  $("lkc").onclick = async () => { $("lk").select(); try { await navigator.clipboard.writeText(msg); } catch { document.execCommand("copy"); } $("lkm").textContent = "Көшірілді ✔"; };
}
async function showLink(t) {
  const url = new URL("test.html", location.href).href.split("#")[0] + "#t=" + (await packTest(t));
  let box = document.getElementById("linkbox");
  if (!box) { box = document.createElement("div"); box.id = "linkbox"; box.style.cssText = "position:fixed;inset:0;background:rgba(20,40,80,.45);z-index:80;display:flex;align-items:center;justify-content:center;padding:14px"; document.body.appendChild(box); }
  box.innerHTML = `<div style="background:#fff;border-radius:14px;padding:16px;max-width:560px;width:100%"><h2 style="margin-top:0">Онлайн сілтеме: ${esc(t.name)}</h2>
    <p class="sub">Осы сілтемені оқушыларға жіберіңіз (WhatsApp, Telegram). Олар тестті телефонда тапсырады және сізге код жібереді. Кодтарды «Нәтижелер» бетіне қоясыз. Жауап кілті сілтемеде жоқ — сізде ғана.</p>
    <textarea id="lk" readonly style="width:100%;height:90px;font:12px monospace;box-sizing:border-box">${esc(url)}</textarea>
    <div class="row"><button class="dbtn solid" id="lkc">Сілтемені көшіру</button><a class="dbtn" id="lko" target="_blank" href="${esc(url)}">Өзім ашып көру</a><button class="dbtn" id="lkx">Жабу</button></div>
    <p class="sub" id="lkm">Сілтеме ұзындығы: ${url.length} таңба.${url.length > 4000 ? " Ұзын сілтеме: кейбір мессенджерлерде қиып тастауы мүмкін — тестті қысқартыңыз." : ""}</p></div>`;
  $("lkc").onclick = async () => { $("lk").select(); try { await navigator.clipboard.writeText(url); } catch { document.execCommand("copy"); } $("lkm").textContent = "Көшірілді ✔"; };
  $("lkx").onclick = () => box.remove();
}
$("list").addEventListener("click", (e) => {
  const rt = e.target.closest("[data-retest]"); if (rt) { e.stopPropagation(); return once(retest)(tests().find((t) => t.id === rt.dataset.retest)); }
  const cl = e.target.closest("[data-cloud]"); if (cl) { e.stopPropagation(); return once(publishCloud)(tests().find((t) => t.id === cl.dataset.cloud)); }
  const lk = e.target.closest("[data-link]"); if (lk) { e.stopPropagation(); return showLink(tests().find((t) => t.id === lk.dataset.link)); }
  const o = e.target.closest("[data-open]"), d = e.target.closest("[data-del]");
  const c = e.target.closest(".card");
  if (c && !d && !o && !e.target.closest("button")) { const b = c.querySelector("[data-open]"); if (b) return show(tests().find((t) => t.id === b.dataset.open)); }
  if (o) show(tests().find((t) => t.id === o.dataset.open));
  if (d && confirm("Бұл тестті жою керек пе?")) { store.set("sanzhol.diag.tests", tests().filter((t) => t.id !== d.dataset.del)); renderList(); }
});
$("make").addEventListener("click", once(makeTest));
const TREE = buildTree().catch((e) => { $("tree").textContent = "Қате: " + e.message; });
renderList();
