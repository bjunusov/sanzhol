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
      all = all.filter((x) => !(x.testId === test.id && x.key === s.key));
      all.push({ testId: test.id, group: $("grp").value.trim(), date: test.date, key: s.key, name: s.name, answers: s.answers });
      n++;
    }
  }
  store.set("sanzhol.diag.results", all);
  $("imsg").textContent = `Жүктелді: ${n} оқушы нәтижесі.` + (n === 0 ? " Ештеңе табылмады: бағандар мен аттарды тексеріңіз." : "");
  render();
});

// ---- analysis
const cls = (c, n) => (n === 0 ? "cx" : c / n >= 0.75 ? "c2" : c / n >= 0.5 ? "c1" : "c0");
const cmpSel = new Set(); // students picked for comparison
let chapOf = {}, chapName = {}; // skill id -> chapter id; chapter id -> "5-сынып · Title"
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
function render() {
  const R = results(), T = Object.fromEntries(tests().map((t) => [t.id, t]));
  setOpts("gf", [...new Set(R.map((r) => r.group))].sort().map((g) => [g, g || "(топсыз)"]), "Барлық топ");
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
      ${mine.length ? mine.map((x, i) => skillRow(x, st[k][x], true, i + 1)).join("") : '<p class="okmsg">Барлық дағдыны жақсы орындады 👍</p>'}</details>`;
  }
  h += `</div><details class="full"><summary>3. Толық кесте (оқушы × ${multi ? "дағды" : "сұрақ"})</summary><div class="scroll"><table class="g">`;
  let ri = 0;
  if (!multi) {
    // one test: columns are the question numbers as printed; ✗ = wrong, ✓ = right
    const t = T[rows[0].testId], byKey = Object.fromEntries(rows.map((r) => [r.key, r]));
    h += `<tr><th>№</th><th>Оқушы</th><th>Жалпы</th>${t.items.map((it) => `<th title="${esc(code(it.skillId) + " " + (titles[it.skillId] || ""))}">${it.n}</th>`).join("")}</tr>`;
    for (const k of stu) {
      h += `<tr><td>${++ri}</td><td class="n">${esc(names[k])}</td><td>${Math.round(100 * tot(st[k]))}%</td>${t.items.map((it) => { const a = byKey[k] && byKey[k].answers[it.n]; return a ? (a.ok ? '<td class="c2">✓</td>' : '<td class="c0">✗</td>') : '<td class="cx">–</td>'; }).join("")}</tr>`;
    }
    h += `</table></div><p class="sub">Бағанның нөмірі — тестегі сұрақ нөмірі. Дағдысын көру үшін нөмірге меңзерді апарыңыз.</p></details>`;
  } else {
    h += `<tr><th>№</th><th>Оқушы</th><th>Жалпы</th>${skills.map((s) => `<th title="${esc(titles[s] || "")}">${code(s)}</th>`).join("")}</tr>`;
    for (const k of stu) {
      h += `<tr><td>${++ri}</td><td class="n">${esc(names[k])}</td><td>${Math.round(100 * tot(st[k]))}%</td>${skills.map((s) => { const v = st[k][s]; return v ? `<td class="${cls(v.c, v.n)}">${v.c}/${v.n}</td>` : '<td class="cx">–</td>'; }).join("")}</tr>`;
    }
    h += `</table></div><p class="sub">Тақырыбын көру үшін бағанның үстіне меңзерді апарыңыз.</p></details>`;
  }
  $("out").innerHTML = h;
  $("mk").onclick = () => { store.set("sanzhol.diag.preselect", weak.slice(0, 15)); location.href = "diag.html"; };
}
$("out").addEventListener("click", (e) => {
  const c = e.target.closest("[data-cmp]"); if (!c) return;
  const k = c.dataset.cmp;
  if (!k) cmpSel.clear(); else if (cmpSel.has(k)) cmpSel.delete(k); else if (cmpSel.size < 6) cmpSel.add(k);
  render();
});
FIL.forEach((x) => $(x).addEventListener(x === "sq" ? "input" : "change", render));
$("exp").addEventListener("click", () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify({ tests: tests(), results: results() })], { type: "application/json" }));
  a.download = "sanzhol-diagnostics-backup.json"; a.click();
});
$("imp2").addEventListener("change", async () => {
  try {
    const d = JSON.parse(await $("imp2").files[0].text());
    const ids = new Set(tests().map((t) => t.id));
    store.set("sanzhol.diag.tests", [...tests(), ...(d.tests || []).filter((t) => !ids.has(t.id))]);
    const key = (r) => r.testId + "|" + r.key;
    const have = new Set(results().map(key));
    store.set("sanzhol.diag.results", [...results(), ...(d.results || []).filter((r) => !have.has(key(r)))]);
    refreshTests(); render();
  } catch { alert("Файл оқылмады."); }
});
(async () => {
  try {
    const idx = await (await fetch("content/index.json?v=" + (window.SANZHOL_V || ""))).json();
    for (const g of idx.grades) for (const t of g.topics) for (const s of t.skills) titles[s.id] = s.title;
    const cur = await (await fetch("content/curriculum.json?v=" + (window.SANZHOL_V || ""))).json();
    const map = (await (await fetch("content/curriculum-map.json?v=" + (window.SANZHOL_V || ""))).json()).map, sec2c = {};
    for (const g of cur.grades) for (const c of g.chapters) { chapName[c.id] = `${g.grade}-сынып · ${c.title}`; for (const x of c.sections) sec2c[x[0]] = c.id; }
    for (const id in map) chapOf[id] = sec2c[map[id][0]];
  } catch {}
  refreshTests(); render();
})();
