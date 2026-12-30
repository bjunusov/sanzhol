// Санжол diagnostics, part 2: import ZipGrade CSV for a saved test -> per-student / per-skill results over many tests -> weak points.
// Data stays in this browser (localStorage). Student names never go to the repository.
const $ = (id) => document.getElementById(id);
const store = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const code = (id) => id.replace("-", ".").toUpperCase();
const tests = () => store.get("sanzhol.diag.tests", []);
const results = () => store.get("sanzhol.diag.results", []); // {testId, group, date, key, name, answers:{n:{l,ok}}}
let titles = {};
// ---- class lists: {group: [names]}; names from ZipGrade, online tests and practice reports are matched to them
const roster = () => store.get("sanzhol.roster", {});
const toks = (s) => String(s).toLowerCase().replace(/ё/g, "е").replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter(Boolean);
function loose(a, b) { const A = toks(a), B = toks(b); if (!A.length || !B.length) return false; const [sm, lg] = A.length <= B.length ? [A, B] : [B, A]; return sm.every((t) => lg.includes(t)); }
// returns {name, key}: the roster spelling when exactly one roster name fits, so the same child is never counted twice
function who(name, group, fallbackKey) {
  const R = roster(), pool = group && R[group] ? [R[group]] : Object.values(R);
  const hits = [...new Set(pool.flatMap((l) => l.filter((n) => loose(n, name))))];
  return hits.length === 1 ? { name: hits[0], key: hits[0].toLowerCase() } : { name, key: fallbackKey || String(name).trim().toLowerCase() };
}
const given = (n) => String(n).trim().split(/\s+/)[0];
const missingIn = (group, presentNames) => (roster()[group] || []).filter((n) => !presentNames.some((p) => loose(n, p)));

// ---- CSV
function parseCSV(text) {
  text = text.replace(/^\ufeff/, "");
  const first = text.split(/\r?\n/)[0] || "";
  const delim = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ";" : ",";
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === delim) { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") { if (ch === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += ch;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

// ---- column detection (ZipGrade export layout is detected, not assumed)
const FAMILIES = [
  { id: "stu", label: "Оқушы жауаптары (Stu1, Stu2…)", re: /^stu(?:dent)?\s*[_#-]?\s*(\d+)$/i, kind: "letter" },
  { id: "q", label: "Жауаптар (Q1, Q2… / Answer1…)", re: /^(?:q|question|ans|answer)\s*[_#-]?\s*(\d+)$/i, kind: "auto" },
  { id: "pts", label: "Ұпай (EarnPts1…)", re: /^earn(?:ed)?\s*pts?\s*[_#-]?\s*(\d+)$/i, kind: "points" },
  { id: "num", label: "Нөмірлер (1, 2, 3…)", re: /^(\d+)$/, kind: "auto" },
];
function detect(header) {
  const found = [];
  for (const f of FAMILIES) {
    const cols = {};
    header.forEach((h, i) => { const m = h.trim().match(f.re); if (m && cols[+m[1]] === undefined) cols[+m[1]] = i; });
    if (Object.keys(cols).length >= 3) found.push({ ...f, cols });
  }
  const low = header.map((h) => h.trim().toLowerCase());
  const at = (...names) => { for (const n of names) { const i = low.indexOf(n); if (i >= 0) return i; } return -1; };
  return { found, first: at("first name", "firstname", "first"), last: at("last name", "lastname", "last", "surname"), name: at("student name", "name", "student"), id: at("external id", "externalid", "student id", "studentid", "id", "zipgrade id") };
}
function readRows(rows, fam, d, test) {
  const key = Object.fromEntries(test.items.map((it) => [it.n, it.key]));
  const out = [];
  for (const r of rows.slice(1)) {
    const g = (i) => (i >= 0 && r[i] !== undefined ? r[i].trim() : "");
    const name = (g(d.name) || (g(d.first) + " " + g(d.last)).trim());
    const id = g(d.id);
    const answers = {}; let any = false;
    for (const it of test.items) {
      const c = fam.cols[it.n];
      const raw = c === undefined ? "" : g(c);
      if (raw !== "") any = true;
      let ok = false, l = "";
      if (fam.kind === "points") ok = Number(raw.replace(",", ".")) > 0;
      else if (/^[A-Ea-e]$/.test(raw)) { l = raw.toUpperCase(); ok = l === key[it.n]; }
      else if (fam.kind === "auto" && (raw === "1" || raw === "0")) ok = raw === "1";
      else l = raw;
      answers[it.n] = { l, ok };
    }
    if (!name && !id) continue;
    if (!any) continue;
    out.push({ key: (id || name).toLowerCase(), name: name || id, answers });
  }
  return out;
}

// ---- import UI
let pending = null; // { rows, header, d }
function refreshTests() {
  const L = tests();
  $("test").innerHTML = L.length ? L.map((t) => `<option value="${t.id}">${esc(t.name)} · ${t.date} · ${t.items.length} сұрақ</option>`).join("") : "<option value=''>Алдымен тест жасаңыз</option>";
}
$("file").addEventListener("change", async () => {
  const fs = [...$("file").files];
  if (!fs.length) return;
  pending = { files: [] };
  for (const f of fs) pending.files.push({ name: f.name, rows: parseCSV(await f.text()) });
  const r0 = pending.files[0].rows;
  const d = detect(r0[0] || []);
  pending.d = d;
  if (!d.found.length) { $("detect").innerHTML = "Сұрақ бағандары табылмады. Файлдың бірінші жолын маған көрсетіңіз."; $("imp").disabled = true; return; }
  pending.fam = d.found[0].id;
  $("detect").innerHTML = `Файл: ${esc(fs.map((f) => f.name).join(", "))} · ${r0.length - 1} жол. Бағандар: <select id="fam">${d.found.map((f) => `<option value="${f.id}">${esc(f.label)} — ${Object.keys(f.cols).length} сұрақ</option>`).join("")}</select> · Аты: ${d.name >= 0 || d.first >= 0 ? "табылды" : "табылмады"} · ID: ${d.id >= 0 ? "табылды" : "жоқ"}`;
  $("fam").onchange = () => { pending.fam = $("fam").value; };
  $("imp").disabled = false;
});
$("imp").addEventListener("click", () => {
  const test = tests().find((t) => t.id === $("test").value);
  if (!test || !pending) { $("imsg").textContent = "Тест пен файлды таңдаңыз."; return; }
  const fam = pending.d.found.find((f) => f.id === pending.fam);
  let all = results(), n = 0, noMatch = 0;
  for (const f of pending.files) {
    const d = detect(f.rows[0]);
    const fm = d.found.find((x) => x.id === pending.fam) || fam;
    for (const s of readRows(f.rows, fm, d, test)) {
      const w = who(s.name, $("grp").value.trim(), s.key);
      all = all.filter((x) => !(x.testId === test.id && x.key === w.key));
      all.push({ testId: test.id, group: $("grp").value.trim(), date: test.date, key: w.key, name: w.name, answers: s.answers });
      n++;
    }
  }
  store.set("sanzhol.diag.results", all);
  setTimeout(bkInfo, 0);
  $("imsg").textContent = `Жүктелді: ${n} оқушы нәтижесі.` + (n === 0 ? " Ештеңе табылмады: бағандар мен аттарды тексеріңіз." : "");
  render();
});

// ---- analysis
const cls = (c, n) => (n === 0 ? "cx" : c / n >= 0.75 ? "c2" : c / n >= 0.5 ? "c1" : "c0");
const cmpSel = new Set(); // students picked for comparison
let chapOf = {}, chapName = {}, diffOf = {}, LAST = null; // skill id -> chapter id; chapter id -> "5-сынып · Title"
const FIL = ["gf", "tf", "cf", "d1", "d2", "sq", "ss", "ks"];
function setOpts(id, opts, all) {
  const el = $(id), old = el.value;
  el.innerHTML = `<option value="*">${all}</option>` + opts.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join("");
  if ([...el.options].some((o) => o.value === old)) el.value = old;
}

// ---- charts (plain SVG/HTML, no libraries)
const PAL = ["#2f7de1", "#e8a317", "#2fa35b", "#c0392b", "#8e44ad", "#16a2b8"];
function chartsHtml(recs, st, names, tot, pct, stu) {
  const groups = [...new Set(recs.map((r) => r.group))].sort();
  for (const k of [...cmpSel]) if (!st[k]) cmpSel.delete(k);
  let mode, series; // series: {id, label, color, of(rec)}
  if (cmpSel.size) { mode = "stu"; series = [...cmpSel].map((k, i) => ({ id: k, label: names[k], color: PAL[i % 6], of: (r) => r.key === k })); }
  else if (groups.length > 1) { mode = "grp"; series = groups.map((g, i) => ({ id: g, label: g, color: PAL[i % 6], of: (r) => r.group === g })); }
  else { mode = "all"; series = [{ id: "*", label: groups[0] || "Барлығы", color: PAL[0], of: () => true }]; }
  const rate = (list) => { const n = list.length; return n ? Math.round((100 * list.filter((x) => x.ok).length) / n) : null; };
  // 1. who is where
  const lv = { r: 0, y: 0, g: 0 };
  for (const k of stu) { const p = tot(st[k]); lv[p >= 0.75 ? "g" : p >= 0.5 ? "y" : "r"]++; }
  const N = stu.length || 1;
  let h = `<h2>Диаграммалар</h2><div class="chartbox"><h3>Оқушылардың деңгейі</h3><div class="dist">${["r", "y", "g"].map((c) => lv[c] ? `<span class="${c}" style="flex:${lv[c]}" title="${lv[c]} оқушы">${lv[c]} · ${Math.round((100 * lv[c]) / N)}%</span>` : "").join("")}</div><p class="legend"><span class="dot r"></span> 50%-дан төмен <span class="dot y"></span> 50–74% <span class="dot g"></span> 75%-дан жоғары</p></div>`;
  // compare picker
  h += `<div class="chartbox"><h3>Салыстыру</h3><p class="sub">${mode === "stu" ? "Таңдалған оқушылар салыстырылып тұр." : mode === "grp" ? "Қазір топтар салыстырылып тұр." : "Бір топ көрсетілген."} Оқушыны басып, оларды бір-бірімен салыстыруға болады (6-ға дейін).</p>
    <div class="chips">${stu.slice().sort((a, b) => String(names[a]).localeCompare(String(names[b]), "kk")).map((k) => `<button type="button" class="chip${cmpSel.has(k) ? " on" : ""}" data-cmp="${esc(k)}">${esc(names[k])}</button>`).join("")}${cmpSel.size ? '<button type="button" class="chip clr" data-cmp="">✕ Таңдауды тазалау</button>' : ""}</div>
    <div class="lgd">${series.map((x) => `<span><i style="background:${x.color}"></i>${esc(x.label)}</span>`).join("")}</div>`;
  // 2. by topic
  const chaps = [...new Set(recs.map((r) => r.chap))];
  chaps.sort((a, b) => rate(recs.filter((r) => r.chap === a)) - rate(recs.filter((r) => r.chap === b)));
  h += `<h3>Тақырыптар бойынша нәтиже</h3>` + chaps.map((c) => {
    const inC = recs.filter((r) => r.chap === c);
    return `<div class="trow"><div class="tl" title="${esc(chapName[c] || "")}">${esc(chapName[c] || "Басқа")}</div><div class="tb">${series.map((x) => { const v = rate(inC.filter(x.of)); return v === null ? "" : `<div class="hb" title="${esc(x.label)}: ${v}%"><i style="width:${v}%;background:${x.color}"></i><b>${v}%</b></div>`; }).join("")}</div></div>`;
  }).join("");
  // 3. over time
  const dates = [...new Set(recs.map((r) => r.date))].sort();
  const W = 640, H = 220, L = 34, B = 26, T = 10, xs = (i) => L + (dates.length < 2 ? (W - L - 12) / 2 : (i * (W - L - 24)) / (dates.length - 1)) + 6, ys = (v) => T + ((100 - v) * (H - T - B)) / 100;
  let svg = `<svg viewBox="0 0 ${W} ${H}" class="line" role="img" aria-label="Күндер бойынша орташа нәтиже">` + [0, 50, 100].map((g) => `<line x1="${L}" x2="${W - 8}" y1="${ys(g)}" y2="${ys(g)}" stroke="#dde5ee"/><text x="${L - 6}" y="${ys(g) + 4}" text-anchor="end" font-size="11" fill="#789">${g}%</text>`).join("");
  dates.forEach((d, i) => { svg += `<text x="${xs(i)}" y="${H - 8}" text-anchor="middle" font-size="11" fill="#789">${esc(d.slice(5))}</text>`; });
  for (const x of series) {
    const pts = dates.map((d, i) => [xs(i), rate(recs.filter((r) => r.date === d && x.of(r))), d]).filter((q) => q[1] !== null);
    if (pts.length > 1) svg += `<polyline fill="none" stroke="${x.color}" stroke-width="2.5" points="${pts.map((q) => q[0] + "," + ys(q[1])).join(" ")}"/>`;
    svg += pts.map((q) => `<circle cx="${q[0]}" cy="${ys(q[1])}" r="4.5" fill="${x.color}"><title>${esc(x.label)} · ${q[2]}: ${q[1]}%</title></circle>`).join("");
  }
  h += `<h3>Күндер бойынша өзгеріс</h3>${svg}</svg></div>`;
  return h;
}

// ---- student page: everything about one student, printable
function openStudent(key) {
  const R = results().filter((r) => r.key === key), T = Object.fromEntries(tests().map((t) => [t.id, t]));
  if (!R.length) return;
  const name = R[0].name, groups = [...new Set(R.map((r) => r.group || "(топсыз)"))];
  const pct = (c, n) => (n ? Math.round((100 * c) / n) : 0), tone = (p) => (p >= 75 ? "g" : p >= 50 ? "y" : "r");
  const bar = (p) => `<span class="pbar ${tone(p)}"><i style="width:${p}%"></i></span><b class="pv">${p}%</b>`;
  const multi = R.length > 1, ref = (t, n) => (multi ? `${t.name}: ` : "") + "№" + n;
  const sk = {}, per = {}, tl = []; // sk[skill] = {c,n,bad[]}, per[chapter] = {c,n}
  for (const r of R.slice().sort((a, b) => (a.date < b.date ? -1 : 1))) {
    const t = T[r.testId]; if (!t) continue;
    let c = 0, n = 0;
    for (const it of t.items) {
      const a = r.answers[it.n]; if (!a) continue;
      n++; if (a.ok) c++;
      const K = (sk[it.skillId] ||= { c: 0, n: 0, bad: [] }); K.n++; if (a.ok) K.c++; else K.bad.push(ref(t, it.n));
      const ch = chapOf[it.skillId] || "?", P = (per[ch] ||= { c: 0, n: 0 }); P.n++; if (a.ok) P.c++;
    }
    tl.push({ date: r.date, name: t.name, p: pct(c, n), c, n });
  }
  // group average per chapter (same groups, all students) for comparison
  const G = {};
  for (const r of results()) { if (!groups.includes(r.group || "(топсыз)")) continue; const t = T[r.testId]; if (!t) continue;
    for (const it of t.items) { const a = r.answers[it.n]; if (!a) continue; const ch = chapOf[it.skillId] || "?", g = (G[ch] ||= { c: 0, n: 0 }); g.n++; if (a.ok) g.c++; } }
  // rank in group
  const byStu = {}; for (const r of results()) { if (!groups.includes(r.group || "(топсыз)")) continue; const t = T[r.testId]; if (!t) continue;
    for (const it of t.items) { const a = r.answers[it.n]; if (!a) continue; const m = (byStu[r.key] ||= { c: 0, n: 0 }); m.n++; if (a.ok) m.c++; } }
  const ranked = Object.keys(byStu).sort((a, b) => byStu[b].c / byStu[b].n - byStu[a].c / byStu[a].n), rank = ranked.indexOf(key) + 1;
  const all = Object.values(sk).reduce((x, v) => ({ c: x.c + v.c, n: x.n + v.n }), { c: 0, n: 0 }), overall = pct(all.c, all.n);
  const weak = Object.keys(sk).filter((x) => sk[x].c / sk[x].n < 0.6).sort((a, b) => sk[a].c / sk[a].n - sk[b].c / sk[b].n);
  const strong = Object.keys(sk).filter((x) => sk[x].c / sk[x].n >= 0.75).length;
  const chaps = Object.keys(per).sort((a, b) => per[a].c / per[a].n - per[b].c / per[b].n);
  const nums = (l) => [...l].sort((x, y) => parseInt(x.split("№")[1]) - parseInt(y.split("№")[1])).join(", ");
  let h = `<div class="noprint row"><button class="dbtn" id="sback">← Артқа</button><button class="dbtn solid" id="sprint">Басып шығару / PDF</button><button class="dbtn" id="snb">📓 Қателер дәптері</button><button class="dbtn" id="sretest">Әлсіз дағдылардан тест жасау</button><button class="dbtn solid" id="spar">👪 Ата-анаға сілтеме</button></div>
  <div class="noprint"><label class="sub">Ата-анаға пікір (міндетті емес)<textarea id="pnote" style="width:100%;height:56px;font:inherit;box-sizing:border-box;border:2px solid #dde5ee;border-radius:10px;padding:6px" placeholder="Мысалы: Жақсы өсіп келеді, үйде күніне 10 минут жаттықсын."></textarea></label></div>
  <h1>${esc(name)}</h1><p class="sub">Топ: ${esc(groups.join(", "))} · ${new Date().toISOString().slice(0, 10)}</p>
  <div class="stats"><div class="stat"><b>${tl.length}</b><span>тест тапсырды</span></div><div class="stat ${overall < 50 ? "bad" : overall >= 75 ? "ok" : ""}"><b>${overall}%</b><span>жалпы дұрыс жауап</span></div>
  <div class="stat"><b>${rank}/${ranked.length}</b><span>топтағы орны</span></div><div class="stat ${weak.length ? "bad" : "ok"}"><b>${weak.length}</b><span>әлсіз дағды · ${strong} мықты</span></div></div>`;
  h += `<h2>Тесттер бойынша</h2>` + tl.map((x) => `<div class="srow"><div class="stitle">${esc(x.date)} · ${esc(x.name)}</div>${bar(x.p)}<span class="cnt">${x.c}/${x.n}</span></div>`).join("");
  h += `<h2>Тақырыптар бойынша (оқушы <span class="dot" style="background:#2f7de1;margin:0 2px"></span> және топ орташасы <span class="dot" style="background:#e8a317;margin:0 2px"></span>)</h2>` + chaps.map((c) => {
    const a = pct(per[c].c, per[c].n), g = G[c] ? pct(G[c].c, G[c].n) : null;
    return `<div class="trow"><div class="tl" title="${esc(chapName[c] || "")}">${esc(chapName[c] || "Басқа")}</div><div class="tb"><div class="hb"><i style="width:${a}%;background:#2f7de1"></i><b>${a}%</b></div>${g === null ? "" : `<div class="hb"><i style="width:${g}%;background:#e8a317"></i><b>${g}%</b></div>`}</div></div>`;
  }).join("");
  h += `<h2>Қайталау керек дағдылар</h2>` + (weak.length ? weak.map((x, i) => `<div class="srow"><span class="no">${i + 1}.</span><div class="stitle"><a href="./#/skill/${x}" target="_blank">${code(x)}</a> ${esc(titles[x] || "")}<div class="qn">Қате жауап берген сұрақ: ${esc(nums(sk[x].bad))}</div></div>${bar(pct(sk[x].c, sk[x].n))}<span class="cnt">${sk[x].c}/${sk[x].n}</span></div>`).join("") : '<p class="okmsg">Әлсіз дағды жоқ 👍</p>');
  $("student").innerHTML = h; $("student").hidden = false; document.body.classList.add("stuview"); scrollTo(0, 0);
  $("sback").onclick = () => { $("student").hidden = true; document.body.classList.remove("stuview"); };
  $("sprint").onclick = () => { const old = document.title; document.title = `${name} - нәтиже`; window.print(); document.title = old; };
  $("spar").onclick = () => parentOne(key);
  $("snb").onclick = () => notebook(key);
  $("sretest").onclick = () => { store.set("sanzhol.diag.preselect", weak.slice(0, 15)); location.href = "diag.html"; };
}

// ---- parent view: a link that holds one student's report (opens parent.html, nothing is stored on a server)
const b64u = (u8) => btoa(String.fromCharCode(...u8)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function packObj(o) {
  const r = new Response(new Blob([new TextEncoder().encode(JSON.stringify(o))]).stream().pipeThrough(new CompressionStream("deflate-raw")));
  return b64u(new Uint8Array(await r.arrayBuffer()));
}
function parentData(key, comment) {
  const all = results(), T = Object.fromEntries(tests().map((t) => [t.id, t])), R = all.filter((r) => r.key === key);
  const groups = [...new Set(R.map((r) => r.group || ""))], pct = (c, n) => (n ? Math.round((100 * c) / n) : 0);
  const sk = {}, per = {}, G = {};
  const walk = (r, fn) => { const t = T[r.testId]; if (t) for (const it of t.items) { const a = r.answers[it.n]; if (a) fn(it, a); } };
  for (const r of R) walk(r, (it, a) => {
    const K = (sk[it.skillId] ||= { c: 0, n: 0 }); K.n++; if (a.ok) K.c++;
    const ch = chapOf[it.skillId] || "?", P = (per[ch] ||= { c: 0, n: 0 }); P.n++; if (a.ok) P.c++;
  });
  for (const r of all) if (groups.includes(r.group || "")) walk(r, (it, a) => { const ch = chapOf[it.skillId] || "?", g = (G[ch] ||= { c: 0, n: 0 }); g.n++; if (a.ok) g.c++; });
  const tot = Object.values(sk).reduce((x, v) => ({ c: x.c + v.c, n: x.n + v.n }), { c: 0, n: 0 });
  const weak = Object.keys(sk).filter((x) => sk[x].c / sk[x].n < 0.6).sort((a, b) => sk[a].c / sk[a].n - sk[b].c / sk[b].n).slice(0, 8);
  return { v: 1, n: R[0].name, g: groups.filter(Boolean).join(", "), d: new Date().toISOString().slice(0, 10), o: pct(tot.c, tot.n),
    s: Object.keys(sk).filter((x) => sk[x].c / sk[x].n >= 0.75).length,
    t: Object.keys(per).sort((a, b) => per[a].c / per[a].n - per[b].c / per[b].n).map((c) => [(chapName[c] || "Басқа"), pct(per[c].c, per[c].n), G[c] ? pct(G[c].c, G[c].n) : null]),
    w: weak.map((x) => [x, (code(x) + " " + (titles[x] || "")).trim(), pct(sk[x].c, sk[x].n)]), c: comment || "",
    u: new URL("./", location.href).href };
}
async function parentLink(key, comment) { return new URL("parent.html", location.href).href.split("#")[0] + "#r=" + (await packObj(parentData(key, comment))); }
function modal(html) {
  let box = $("pmodal");
  if (!box) { box = document.createElement("div"); box.id = "pmodal"; box.style.cssText = "position:fixed;inset:0;background:rgba(20,40,80,.45);z-index:80;display:flex;align-items:flex-start;justify-content:center;padding:14px;overflow:auto"; document.body.appendChild(box); }
  box.innerHTML = `<div style="background:#fff;border-radius:14px;padding:16px;max-width:640px;width:100%;margin:auto">${html}<div class="row"><button class="dbtn" id="pmx">Жабу</button></div></div>`;
  $("pmx").onclick = () => box.remove();
}
async function copyText(t) { try { await navigator.clipboard.writeText(t); } catch { const a = document.createElement("textarea"); a.value = t; document.body.appendChild(a); a.select(); document.execCommand("copy"); a.remove(); } }
async function parentOne(key) {
  const name = results().find((r) => r.key === key).name, note = ($("pnote") || {}).value || "";
  const url = await parentLink(key, note);
  modal(`<h2 style="margin-top:0">Ата-анаға сілтеме: ${esc(name)}</h2><p class="sub">Сілтемені ата-анаға жіберіңіз. Ол ашып, нәтижені көреді және басып шығара алады.</p>
    <textarea readonly id="plk" style="width:100%;height:80px;font:12px monospace;box-sizing:border-box">${esc(url)}</textarea>
    <div class="row"><button class="dbtn solid" id="pcp">Сілтемені көшіру</button><a class="dbtn" target="_blank" href="${esc(url)}">Ашып көру</a><a class="dbtn" target="_blank" href="https://wa.me/?text=${encodeURIComponent("Санжол · " + name + " нәтижесі: " + url)}">WhatsApp</a></div><p class="sub" id="pcm"></p>`);
  $("pcp").onclick = async () => { await copyText(url); $("pcm").textContent = "Көшірілді ✔"; };
}
async function parentAll() {
  const keys = [...document.querySelectorAll("details.stud [data-open]")].map((b) => b.dataset.open);
  if (!keys.length) return;
  const rows = [];
  for (const k of keys) { const url = await parentLink(k, ""), name = results().find((r) => r.key === k).name; rows.push([name, url]); }
  modal(`<h2 style="margin-top:0">Ата-аналарға сілтемелер (${rows.length})</h2><p class="sub">Қазіргі сүзгідегі оқушылар. Әр оқушыға жеке сілтеме: көшіріңіз немесе WhatsApp-пен жіберіңіз. Пікір жазғыңыз келсе — оқушының бетінен жасаңыз.</p>
    ${rows.map(([n, u], i) => `<div class="srow"><div class="stitle">${esc(n)}</div><button class="dbtn" data-cpi="${i}">Көшіру</button><a class="dbtn" target="_blank" href="https://wa.me/?text=${encodeURIComponent("Санжол · " + n + " нәтижесі: " + u)}">WhatsApp</a><a class="dbtn" target="_blank" href="${esc(u)}">Ашу</a></div>`).join("")}`);
  $("pmodal").onclick = async (e) => { const b = e.target.closest("[data-cpi]"); if (b) { await copyText(rows[b.dataset.cpi][1]); b.textContent = "✔"; } };
}


// ---- lesson plan: the weakest skills of the shown group become a ready 45-minute lesson
const richT = (t) => { const fr = (n, d) => `<span class="fr"><span>${n}</span><span>${d}</span></span>`; return esc(t)
  .replace(/(\d+) ?\((\d+)\/(\d+)\)/g, (m, w, n, d) => `<span style="white-space:nowrap"><span class="mx">${w}</span>${fr(n, d)}</span>`).replace(/\((\d+)\/(\d+)\)/g, (m, n, d) => fr(n, d))
  .replace(/(?<![\d\/])(\d+) (\d+)\/(\d+)(?![\d\/])/g, (m, w, n, d) => `<span style="white-space:nowrap"><span class="mx">${w}</span>${fr(n, d)}</span>`).replace(/(?<![\d\/])(\d+)\/(\d+)(?![\d\/])/g, (m, n, d) => fr(n, d)); };
const LETS = "ABCDE";
const figT = (q) => window.SanzholFigure.svg(q.figure);
async function lessonPlan() {
  if (!LAST || !LAST.weak.length) { alert("Бұл топта әлсіз дағды жоқ (барлығы 60%-дан жоғары) — сабақ жоспары керек емес."); return; }
  const E = window.SanzholEngine, V = window.SANZHOL_V || "";
  const getSk = async (id) => (await fetch(`content/skills/${id}.json?v=${V}`)).json();
  const weak = LAST.weak.slice(0, 3), W0 = weak[0];
  // warm-up skill: the easiest skill of the same chapter that is not weak
  const sameChap = Object.keys(diffOf).filter((x) => chapOf[x] === chapOf[W0] && !LAST.weak.includes(x)).sort((a, b) => diffOf[a] - diffOf[b] || (a < b ? -1 : 1));
  const warm = sameChap[0] || W0;
  const gen = async (id, n, needExplain) => { const sk = await getSk(id), out = []; for (let i = 0; i < n * 6 && out.length < n; i++) { const q = E.makeQuestion(sk); if (q.type === "order") continue; if (needExplain && !q.explain) continue; out.push({ id, q }); } return out; };
  const qHtml = (it, no, showKey) => { const q = it.q; let h = `<div class="qi"><b>${no}.</b> ${richT(q.text)}${figT(q)}`;
    if (q.type === "choice") h += `<div>${q.options.map((o, i) => `<span class="o">${LETS[i]}) ${esc(E.fmt(o))}${q.unit ? " " + esc(q.unit) : ""}</span>`).join("")}</div>`;
    else if (q.type === "text") h += `<div>${q.options.map((o, i) => `<span class="o">${LETS[i]}) ${richT(o)}</span>`).join("")}</div>`;
    else if (q.type === "number") h += q.fields.map((f) => `<div class="ans">${f.label ? richT(f.label) + " " : "Жауабы: "}<i></i> ${esc(f.unit || "")}</div>`).join("");
    const ans = q.type === "choice" ? LETS[q.options.findIndex((x) => Math.abs(x - q.answer) < 1e-9)] + ") " + E.correctText(q) : q.type === "text" ? LETS[q.options.indexOf(q.answer)] + ") " + q.answer : E.correctText(q);
    if (showKey) h += `<div class="t-only keyline"><b>Жауабы:</b> ${richT(ans)}${q.explain ? `<div class="sub" style="margin:2px 0 0">${richT(q.explain)}</div>` : ""}</div>`;
    return h + "</div>"; };
  // what the group actually answered in the diagnostic test
  const stat = (id) => {
    const parts = [];
    for (const t of Object.values(LAST.T)) {
      const it = t.items.find((x) => x.skillId === id); if (!it) continue;
      const cnt = {}; let n = 0;
      for (const r of LAST.rows) if (r.testId === t.id) { const a = r.answers[it.n]; if (!a) continue; n++; const l = a.l || "—"; cnt[l] = (cnt[l] || 0) + 1; }
      if (!n) continue;
      const ix = LETS.indexOf(it.key);
      parts.push(`<div class="qi"><b>Тесттегі есеп (${esc(t.name)}, №${it.n}):</b> ${richT(it.text)}${figT(it)}<div>${it.opts.map((o, i) => `<span class="o">${LETS[i]}) ${richT(o)}</span>`).join("")}</div>
        <div class="keyline"><b>Дұрыс жауап: ${esc(it.key)}</b> (${ix >= 0 ? richT(it.opts[ix]) : ""}). Оқушылардың жауабы: ${Object.entries(cnt).sort((a, b) => b[1] - a[1]).map(([l, c]) => `${esc(l)} — ${c}${l === it.key ? " ✔" : ""}`).join(", ")} (барлығы ${n})</div></div>`);
    }
    return parts.join("");
  };
  const sec = (n, min, title, body, cls = "") => `<section class="lp ${cls}"><h2><span class="lpn">${n}</span> ${title} <small>${min} мин</small></h2>${body}</section>`;
  const warmQs = await gen(warm, 3, false);
  const guided = await gen(W0, 2, true);
  const solo = []; for (const id of weak) solo.push({ id, items: await gen(id, weak.length === 1 ? 6 : weak.length === 2 ? 4 : 3, false) });
  const exit = []; for (const id of weak) exit.push(...await gen(id, 1, false));
  let no = 0;
  const body = [
    sec(1, 5, "Жылыту", `<p class="sub t-only">Жеңіл есептермен бастаймыз (${code(warm)} ${esc(titles[warm] || "")}). Тақтаға жазып, ауызша немесе дәптерге.</p>` + warmQs.map((it) => qHtml(it, ++no, true)).join(""), "t-only"),
    sec(2, 7, "Қателерді талдау", `<p class="sub">Диагностика бойынша ең әлсіз дағдылар. Тесттегі есепті тақтаға жазып, неге дәл осы жауап таңдалғанын талқылаңыз.</p>` +
      weak.map((id) => `<div class="wk"><b>${code(id)}</b> ${esc(titles[id] || "")} — <b>${Math.round(100 * LAST.sk[id].c / LAST.sk[id].n)}%</b> дұрыс (${LAST.sk[id].c}/${LAST.sk[id].n})${stat(id)}</div>`).join(""), "t-only"),
    sec(3, 15, "Түсіндіру және бірге орындау", `<p class="sub t-only">Дағды: <b>${code(W0)} ${esc(titles[W0] || "")}</b>. Алдымен мұғалім шешімін түсіндіреді, содан кейін оқушылар бірге шығарады.</p>` + guided.map((it) => qHtml(it, "Үлгі " + (++no), true)).join(""), "t-only"),
    sec(4, 13, "Өздік жұмыс", solo.map((g) => `<h3>${code(g.id)} ${esc(titles[g.id] || "")}</h3>` + g.items.map((it) => qHtml(it, ++no, true)).join("")).join("")),
    sec(5, 5, "Қорытынды тапсырма (шығу билеті)", `<p class="sub t-only">Әр оқушы жеке орындайды, дәптерді жинап тексеріңіз.</p>` + exit.map((it) => qHtml(it, ++no, true)).join(""))
  ].join("");
  $("lesson").innerHTML = `<div class="noprint row"><button class="dbtn" id="lback">← Артқа</button><button class="dbtn solid" id="lt">Мұғалімге басып шығару (жоспар + кілт)</button><button class="dbtn" id="ls">Оқушыларға (тек есептер)</button><button class="dbtn" id="lre">Жаңа сандармен қайта жасау</button></div>
    <h1>Сабақ жоспары · 45 минут</h1><p class="sub">${esc(LAST.group)} · ${new Date().toISOString().slice(0, 10)} · негізі: ${LAST.stuN} оқушының диагностикасы · әлсіз дағдылар: ${weak.map((x) => code(x)).join(", ")}</p>${body}`;
  $("lesson").hidden = false; document.body.classList.add("lessonview"); scrollTo(0, 0);
  $("lback").onclick = () => { $("lesson").hidden = true; document.body.classList.remove("lessonview"); };
  const pr = (mode, name) => { const old = document.title; document.title = name; document.body.dataset.pmode = mode; window.print(); document.body.dataset.pmode = ""; document.title = old; };
  $("lt").onclick = () => pr("teacher", "Сабақ жоспары");
  $("ls").onclick = () => pr("student", "Жұмыс парағы");
  $("lre").onclick = () => lessonPlan();
}


// ---- mistake notebook: the student's wrong test questions + a worked example and 2 practice problems per skill
async function notebook(key) {
  const E = window.SanzholEngine, V = window.SANZHOL_V || "";
  const R = results().filter((r) => r.key === key), T = Object.fromEntries(tests().map((t) => [t.id, t]));
  const name = R[0].name, bad = {}; // skill -> [{t, it, a}]
  for (const r of R.slice().sort((a, b) => (a.date < b.date ? -1 : 1))) { const t = T[r.testId]; if (!t) continue;
    for (const it of t.items) { const a = r.answers[it.n]; if (a && !a.ok) (bad[it.skillId] ||= []).push({ t, it, a }); } }
  const ids = Object.keys(bad).slice(0, 15);
  if (!ids.length) { alert("Бұл оқушының қатесі жоқ — дәптер керек емес."); return; }
  const ans = (q) => q.type === "choice" ? LETS[q.options.findIndex((x) => Math.abs(x - q.answer) < 1e-9)] + ") " + E.correctText(q) : q.type === "text" ? LETS[q.options.indexOf(q.answer)] + ") " + q.answer : E.correctText(q);
  const qh = (q, no) => { let h = `<div class="qi"><b>${no}</b> ${richT(q.text)}${figT(q)}`;
    if (q.type === "choice") h += `<div>${q.options.map((o, i) => `<span class="o">${LETS[i]}) ${esc(E.fmt(o))}${q.unit ? " " + esc(q.unit) : ""}</span>`).join("")}</div>`;
    else if (q.type === "text") h += `<div>${q.options.map((o, i) => `<span class="o">${LETS[i]}) ${richT(o)}</span>`).join("")}</div>`;
    else if (q.type === "number") h += q.fields.map((f) => `<div class="ans">${f.label ? richT(f.label) + " " : "Жауабы: "}<i></i> ${esc(f.unit || "")}</div>`).join("");
    return h + "</div>"; };
  const keys = []; let body = "", no = 0;
  for (const id of ids) {
    const sk = await (await fetch(`content/skills/${id}.json?v=${V}`)).json(); let ex = null, pr = [];
    for (let i = 0; i < 30 && !ex; i++) { const q = E.makeQuestion(sk); if (q.type !== "order" && q.explain) ex = q; }
    for (let i = 0; i < 30 && pr.length < 2; i++) { const q = E.makeQuestion(sk); if (q.type !== "order" && (!ex || q.text + figT(q) !== ex.text + figT(ex))) pr.push(q); }
    body += `<section class="lp"><h2>${code(id)} ${esc(titles[id] || "")}</h2>` + bad[id].map((x) => {
      const ix = LETS.indexOf(x.it.key), chosen = x.a.l ? esc(x.a.l) : "жауап жоқ";
      return `<div class="qi"><b>Тесттегі есеп (${esc(x.t.name)}, №${x.it.n}):</b> ${richT(x.it.text)}${figT(x.it)}<div>${x.it.opts.map((o, i) => `<span class="o">${LETS[i]}) ${richT(o)}</span>`).join("")}</div><div class="keyline">Сенің жауабың: <b>${chosen}</b> · Дұрыс жауап: <b>${esc(x.it.key)}</b>${ix >= 0 ? ` (${richT(x.it.opts[ix])})` : ""}</div></div>`; }).join("") +
      (ex ? `<h3>Қалай шешеміз (ұқсас есеп)</h3><div class="qi">${richT(ex.text)}${figT(ex)}<div class="keyline"><b>Жауабы:</b> ${richT(ans(ex))}<div class="sub" style="margin:2px 0 0">${richT(ex.explain)}</div></div></div>` : "") +
      `<h3>Өзің шығар</h3>` + pr.map((q) => { no++; keys.push(`${no}. ${ans(q)}`); return qh(q, no + "."); }).join("") + `</section>`;
  }
  $("lesson").innerHTML = `<div class="noprint row"><button class="dbtn" id="lback">← Артқа</button><button class="dbtn solid" id="lprint">Басып шығару / PDF</button></div>
    <h1>📓 Қателер дәптері · ${esc(name)}</h1><p class="sub">${new Date().toISOString().slice(0, 10)} · ${ids.length} дағды. Әр қате бойынша: тесттегі есеп, ұқсас есептің шешімі және өзіңе екі есеп.</p>${body}
    <section class="lp"><h2>Жауаптар (өздік есептерге)</h2><p>${keys.map((k) => richT(k)).join(" &nbsp;·&nbsp; ")}</p></section>`;
  $("lesson").hidden = false; document.body.classList.add("lessonview"); scrollTo(0, 0);
  $("lback").onclick = () => { $("lesson").hidden = true; document.body.classList.remove("lessonview"); };
  $("lprint").onclick = () => window.print();
}

function render() {
  const R = results(), T = Object.fromEntries(tests().map((t) => [t.id, t]));
  setOpts("gf", [...new Set([...R.map((r) => r.group), ...Object.keys(roster())])].sort().map((g) => [g, g || "(топсыз)"]), "Барлық топ");
  const usedTests = [...new Set(R.map((r) => r.testId))].filter((id) => T[id]);
  setOpts("tf", usedTests.map((id) => [id, `${T[id].name} · ${T[id].date}`]), "Барлық тест");
  const usedChaps = [...new Set(R.flatMap((r) => (T[r.testId] ? T[r.testId].items.map((it) => chapOf[it.skillId]).filter(Boolean) : [])))];
  setOpts("cf", usedChaps.map((c) => [c, chapName[c]]), "Барлық тақырып");
  const f = $("gf").value, tfv = $("tf").value, cfv = $("cf").value, d1 = $("d1").value, d2 = $("d2").value, q = $("sq").value.trim().toLowerCase();
  const rows = R.filter((r) => (f === "*" || r.group === f) && (tfv === "*" || r.testId === tfv) && (!d1 || r.date >= d1) && (!d2 || r.date <= d2));
  const skOk = (id) => (cfv === "*" || chapOf[id] === cfv) && (!q || (code(id) + " " + (titles[id] || "")).toLowerCase().includes(q));
  const active = [f !== "*", tfv !== "*", cfv !== "*", d1, d2, q].filter(Boolean).length;
  $("fnote").innerHTML = active ? `Сүзгі қосулы (${active}). <a href="#" id="freset">Барлығын тазалау</a>` : "";
  if ($("freset")) $("freset").onclick = (e) => { e.preventDefault(); FIL.slice(0, 6).forEach((x) => ($(x).value = x === "d1" || x === "d2" || x === "sq" ? "" : "*")); render(); };
  if (!R.length) { $("out").innerHTML = '<p class="sub">Әзірге нәтиже жоқ. 1) <a href="diag.html">Тест жасаңыз</a> және қағазға басыңыз, 2) ZipGrade-пен тексеріңіз, 3) CSV файлды жоғарыдан жүктеңіз.</p>'; return; }
  if (!rows.length) { $("out").innerHTML = '<p class="sub">Бұл сүзгі бойынша нәтиже жоқ. Сүзгіні өзгертіңіз.</p>'; return; }
  const multi = new Set(rows.map((r) => r.testId)).size > 1;
  const ref = (t, n) => (multi ? `${t.name}: ` : "") + "№" + n; // question number as printed on the test
  const nums = (list) => [...list].sort((x, y) => parseInt(x.split("№")[1]) - parseInt(y.split("№")[1])).join(", ");
  // stats[studentKey][skill] = {c,n}
  const st = {}, sk = {}, names = {}, recs = [];
  for (const r of rows) {
    const t = T[r.testId]; if (!t) continue;
    names[r.key] = r.name;
    for (const it of t.items) {
      if (!skOk(it.skillId)) continue;
      const a = r.answers[it.n]; if (!a) continue;
      ((st[r.key] ||= {})[it.skillId] ||= { c: 0, n: 0, bad: [] }).n++;
      if (a.ok) st[r.key][it.skillId].c++; else st[r.key][it.skillId].bad.push(ref(t, it.n));
      const K = (sk[it.skillId] ||= { c: 0, n: 0, qs: new Set() });
      recs.push({ key: r.key, group: r.group || "(топсыз)", date: r.date, chap: chapOf[it.skillId] || "?", ok: !!a.ok });
      K.n++; K.qs.add(ref(t, it.n));
      if (a.ok) K.c++;
    }
  }
  if (!Object.keys(st).length) { $("out").innerHTML = '<p class="sub">Бұл сүзгі бойынша дағды табылмады. Тақырып немесе іздеуді өзгертіңіз.</p>'; return; }
  const rate = (v) => v.c / v.n, ks = $("ks").value, ss = $("ss").value;
  const skCmp = { weak: (a, b) => rate(sk[a]) - rate(sk[b]), strong: (a, b) => rate(sk[b]) - rate(sk[a]), code: (a, b) => (a < b ? -1 : 1), many: (a, b) => sk[b].n - sk[a].n || rate(sk[a]) - rate(sk[b]) }[ks];
  const nbad = (k) => Object.values(st[k]).reduce((x, v) => x + v.bad.length, 0);
  const stCmp = { weak: (a, b) => tot(st[a]) - tot(st[b]), strong: (a, b) => tot(st[b]) - tot(st[a]), name: (a, b) => String(names[a]).localeCompare(String(names[b]), "kk"), bad: (a, b) => nbad(b) - nbad(a) }[ss];
  const skills = Object.keys(sk).sort(skCmp);
  const stu = Object.keys(st).sort(stCmp);
  function tot(m) { let c = 0, n = 0; for (const v of Object.values(m)) { c += v.c; n += v.n; } return n ? c / n : 0; }
  const weak = skills.filter((s) => sk[s].c / sk[s].n < 0.6);
  const skillsShown = skills;
  LAST = { weak: skills.filter((x) => sk[x].c / sk[x].n < 0.6).sort((x, y) => sk[x].c / sk[x].n - sk[y].c / sk[y].n), sk, rows, T, stuN: stu.length, group: f === "*" ? "Барлық топ" : (f || "(топсыз)") };
  const pct = (c, n) => (n ? Math.round((100 * c) / n) : 0);
  const tone = (p) => (p >= 75 ? "g" : p >= 50 ? "y" : "r");
  const bar = (p) => `<span class="pbar ${tone(p)}"><i style="width:${p}%"></i></span><b class="pv">${p}%</b>`;
  let allC = 0, allN = 0; for (const v of Object.values(sk)) { allC += v.c; allN += v.n; }
  const avg = pct(allC, allN);
  const needHelp = stu.filter((k) => tot(st[k]) < 0.5).length;
  const skillRow = (s, v, who, i) => `<div class="srow"><span class="no">${i}.</span><div class="stitle"><a href="./#/skill/${s}" target="_blank" title="Дағдыны ашу">${code(s)}</a> ${esc(titles[s] || "")}<div class="qn">${who ? "Қате жауап берген сұрақ" : "Тесттегі сұрақ"}: ${esc(nums(who ? v.bad : sk[s].qs))}</div></div>${bar(pct(v.c, v.n))}<span class="cnt">${v.c}/${v.n}</span></div>`;
  let h = `<div class="stats">
    <div class="stat"><b>${stu.length}</b><span>оқушы</span></div>
    <div class="stat"><b>${avg}%</b><span>жалпы дұрыс жауап</span></div>
    <div class="stat ${weak.length ? "bad" : "ok"}"><b>${weak.length}</b><span>әлсіз дағды (60%-дан төмен)</span></div>
    <div class="stat ${needHelp ? "bad" : "ok"}"><b>${needHelp}</b><span>көмек керек оқушы (50%-дан төмен)</span></div></div>`;
  {
    const gs = f === "*" ? Object.keys(roster()) : [f], present = rows.map((r) => r.name);
    const blocks = gs.map((g) => { const m = missingIn(g, rows.filter((r) => f !== "*" || r.group === g).map((r) => r.name)); return m.length ? `<b>${esc(g)}</b> (${m.length} / ${roster()[g].length}): ${m.map(esc).join(", ")}` : ""; }).filter(Boolean);
    if (blocks.length) h += `<div class="stat bad" style="margin:8px 0"><b style="font-size:17px">Тест тапсырмағандар (сүзгі бойынша)</b><span style="display:block;margin-top:4px">${blocks.join("<br>")}</span></div>`;
  }
  { // who needs help now: shared weak skills ranked by how many students missed them
    const need = skills.map((x) => ({ x, miss: sk[x].n - sk[x].c, n: sk[x].n, pc: sk[x].c / sk[x].n })).filter((y) => y.miss >= 3 && y.pc < 0.6).sort((u, v) => v.miss - u.miss || u.pc - v.pc).slice(0, 5);
    if (need.length) h += `<div class="stat bad" style="margin:8px 0;text-align:left"><b style="font-size:17px">🚨 Қазір көмек керек</b><span style="display:block;margin:4px 0">Көп оқушы қате жіберген дағдылар (кемінде 3 оқушы):</span><ol style="margin:4px 0 8px 18px;padding:0">${need.map((y) => `<li><b>${code(y.x)}</b> ${esc(titles[y.x] || "")} — ${y.miss} оқушы қателесті (${Math.round(100 * y.pc)}% дұрыс)</li>`).join("")}</ol>
      <button class="dbtn solid" id="nh-hw">📚 Үй тапсырмасы жасау</button> <button class="dbtn" id="nh-ws">🖨 Жұмыс парағы</button> <button class="dbtn" id="nh-lp">📋 Сабақ жоспары</button></div>`;
    window.__need = need.map((y) => y.x);
  }
  h += `<p class="legend"><span class="dot r"></span> 0–49% қиын <span class="dot y"></span> 50–74% орташа <span class="dot g"></span> 75–100% жақсы</p>`;
  h += chartsHtml(recs, st, names, tot, pct, stu);
  h += `<h2>1. Қай дағдыны қайталау керек?</h2><p class="sub">Реті жоғарыдағы «Дағдыларды сұрыптау» бойынша. Дағды атын басып, жаттығуды ашуға болады.</p>`;
  h += weak.length ? weak.map((s, i) => skillRow(s, sk[s], false, i + 1)).join("") : '<p class="okmsg">Әлсіз дағды жоқ — топ жақсы орындады 👍</p>';
  h += `<h2>2. Оқушылар</h2><p class="sub">Реті жоғарыдағы «Оқушыларды сұрыптау» бойынша. Оқушыны басыңыз — оның әлсіз дағдылары ашылады.</p><div class="studs">`;
  let si = 0;
  for (const k of stu) {
    si++;
    const p = Math.round(100 * tot(st[k])), mine = Object.keys(st[k]).filter((x) => st[k][x].c / st[k][x].n < 0.6).sort((a, b) => st[k][a].c / st[k][a].n - st[k][b].c / st[k][b].n);
    h += `<details class="stud"><summary><span class="no">${si}.</span><span class="nm">${esc(names[k])}${(() => { const w = Object.values(st[k]).flatMap((v) => v.bad); return `<div class="qn">${w.length ? "Қате жауап берген сұрақтар: " + esc(nums(w)) : "Қате жоқ"}</div>`; })()}</span>${bar(p)}<small>${mine.length ? mine.length + " әлсіз дағды" : "әлсіз дағды жоқ"}</small></summary>
      ${mine.length ? mine.map((x, i) => skillRow(x, st[k][x], true, i + 1)).join("") : '<p class="okmsg">Барлық дағдыны жақсы орындады 👍</p>'}<button type="button" class="dbtn" data-open="${esc(k)}" style="margin:8px 0">Оқушының толық беті →</button></details>`;
  }
  h += `</div><details class="full"><summary>3. Толық кесте (оқушы × ${multi ? "дағды" : "сұрақ"})</summary><div class="scroll"><table class="g">`;
  let ri = 0;
  if (!multi) {
    // one test: columns are the question numbers as printed; ✗ = wrong, ✓ = right
    const t = T[rows[0].testId], byKey = Object.fromEntries(rows.map((r) => [r.key, r]));
    h += `<tr><th>№</th><th>Оқушы</th><th>Жалпы</th>${t.items.map((it) => `<th title="${esc(code(it.skillId) + " " + (titles[it.skillId] || ""))}">${it.n}</th>`).join("")}</tr>`;
    for (const k of stu) {
      h += `<tr><td>${++ri}</td><td class="n" data-open="${esc(k)}">${esc(names[k])}</td><td>${Math.round(100 * tot(st[k]))}%</td>${t.items.map((it) => { const a = byKey[k] && byKey[k].answers[it.n]; return a ? (a.ok ? '<td class="c2">✓</td>' : '<td class="c0">✗</td>') : '<td class="cx">–</td>'; }).join("")}</tr>`;
    }
    h += `</table></div><p class="sub">Бағанның нөмірі — тестегі сұрақ нөмірі. Дағдысын көру үшін нөмірге меңзерді апарыңыз.</p></details>`;
  } else {
    h += `<tr><th>№</th><th>Оқушы</th><th>Жалпы</th>${skills.map((s) => `<th title="${esc(titles[s] || "")}">${code(s)}</th>`).join("")}</tr>`;
    for (const k of stu) {
      h += `<tr><td>${++ri}</td><td class="n" data-open="${esc(k)}">${esc(names[k])}</td><td>${Math.round(100 * tot(st[k]))}%</td>${skills.map((s) => { const v = st[k][s]; return v ? `<td class="${cls(v.c, v.n)}">${v.c}/${v.n}</td>` : '<td class="cx">–</td>'; }).join("")}</tr>`;
    }
    h += `</table></div><p class="sub">Тақырыбын көру үшін бағанның үстіне меңзерді апарыңыз.</p></details>`;
  }
  $("out").innerHTML = h;
  const nhb = (id, fn) => { const b = $(id); if (b) b.onclick = fn; };
  nhb("nh-hw", () => { store.set("sanzhol.hw.preselect", window.__need); location.href = "homework.html"; });
  nhb("nh-ws", () => { store.set("sanzhol.ws.preselect", window.__need); location.href = "worksheet.html"; });
  nhb("nh-lp", () => lessonPlan());
  $("parall").onclick = parentAll;
  $("lessonbtn").onclick = lessonPlan;
  $("mk").onclick = () => { store.set("sanzhol.diag.preselect", weak.slice(0, 15)); location.href = "diag.html"; };
}
$("out").addEventListener("click", (e) => { const o = e.target.closest("[data-open]"); if (o) openStudent(o.dataset.open); });
$("out").addEventListener("click", (e) => {
  const c = e.target.closest("[data-cmp]"); if (!c) return;
  const k = c.dataset.cmp;
  if (!k) cmpSel.clear(); else if (cmpSel.has(k)) cmpSel.delete(k); else if (cmpSel.size < 6) cmpSel.add(k);
  render();
});
FIL.forEach((x) => $(x).addEventListener(x === "sq" ? "input" : "change", render));

// ---- online test codes: SZ1.<base64url(deflate(JSON))> -> graded here with the saved test key
const unb64u = (t) => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
async function unpackCode(code) {
  const r = new Response(new Blob([unb64u(code.slice(4))]).stream().pipeThrough(new DecompressionStream("deflate-raw")));
  return JSON.parse(new TextDecoder().decode(await r.arrayBuffer()));
}
$("impc").addEventListener("click", async () => {
  const toks = $("codes").value.match(/SZ1\.[A-Za-z0-9_-]+/g) || [];
  if (!toks.length) { $("cmsg").textContent = "Код табылмады (SZ1. деп басталуы керек)."; return; }
  const L = tests(); let all = results(), ok = 0, bad = 0; const unknown = new Set();
  for (const tok of toks) {
    try {
      const c = await unpackCode(tok), t = L.find((x) => x.id === c.i);
      if (!t) { unknown.add(c.i); continue; }
      if (!c.n || typeof c.a !== "string" || c.a.length !== t.items.length) { bad++; continue; }
      const answers = {}; t.items.forEach((it, i) => { const l = c.a[i] === "-" ? "" : c.a[i]; answers[it.n] = { l, ok: l === it.key }; });
      const grp = (c.g || $("grp").value || "").trim(), w = who(String(c.n).trim(), grp);
      all = all.filter((x) => !(x.testId === t.id && x.key === w.key));
      all.push({ testId: t.id, group: grp, date: t.date, key: w.key, name: w.name, answers }); ok++;
    } catch { bad++; }
  }
  store.set("sanzhol.diag.results", all);
  $("cmsg").textContent = `Жүктелді: ${ok} оқушы.` + (bad ? ` Оқылмаған код: ${bad}.` : "") + (unknown.size ? ` Бұл браузерде тест табылмады (${[...unknown].join(", ")}): тестті жасаған браузерде ашыңыз.` : "");
  if (ok) $("codes").value = "";
  render(); bkInfo();
});


// ---- practice reports from students (SP1 codes): who practises on the site and how much
const pracList = () => store.get("sanzhol.practice", []); // [{key,name,group,date,st,a30,r,q,m,rv,s:[[id,score,mastered,last]]}]
async function unpackSP(code) {
  const r = new Response(new Blob([unb64u(code.slice(4))]).stream().pipeThrough(new DecompressionStream("deflate-raw")));
  return JSON.parse(new TextDecoder().decode(await r.arrayBuffer()));
}
$("pimp").addEventListener("click", async () => {
  const toks = $("pcodes").value.match(/SP1\.[A-Za-z0-9_-]+/g) || [];
  if (!toks.length) { $("pmsg").textContent = "Код табылмады (SP1. деп басталуы керек)."; return; }
  let L = pracList(), ok = 0, bad = 0;
  for (const tok of toks) {
    try {
      const c = await unpackSP(tok); if (!c.n || !Array.isArray(c.s)) { bad++; continue; }
      const w = who(String(c.n).trim(), (c.g || "").trim()), key = w.key;
      L = L.filter((x) => !(x.key === key && x.date === c.d));
      L.push({ key, pl: c.pl || {}, name: w.name, group: (c.g || "").trim(), date: c.d, st: c.st || 0, a30: c.a30 || 0, r: c.r || 0, q: c.q || 0, m: c.m || 0, rv: c.rv || 0, xp: c.xp || 0, mn: c.mn || 0, rw: c.rw || [], hw: c.hw || {}, s: c.s }); ok++;
    } catch { bad++; }
  }
  store.set("sanzhol.practice", L);
  $("pmsg").textContent = `Жүктелді: ${ok} есеп.` + (bad ? ` Оқылмаған код: ${bad}.` : ""); if (ok) $("pcodes").value = "";
  renderPractice(); bkInfo();
});
// ---- cloud: students who signed in with their card save progress to the school database; the teacher pulls it here
$("pcloud").addEventListener("click", async () => {
  const m = $("pmsg");
  if (!window.AuthAPI || !AuthAPI.ok || !AuthAPI.signedIn()) { m.innerHTML = 'Алдымен <a href="account.html">Кабинетке</a> кіріңіз.'; return; }
  m.textContent = "Жүктелуде…";
  try {
    const rows = await AuthAPI.rpc("acct_reports"), NK = JSON.parse(localStorage.getItem("sanzhol.acct.names") || "{}"); let L = pracList(), n = 0, stu = new Set();
    for (const x of rows) {
      const p = x.p || {}, key = "cloud-" + x.id, name = (x.name || NK[x.id] || "").trim() || "Оқушы №" + x.num;
      L = L.filter((y) => !(y.key === key && y.date === x.d));
      L.push({ key, pl: p.pl || {}, name, group: x.group || "", date: x.d, st: p.st || 0, a30: p.a30 || 0, r: p.r || 0, q: p.q || 0, m: p.m || 0, rv: p.rv || 0, xp: p.xp || 0, mn: p.mn || 0, rw: p.rw || [], hw: p.hw || {}, s: Array.isArray(p.s) ? p.s : [] }); n++; stu.add(x.id);
    }
    store.set("sanzhol.practice", L);
    m.textContent = rows.length ? `Бұлттан жүктелді: ${stu.size} оқушы, ${n} есеп.` : "Бұлтта әзірге есеп жоқ. Оқушылар карточкамен кіріп жаттықсын.";
    renderPractice(); bkInfo();
  } catch (e) { m.textContent = "Қате: " + e.message; }
});
function renderPractice() {
  const all = pracList(), latest = {};
  for (const x of all) if (!latest[x.key] || x.date > latest[x.key].date) latest[x.key] = x;
  const old = $("pgf").value;
  $("pgf").innerHTML = `<option value="*">Барлық топ</option>` + [...new Set(Object.values(latest).map((x) => x.group))].sort().map((g) => `<option value="${esc(g)}">${esc(g || "(топсыз)")}</option>`).join("");
  if ([...$("pgf").options].some((o) => o.value === old)) $("pgf").value = old;
  const g = $("pgf").value, so = $("pso").value, today = new Date().toISOString().slice(0, 10);
  const days = (d) => Math.floor((new Date(today) - new Date(d)) / 864e5);
  let rows = Object.values(latest).filter((x) => g === "*" || x.group === g).map((x) => {
    const sk = x.s.map(([id, sc, m, last]) => ({ id, sc, m, last })), weak = sk.filter((y) => !y.m && y.sc < 60);
    const lastAct = sk.map((y) => y.last).filter(Boolean).sort().pop() || "", idle = lastAct ? days(lastAct) : 999;
    return { ...x, sk, weak, lastAct, idle, hist: all.filter((y) => y.key === x.key).sort((a, b) => (a.date < b.date ? -1 : 1)) };
  });
  const cmp = { quiet: (a, b) => b.idle - a.idle, active: (a, b) => b.a30 - a.a30, name: (a, b) => a.name.localeCompare(b.name, "kk"), weak: (a, b) => b.weak.length - a.weak.length }[so];
  rows.sort(cmp);
  if (!rows.length) { $("pout").innerHTML = '<p class="sub">Әзірге жаттығу есебі жоқ.</p>'; $("lb").innerHTML = ""; return; }
  { // weekly effort ranking: growth of right answers between the newest report and the newest one at least 7 days older
    const eff = rows.map((r) => { const h = r.hist, last = h[h.length - 1], base = [...h].reverse().find((x) => days(x.date) - days(last.date) >= 7) || (h.length > 1 ? h[0] : null);
      return { r, dr: last.r - (base ? base.r : 0), dm: last.m - (base ? base.m : 0), first: !base }; }).filter((x) => x.dr > 0 || x.dm > 0).sort((a, b) => b.dr - a.dr || b.dm - a.dm);
    $("lb").innerHTML = eff.length ? `<h3>🏆 Апталық белсенділік рейтингі <small class="sub">(${g === "*" ? "барлық топ" : esc(g)})</small></h3><ol class="lbl">${eff.slice(0, 10).map((x, i) => `<li><b>${["🥇", "🥈", "🥉"][i] || ""} ${esc(x.r.name)}</b> <small>${esc(x.r.group || "")}</small> — +${x.dr} дұрыс жауап${x.dm > 0 ? `, +${x.dm} игерілген дағды` : ""}${x.first ? ' <small class="sub">(бірінші есеп: барлығы)</small>' : ""}</li>`).join("")}</ol><p class="sub">Рейтинг жауап санына (еңбекке) қарай, дұрыстығына емес. Апта сайын жаңа есептер жүктеңіз — айырма автоматты есептеледі.</p><button class="dbtn" onclick="window.print()">Басып шығару</button>` : "";
  }
  { // homework completion from practice reports
    const A = store.get("sanzhol.assign", []), sel = $("hwsel"), cur = sel.value;
    sel.innerHTML = A.length ? A.slice().reverse().map((d) => `<option value="${esc(d.id)}">${esc(d.t)} · ${esc(d.g || "")} · до ${esc(d.d)}</option>`).join("") : `<option value="">(тапсырма жоқ — «Үй тапсырмасы» бетінде жасаңыз)</option>`;
    if ([...sel.options].some((o) => o.value === cur)) sel.value = cur;
    const d = A.find((x) => x.id === sel.value);
    if (!d) $("hwout").innerHTML = "";
    else {
      const list = rows.filter((r) => !d.g || r.group === d.g), miss = d.g ? missingIn(d.g, list.map((r) => r.name)) : [];
      const st = (r) => { const h = (r.hw || {})[d.id]; if (!h) return { k: "—", cls: "c0", sort: 0, txt: "бастаған жоқ" };
        const done = d.sk.filter((x) => h[x] && h[x][1]).length; return done >= d.sk.length ? { k: "✅", cls: "c2", sort: 3, txt: "орындады" } : { k: "🟡", cls: "c1", sort: 2, txt: `${done} / ${d.sk.length}` }; };
      const sorted = list.slice().sort((a, b) => st(a).sort - st(b).sort);
      const late = new Date().toISOString().slice(0, 10) > d.d;
      $("hwout").innerHTML = `<p class="sub">${esc(d.t)} · ${d.sk.length} дағды · мерзімі ${esc(d.d)}${late ? " (өтті)" : ""} · орындады: ${list.filter((r) => st(r).sort === 3).length} / ${list.length}${miss.length ? ` · есеп жібермегендер: ${miss.map(esc).join(", ")}` : ""}</p><div class="scroll"><table class="g"><tr><th>Оқушы</th><th>Күйі</th><th>Осы аптада, мин</th></tr>${sorted.map((r) => `<tr class="${st(r).cls}"><td class="n">${esc(r.name)}</td><td>${st(r).k} ${st(r).txt}</td><td>${r.mn || 0}</td></tr>`).join("")}</table></div>`;
    }
    sel.onchange = renderPractice;
  }
  const parentPayload = (r) => { // one-screen parent page data from the newest practice report
    const h = r.hist, last = h[h.length - 1], base = [...h].reverse().find((x) => days(x.date) - days(last.date) >= 7) || (h.length > 1 ? h[0] : null);
    const A = store.get("sanzhol.assign", []), mine = A.filter((d) => (!d.g || d.g === r.group) && (r.hw || {})[d.id]).slice(-3);
    const tgt = ([...A].reverse().find((d) => (!d.g || d.g === r.group) && d.mt) || {}).mt || 45, mn = r.mn || 0;
    const cnt = {}; for (const y of r.weak) { const c = chapOf[y.id]; if (c) cnt[c] = (cnt[c] || 0) + 1; }
    const wc = Object.keys(cnt).sort((u, v) => cnt[v] - cnt[u]).slice(0, 3).map((c) => chapName[c]);
    const dr = last.r - (base ? base.r : 0), dm = last.m - (base ? base.m : 0);
    const adv = r.idle > 7 ? "Соңғы күндері жаттықпаған. Күніне 10 минут уақыт бөліп, жаттығуды еске салыңыз." : mn >= tgt ? "Апталық мақсат орындалды! Баланы мақтап қойыңыз." : mn < tgt / 2 ? "Бұл аптада жаттығу аз болды. Күніне 10–15 минут жеткілікті: қысқа әрі тұрақты жаттығу тиімдірек." : `Жақсы жолда. Мақсатқа жету үшін тағы ${tgt - mn} минут жаттықса жеткілікті.`;
    return { n: r.name, g: r.group || "", d: last.date, mn, t: tgt, a30: r.a30, st: r.st, m: last.m, dm, dr, wk: !!base, hw: mine.map((d) => { const x = r.hw[d.id], done = d.sk.filter((k) => x[k] && x[k][1]).length; return [d.t, done, d.sk.length, d.d]; }), w: wc, adv, pr: r.weak.slice(0, 3).map((y) => [y.id, (code(y.id) + " " + (titles[y.id] || "")).trim()]), u: new URL("./", location.href).href };
  };
  $("plbtn").onclick = async () => {
    const out = [];
    for (const r of rows) { const code = await packObj(parentPayload(r)), link = new URL("parent.html", location.href).href.split("#")[0] + "#p=" + code, t = `Сәлеметсіз бе! ${given(r.name)} туралы Санжол есебі:\n${link}`; out.push({ r, link, t }); }
    $("wkout").innerHTML = `<h3>👪 Ата-ана беттері (${out.length})</h3><p class="sub">Әр ата-анаға жеке сілтеме: ашқанда баланың жаттығуы, апталық минуты, үй тапсырмасы және бір сөйлем кеңес көрінеді.</p>` + out.map((o) => `<div class="stat" style="margin:6px 0;text-align:left"><b>${esc(o.r.name)}</b> <a class="dbtn" target="_blank" href="${esc(o.link)}">Ашу</a> <a class="dbtn" target="_blank" href="https://wa.me/?text=${encodeURIComponent(o.t)}">WhatsApp</a> <button class="dbtn" data-cp="${esc(o.link)}">Көшіру</button></div>`).join("");
    $("wkout").onclick = async (e) => { const b = e.target.closest("[data-cp]"); if (b) { try { await navigator.clipboard.writeText(b.dataset.cp); b.textContent = "Көшірілді ✓"; } catch (er) { prompt("Көшіріңіз:", b.dataset.cp); } } };
  };
  $("wkbtn").onclick = () => { // short weekly message per student, Kazakh, ready for WhatsApp
    const msgs = rows.map((r) => {
      const h = r.hist, last = h[h.length - 1], base = [...h].reverse().find((x) => days(x.date) - days(last.date) >= 7) || (h.length > 1 ? h[0] : null);
      const dr = last.r - (base ? base.r : 0), dm = last.m - (base ? base.m : 0), first = given(r.name);
      const cnt = {}; for (const y of r.weak) { const c = chapOf[y.id]; if (c) cnt[c] = (cnt[c] || 0) + 1; }
      const wc = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0], L = Math.floor(Math.sqrt((r.xp || 0) / 50)) + 1;
      let t = `Сәлеметсіз бе! ${first} туралы апталық қысқаша есеп (Санжол).\n`;
      if (r.idle > 7) t += `Соңғы рет ${r.idle >= 999 ? "әлі жаттықпады" : r.idle + " күн бұрын жаттықты"}. Аптасына кемінде 3 рет 10 минуттан жаттықсақ, нәтиже жақсарады — қолдау көрсетсеңіз өте риза боламыз.`;
      else {
        t += `• Соңғы 30 күнде ${r.a30} күн жаттықты, қатарынан ${r.st} күн.\n`;
        if (dr > 0 || dm > 0) t += `• ${base ? "Осы аптада" : "Барлығы"}: +${dr} дұрыс жауап${dm > 0 ? `, +${dm} дағды игерілді` : ""}.\n`;
        if (r.xp) t += `• Деңгейі: ${L}-деңгей.\n`;
        t += wc ? `• Көбірек көңіл бөлетін тақырып: «${chapName[wc]}».\n` : "• Әлсіз тақырып байқалмады, жарайсың!\n";
        t += `Жақсы жұмыс — мақтап қойыңыз! 🌟`;
      }
      return { name: r.name, t };
    });
    $("wkout").innerHTML = `<h3>📨 Ата-анаға апталық хабарламалар (${msgs.length})</h3>` + msgs.map((m) => `<div class="stat" style="margin:6px 0;text-align:left"><b>${esc(m.name)}</b><pre style="white-space:pre-wrap;font:14px sans-serif;margin:4px 0">${esc(m.t)}</pre><a class="dbtn" target="_blank" href="https://wa.me/?text=${encodeURIComponent(m.t)}">WhatsApp</a> <button class="dbtn" data-cp="${esc(m.t)}">Көшіру</button></div>`).join("");
    $("wkout").onclick = async (e) => { const b = e.target.closest("[data-cp]"); if (b) { try { await navigator.clipboard.writeText(b.dataset.cp); b.textContent = "Көшірілді ✓"; } catch (er) { prompt("Көшіріңіз:", b.dataset.cp); } } };
  };
  { // class challenge link
    const d0 = new Date().toISOString().slice(0, 10), d7 = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
    if (!$("chs").value) { $("chs").value = d0; $("che").value = d7; }
    $("chmk").onclick = async () => {
      const st = $("chs").value, sum = rows.reduce((a, r) => { const h = r.hist, last = h[h.length - 1], base = [...h].reverse().find((x) => x.date <= st) || h[0]; return a + Math.max(0, last.r - (base === last && h.length > 1 ? h[0].r : base.r)); }, 0);
      const c = { id: "c" + Date.now().toString(36), t: $("cht").value.trim() || "Сыныптық челлендж", g: Math.max(1, +$("chg").value || 500), p: sum, s: st, e: $("che").value, n: g === "*" ? "" : g, u: new Date().toISOString().slice(0, 10) };
      const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(c)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), link = new URL("./#/challenge/" + b64, location.href).href;
      $("chout").innerHTML = `<p class="sub">Қазіргі жалпы нәтиже: <b>${sum} / ${c.g}</b> (${rows.length} оқушының есебі бойынша, ${esc(st)}-ден бері). Сілтемені жібер; нәтижені жаңарту үшін есептерді жүктеп, сілтемені қайта жаса.</p><textarea readonly style="width:100%;height:70px;font:12px monospace;box-sizing:border-box">${esc(link)}</textarea><a class="dbtn" target="_blank" href="https://wa.me/?text=${encodeURIComponent(c.t + "\n" + link)}">WhatsApp</a> <button class="dbtn" id="chcp">Көшіру</button>`;
      $("chcp").onclick = async () => { try { await navigator.clipboard.writeText(link); $("chcp").textContent = "Көшірілді ✓"; } catch (e) {} };
    };
  }
  const idleTxt = (r) => (r.idle >= 999 ? "жаттықпаған" : r.idle === 0 ? "бүгін" : r.idle + " күн бұрын");
  const gsP = g === "*" ? Object.keys(roster()) : [g], noRep = gsP.map((gg) => { const m = missingIn(gg, Object.values(latest).filter((x) => x.group === gg).map((x) => x.name)); return m.length ? `<b>${esc(gg)}</b> (${m.length}): ${m.map(esc).join(", ")}` : ""; }).filter(Boolean);
  $("pout").innerHTML = `<p class="sub">Оқушы: ${rows.length} · 7 күннен артық жаттықпаған: ${rows.filter((r) => r.idle > 7).length}</p><div class="scroll"><table class="g"><tr><th>№</th><th>Оқушы</th><th>Топ</th><th>Соңғы жаттығу</th><th>30 күнде (күн)</th><th>Қатар (күн)</th><th>Дұрыс жауап</th><th>Игерілген</th><th>Әлсіз дағды</th><th>Есеп күні</th></tr>` +
    rows.map((r, i) => `<tr class="${r.idle > 7 ? "c0" : r.idle > 3 ? "c1" : "c2"}"><td>${i + 1}</td><td class="n" data-pr="${esc(r.key)}">${esc(r.name)}</td><td>${esc(r.group || "")}</td><td>${idleTxt(r)}</td><td>${r.a30}</td><td>${r.st}</td><td>${r.r}</td><td>${r.m}</td><td>${r.weak.length}</td><td>${esc(r.date)}</td></tr>`).join("") +
    `</table></div><p class="sub">Қызыл: 7 күннен артық жаттықпаған. Сары: 4–7 күн. Жасыл: жақында жаттыққан. Оқушының атын басыңыз — әлсіз дағдылары мен өзгерісі көрінеді.</p><div id="pdet"></div>${noRep.length ? `<p class="sub"><b>Есеп жібермегендер:</b><br>${noRep.join("<br>")}</p>` : ""}`;
  $("pout").onclick = (e) => {
    const td = e.target.closest("[data-pr]"); if (!td) return;
    const r = rows.find((x) => x.key === td.dataset.pr);
    const weak = r.weak.sort((a, b) => a.sc - b.sc).slice(0, 12);
    $("pdet").innerHTML = `<h3>${esc(r.name)} <a class="noprint" style="font-size:14px;font-weight:700;margin-left:10px" href="student-report.html?k=${encodeURIComponent(r.key)}" target="_blank">📄 Толық есеп</a></h3>
      ${r.hist.length > 1 ? `<p class="sub">Өзгеріс: ${r.hist.map((h) => `${esc(h.date)}: ${h.m} игерілген, ${h.r} дұрыс жауап`).join(" → ")}</p>` : ""}
      ${r.rw && r.rw.length ? `<p><b>🎁 Ашқан сыйлықтары (беруді ұмытпаңыз):</b> ${r.rw.map((id) => { const cf = store.get("sanzhol.classcfgs", []).find((c) => id.startsWith(c.id)); const rw = cf && cf.rw[+id.slice(cf.id.length)]; return rw ? esc((rw.i || "") + " " + rw.x) : ""; }).filter(Boolean).join("; ") || "—"}</p>` : ""}
      ${r.pl && Object.keys(r.pl).length ? `<p><b>Деңгейін анықтау тесті:</b> ${Object.entries(r.pl).map(([c, l]) => `${esc(chapName[c] || c)} — ${l}/5`).join("; ")}</p>` : ""}
      <p><b>Әлсіз дағдылар (60-тан төмен, игерілмеген):</b></p>${weak.length ? weak.map((y) => `<div class="srow"><div class="stitle"><a href="./#/skill/${y.id}" target="_blank">${code(y.id)}</a> ${esc(titles[y.id] || "")}</div><b class="pv">${y.sc}/100</b></div>`).join("") : '<p class="okmsg">Әлсіз дағды жоқ.</p>'}`;
  };
}
$("pgf").addEventListener("change", renderPractice); $("pso").addEventListener("change", renderPractice);


// ---- roster editor
function rosterUI() {
  const R = roster(), cur = $("rg").value;
  $("rg").innerHTML = Object.keys(R).sort().map((g) => `<option value="${esc(g)}">${esc(g)} (${R[g].length})</option>`).join("") + `<option value="+">＋ Жаңа топ</option>`;
  $("rg").value = Object.keys(R).includes(cur) ? cur : (Object.keys(R)[0] || "+");
  const isNew = $("rg").value === "+";
  $("rgn").style.display = isNew ? "" : "none"; $("rn").value = isNew ? "" : R[$("rg").value].join("\n");
  $("rdel").style.display = isNew ? "none" : "";
}
$("rg").addEventListener("change", rosterUI);
$("rsave").addEventListener("click", () => {
  const R = roster(), g = $("rg").value === "+" ? $("rgn").value.trim() : $("rg").value;
  const names = [...new Set($("rn").value.split(/\r?\n/).map((x) => x.replace(/^\s*\d+[.)]\s*/, "").trim()).filter(Boolean))];
  if (!g) { $("rmsg").textContent = "Топ атын жазыңыз (мысалы 6А)."; return; }
  if (!names.length) { $("rmsg").textContent = "Оқушылар тізімін жазыңыз (әр аты жаңа жолдан)."; return; }
  R[g] = names; store.set("sanzhol.roster", R); $("rg").value = g; $("rgn").value = "";
  $("rmsg").textContent = `Сақталды: ${g} — ${names.length} оқушы. Бұрын жүктелген нәтижелердегі аттар тізімге сәйкестендірілмейді; келесі жүктеулерден бастап автоматты түрде сәйкестендіріледі.`;
  rosterUI(); render(); renderPractice(); bkInfo();
});
$("rdel").addEventListener("click", () => { const R = roster(), g = $("rg").value; if (g === "+" || !confirm(`«${g}» тобының тізімін жою керек пе? (нәтижелер өшпейді)`)) return; delete R[g]; store.set("sanzhol.roster", R); rosterUI(); render(); renderPractice(); });

// ---- backup: one file with every test and every student result
const today = () => new Date().toISOString().slice(0, 10);
function bkInfo() {
  const R = results(), n = new Set(R.map((r) => r.key)).size, last = store.get("sanzhol.diag.lastBackup", null);
  let late = "";
  if (R.length) {
    const days = last ? Math.floor((Date.now() - new Date(last)) / 864e5) : null;
    late = last ? (days >= 7 ? ` <b style="color:#c0392b">Соңғы көшірме ${days} күн бұрын — жаңасын сақтаңыз!</b>` : ` Соңғы көшірме: ${last}.`) : ` <b style="color:#c0392b">Көшірме әлі жасалмаған — сақтап қойыңыз!</b>`;
  }
  $("bkinfo").innerHTML = `Қазір: ${n} оқушы, ${tests().length} тест, ${R.length} нәтиже, ${pracList().length} жаттығу есебі.` + late;
}
function download(name, text, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name; a.click();
}
$("exp").addEventListener("click", () => {
  if (!results().length && !tests().length) { $("bkmsg").textContent = "Сақтайтын дерек жоқ."; return; }
  download(`sanzhol-copy-${today()}.json`, JSON.stringify({ app: "sanzhol", saved: today(), tests: tests(), results: results(), practice: pracList(), roster: roster() }), "application/json");
  store.set("sanzhol.diag.lastBackup", today());
  $("bkmsg").textContent = "Файл сақталды (жүктеулер папкасын қараңыз).";
  bkInfo();
});
$("csvall").addEventListener("click", () => {
  const T = Object.fromEntries(tests().map((t) => [t.id, t])), q = (v) => '"' + String(v).replace(/"/g, '""') + '"';
  const lines = [["Оқушы", "Топ", "Тест", "Күні", "Сұрақ №", "Дағды коды", "Дағды", "Дұрыс (1/0)"].map(q).join(",")];
  for (const r of results()) { const t = T[r.testId]; if (!t) continue;
    for (const it of t.items) { const a = r.answers[it.n]; if (!a) continue; lines.push([r.name, r.group, t.name, r.date, it.n, code(it.skillId), titles[it.skillId] || "", a.ok ? 1 : 0].map(q).join(",")); } }
  download(`sanzhol-results-${today()}.csv`, "\ufeff" + lines.join("\r\n"), "text/csv;charset=utf-8");
  $("bkmsg").textContent = `Кесте сақталды: ${lines.length - 1} жол (Excel-де ашыңыз).`;
});
$("imp2").addEventListener("change", async () => {
  try {
    const d = JSON.parse(await $("imp2").files[0].text());
    if (!Array.isArray(d.tests) || !Array.isArray(d.results)) throw new Error("bad");
    const ids = new Set(tests().map((t) => t.id)), newT = (d.tests || []).filter((t) => !ids.has(t.id));
    store.set("sanzhol.diag.tests", [...tests(), ...newT]);
    const key = (r) => r.testId + "|" + r.key, have = new Set(results().map(key)), newR = (d.results || []).filter((r) => !have.has(key(r)));
    store.set("sanzhol.diag.results", [...results(), ...newR]);
    const pk = (x) => x.key + "|" + x.date, hp = new Set(pracList().map(pk)), newP = (d.practice || []).filter((x) => !hp.has(pk(x)));
    store.set("sanzhol.practice", [...pracList(), ...newP]);
    const R0 = roster(); for (const [g, l] of Object.entries(d.roster || {})) R0[g] = [...new Set([...(R0[g] || []), ...l])]; store.set("sanzhol.roster", R0);
    $("bkmsg").textContent = `Қалпына келтірілді: ${newT.length} жаңа тест, ${newR.length} жаңа нәтиже (барлары қайталанбайды).`;
    refreshTests(); render(); renderPractice(); bkInfo();
  } catch { $("bkmsg").textContent = "Файл оқылмады. Санжолдан сақталған көшірме файлын таңдаңыз."; }
  $("imp2").value = "";
});
(async () => {
  try {
    const idx = await (await fetch(SZ.p("index.json") + "?v=" + (window.SANZHOL_V || ""))).json();
    for (const g of idx.grades) for (const t of g.topics) for (const s of t.skills) { titles[s.id] = s.title; diffOf[s.id] = s.difficulty || 3; }
    const cur = await (await fetch(SZ.p("curriculum.json") + "?v=" + (window.SANZHOL_V || ""))).json();
    const map = (await (await fetch(SZ.p("curriculum-map.json") + "?v=" + (window.SANZHOL_V || ""))).json()).map, sec2c = {};
    for (const g of cur.grades) for (const c of g.chapters) { chapName[c.id] = `${g.grade}-сынып · ${c.title}`; for (const x of c.sections) sec2c[x[0]] = c.id; }
    for (const id in map) chapOf[id] = sec2c[map[id][0]];
  } catch {}
  refreshTests(); rosterUI(); render(); renderPractice(); bkInfo();
})();
