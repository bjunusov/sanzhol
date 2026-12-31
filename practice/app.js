const OOPS = (t) => `<div class="sumhd" style="margin-top:20px"><div class="mas">${MAS("sad")}</div><div class="bub" style="margin:0;flex:1">${t}</div></div>`;
const MAS = (m) => (window.SanzholMascot ? SanzholMascot.svg(m) : "🦅");
// Санжол platform: grades -> topics -> skills -> endless practice with a mastery meter.
const E = window.SanzholEngine;
const app = document.getElementById("app");
const store = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
const progress = store.get("sanzhol.progress", {}); // skillId -> { score, mastered }
const { rich, frac } = window.SZMath; // fractions, powers, indexes: mathtext.js
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
// "as01-3" -> "AS01.3" (the code used in the teacher's files and Excel index)
const DIFF = ["", "Өте жеңіл", "Жеңіл", "Орташа", "Күрделі", "Өте күрделі"];
const dots = (n) => n ? `<span class="dif" title="Күрделілігі: ${DIFF[n]}">${"●".repeat(n)}<i>${"●".repeat(5 - n)}</i></span>` : "";
const code = (id) => id.replace("-", ".").toUpperCase();
const fig = (q) => window.SanzholFigure.svg(q.figure); // picture of a question, "" if it has none
const cache = {}, coming = {}; // coming: files on their way, so that nobody asks for the same file twice
async function load(path) {
  return cache[path] || (coming[path] ||= (async () => {
    try {
      const early = window.__szEarly || {}, e = await early[path]; delete early[path]; // index.html may have asked for it already
      const r = e && e.ok ? e : await fetch(path + "?v=" + (window.SANZHOL_V || ""));
      if (!r.ok) throw new Error(path + " (" + r.status + ")");
      return (cache[path] = await r.json());
    } finally { delete coming[path]; }
  })());
}

// a link to a skill, topic, chapter or homework of the other subject switches to that subject first
function followLink(page, a) {
  if (!a || !["skill", "topic", "chapter", "boss", "hw"].includes(page)) return false;
  let id = a;
  if (page === "hw") try { id = JSON.parse(atob(a.replace(/-/g, "+").replace(/_/g, "/"))).sk[0]; } catch (e) { return false; }
  const want = /^ph/.test(id) ? "physics" : /^kz/.test(id) ? "kazakh" : "math";
  if (want === SZ.cur()) return false;
  SZ.set(want);
  if (SZ.cur() !== want) return false; // that subject is switched off, or the browser blocks storage
  location.reload();
  return true;
}

async function route() {
  try { seasonRoll(); } catch (e) {}
  applyUi();
  const [, page, a] = location.hash.split("/");
  window.scrollTo(0, 0);
  if (followLink(page, a)) return;
  try {
    const first = !window.__szIndex, at = location.hash;
    if (first && !page && !Object.keys(progress).length) homePage({ grades: [] }); // first visit: the home page does not wait for the big list of skills
    else if (first) app.innerHTML = '<p class="sub">Жүктелуде…</p>';
    const index = await load(SZ.p("index.json") + ""); window.__szIndex = index;
    if (first && location.hash !== at) return; // the student has already gone to another screen
    if (page === "cgrade") return cGradePage(index, a);
    if (page === "chapter") return chapterPage(index, a);
    if (page === "extra") return cGradePage(index, "6");
    if (page === "grade") return gradePage(index, a);
    if (page === "topic") return topicPage(index, a);
    if (page === "skill") return skillPage(index, a);
    if (page === "review") return reviewPage(index);
    if (page === "me") return mePage(index);
    if (page === "path") return pathPage(index);
    if (page === "map") return mapPage(index);
    if (page === "cards") return cardsPage(index);
    if (page === "season") return seasonPage();
    if (page === "placement") return placementPage(index, a);
    if (page === "mistakes") return mistakesPage(index);
    if (page === "fix") return fixPage(index);
    if (page === "duel") return duelPage(index, a);
    if (page === "quiz") return quizPage(index, a);
    if (page === "team") return teamPage(a);
    if (page === "goal") return goalPage(a);
    if (page === "prize") return prizePage(a);
    if (page === "shelf") return shelfPage(a);
    if (page === "mini") return a ? miniPlay(index, a) : miniHome(index);
    if (page === "teacher") return teacherPage(index);
    if (page === "smart") return smartPage(index);
    if (page === "mix") return mixPage(index);
    if (page === "back") return mixPage(index, 3);
    if (page === "cfg") return cfgPage(a);
    if (page === "hw") return hwPage(index, a);
    if (page === "challenge") return challengePage(index, a);
    if (page === "boss") return bossRun(index, a);
    if (page === "drill") return a ? drillRun(index, a) : drillPage(index);
    homePage(index); annBox(); wgBox(); hwBox(index); return;
  } catch (e) {
    app.innerHTML = `<p class="sub">Қате: контент жүктелмеді.<br><small>${esc(e.message)}</small></p><a class="back" href="#/">← Басты бет</a>`;
  }
}

// announcements from the teacher (cloud students only): shown under the mascot bubble on the home page, cached 5 minutes
async function annBox() {
  try {
    const pr = store.get("sanzhol.profile", {}) || {}; if (!pr.cloud || !window.AuthAPI || !AuthAPI.ok || !AuthAPI.signedIn()) return;
    let c; try { c = JSON.parse(sessionStorage.getItem("sz.ann3")); } catch (e) {}
    if (!c || Date.now() - c.t > 3e5) { const [l, cal, ku] = await Promise.all([AuthAPI.rpc("stu_ann"), AuthAPI.rpc("stu_cal").catch(() => []), AuthAPI.rpc("stu_kudos").catch(() => [])]); c = { t: Date.now(), l, cal, ku }; sessionStorage.setItem("sz.ann3", JSON.stringify(c)); }
    const l = (c.l || []).slice(0, 3), cal = (c.cal || []).slice(0, 3), ku = (c.ku || []).filter((k) => Date.now() - new Date(k.created).getTime() < 14 * 864e5).slice(0, 2), b = document.querySelector(".bub"); if (!b || document.getElementById("annbox") || (!l.length && !cal.length && !ku.length)) return;
    const KK = { effort: "💪 Еңбекқорлық", progress: "📈 Өсім", help: "🤝 Көмектестің", accuracy: "🎯 Дәлдік", idea: "💡 Тапқыр ой", star: "⭐ Жұлдыз" };
    const KI = { test: "📝", olympiad: "🏆", exam: "📚", holiday: "🌴", deadline: "⏰", event: "📌" }, t0 = Math.floor(Date.now() / 864e5);
    const when = (e) => { const d = Math.floor(new Date(e.start + "T00:00:00Z").getTime() / 864e5) - t0; return d < 0 ? "қазір жүріп жатыр" : d === 0 ? "бүгін" : d === 1 ? "ертең" : d + " күннен кейін"; };
    b.insertAdjacentHTML("afterend", `<div id="annbox">${ku.map((k) => `<div style="background:linear-gradient(135deg,#fff8e1,#ffe9a8);border:2px solid #f0c36d;border-radius:14px;padding:8px 12px;margin:8px 0"><b>🌟 Мұғалімнен: ${KK[k.kind] || "⭐"}!</b>${k.note ? `<div style="font-size:14px;white-space:pre-wrap;margin-top:2px">${esc(k.note)}</div>` : ""}</div>`).join("")}${l.map((x) => `<div style="background:#fffaf0;border:2px solid #f0c36d;border-radius:14px;padding:8px 12px;margin:8px 0"><b>📢 ${esc(x.title)}</b>${x.body ? `<div style="font-size:14px;white-space:pre-wrap;margin-top:2px">${esc(x.body)}</div>` : ""}<small style="display:block;color:#7a5b00">${x.whole ? "бүкіл мектепке" : "тобыңызға"}</small></div>`).join("")}${cal.length ? `<div style="background:#f4f8fd;border:2px solid #cfe0f5;border-radius:14px;padding:8px 12px;margin:8px 0"><b>📅 Алда</b>${cal.map((e) => `<div style="font-size:14px;margin-top:3px">${KI[e.kind] || "📌"} <b>${esc(e.title)}</b> · <span style="color:#2a5ea8">${when(e)}</span> <small style="color:#5b6b7c">(${e.start.slice(8)}.${e.start.slice(5, 7)})</small></div>`).join("")}</div>` : ""}</div>`);
  } catch (e) {}
}
// homework the teacher sent to the group from the cloud: put it into the same store as link homework and show a card on the home page (cached 5 minutes)
const homeTop = () => document.getElementById("smartcard") || document.querySelector(".bub"); // boxes of the home page are added below this
async function hwBox(index) {
  try {
    const pr = store.get("sanzhol.profile", {}) || {}; if (!pr.cloud || !window.AuthAPI || !AuthAPI.ok || !AuthAPI.signedIn()) return;
    let c; try { c = JSON.parse(sessionStorage.getItem("sz.hwc")); } catch (e) {}
    if (!c || Date.now() - c.t > 3e5) { c = { t: Date.now(), l: (await AuthAPI.rpc("stu_hw")) || [] }; sessionStorage.setItem("sz.hwc", JSON.stringify(c)); }
    const defs = hwDefs(), live = new Set(c.l.map((d) => d.id)); for (const k in defs) if (defs[k].c && !live.has(k)) defs[k].x = 1; // archived by the teacher: no longer offered
    for (const d of c.l) defs[d.id] = { id: d.id, t: d.t, g: d.g, d: d.d, m: d.m, n: d.n, sk: d.sk, c: 1 }; store.set("sanzhol.hwdefs", defs); if (!c.l.length) return;
    const b = homeTop(); if (!b || document.getElementById("hwbox")) return; const today = dayKey();
    const rows = c.l.map((d) => { const def = defs[d.id], ok = def.sk.filter((x) => hwDone(def, x)).length, left = Math.ceil((new Date(def.d) - new Date(today)) / 864e5);
      const link = "#/hw/" + btoa(unescape(encodeURIComponent(JSON.stringify(def)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
      return { ok, n: def.sk.length, left, html: `<a class="card hwrow${ok === def.sk.length ? " done" : ""}" href="${link}"><b>${ok === def.sk.length ? "✅" : "📚"} ${esc(def.t)}</b><span>${ok} / ${def.sk.length} · ${left > 0 ? left + " күн қалды" : left === 0 ? "бүгін!" : "мерзімі өтті"}</span></a>` }; })
      .sort((x, y) => (x.ok === x.n) - (y.ok === y.n) || x.left - y.left).slice(0, 3);
    b.insertAdjacentHTML("afterend", `<div id="hwbox"><h2>📚 Үй тапсырмасы</h2>${rows.map((r) => r.html).join("")}</div>`);
  } catch (e) {}
}
function homePage(index) {
  const due = dueList(index).length, streak = reviewStreak(), nb = Object.keys(store.get("sanzhol.badges", {})).length;
  const tile = (href, ic, t, sub, badge) => `<a class="tile" href="${href}"><span class="ti">${ic}</span><b>${t}</b><small>${sub}</small>${badge ? `<i class="tb">${badge}</i>` : ""}</a>`;
  const hr = new Date().getHours(), hi = hr < 5 ? "Қайырлы түн" : hr < 12 ? "Қайырлы таң" : hr < 18 ? "Қайырлы күн" : "Қайырлы кеш", me = (localStorage.getItem("sanzhol.name") || "").split(" ")[0];
  app.innerHTML = `${SZ.picker()}<div class="greet"><div class="mas" title="Қыран">${MAS(streak >= 3 ? "cheer" : "happy")}</div><div class="gtx"><small>${hi}${me ? "," : "!"}</small><h1>${me ? esc(me) + "! " : ""}👋</h1></div>${streak ? `<span class="stk" title="Қатарынан күндер">🔥 ${streak}</span>` : ""}</div><div class="bub">${streak >= 3 ? `${streak} күн қатарынан! Ұша бер, Қыран сенімен! 🦅` : due ? `Қайталайтын ${due} дағды күтіп тұр. Бірге қарайық!` : "Бүгін 10 минут жаттығайық — бірге ұшамыз! ✨"}</div>${smartCard(index)}${((store.get("sanzhol.profile", {}) || {}).cloud) ? `<a class="lgn on" href="login.html">✅ Кірдің: ${esc(store.get("sanzhol.profile", {}).g || "")} тобы</a>` : `<a class="lgn" href="login.html">🔑 Карточкаң бар ма? Кіру</a><a class="lgn" href="parent.html">👪 Ата-анаға</a>`}<a class="lgn" href="help.html" style="margin-left:6px">❓</a><a class="lgn" href="exam.html" style="margin-left:6px">📝 Сынақ емтихан</a><div id="nextcard"></div><div id="plan"></div>${mistakeChip()}${fixCard(index)}${teamChip()}${goalChip()}${shelfChip()}${comebackBox()}${cfg().xp ? xpBar() : ""}${cfg().minutes ? minBox() : ""}
    <h2>Жаттығу</h2><div class="tiles main">
      ${tile("#/review", "🔁", "Қайталау", due ? due + " дағды дайын" : "әзірге жоқ", due || "")}
      ${tile("#/mix", "🔀", "Аралас", "әртүрлі тақырып")}
      ${cfg().drill === false ? "" : tile("#/drill", "⚡", "Жылдам", "60 секунд")}
    </div>
    <h2>Ойын және жетістік</h2><div class="tiles">
      ${tile("#/map", "🗺", "Карта", "тараулар жолы")}
      ${tile("#/me", "🏅", "Жетістіктер", `${nb}/${BADGES.length}${streak ? " · 🔥 " + streak : ""}`)}
      ${tile("#/mini", "🎮", "Мини-ойын", "тірі қал")}
      ${tile("#/duel", "🤝", "Доспен", "бірге жарыс")}
      ${tile("#/placement", "🎯", "Деңгейім", "қысқа тест")}
    </div>
    ${cfg().quests ? questBox() : ""}${rewardsBox()}
    ${SZ.cur() === "math" ? `<h2>Сынып таңда</h2><div class="tiles two"><a class="tile big" href="#/cgrade/1"><b>1-сынып</b><small>оқулық бойынша</small></a><a class="tile big" href="#/cgrade/2"><b>2-сынып</b><small>оқулық бойынша</small></a><a class="tile big" href="#/cgrade/3"><b>3-сынып</b><small>оқулық бойынша</small></a><a class="tile big" href="#/cgrade/4"><b>4-сынып</b><small>оқулық бойынша</small></a><a class="tile big" href="#/cgrade/5"><b>5-сынып</b><small>оқулық бойынша</small></a><a class="tile big" href="#/cgrade/6"><b>6-сынып</b><small>оқулық бойынша</small></a><a class="tile big" href="#/cgrade/7"><b>7-сынып</b><small>оқулық бойынша</small></a><a class="tile big" href="#/cgrade/8"><b>8-сынып</b><small>оқулық бойынша</small></a><a class="tile big" href="#/cgrade/9"><b>9-сынып</b><small>оқулық бойынша</small></a><a class="tile big" href="#/cgrade/10"><b>10-сынып</b><small>жаратылыстану-математика</small></a><a class="tile big" href="#/cgrade/ҚГБ 10"><b>10-сынып ҚГБ</b><small>қоғамдық-гуманитарлық</small></a><a class="tile big" href="#/cgrade/11"><b>11-сынып</b><small>жаратылыстану-математика</small></a><a class="tile big" href="#/cgrade/ҚГБ 11"><b>11-сынып ҚГБ</b><small>қоғамдық-гуманитарлық</small></a></div>` : `<h2>Сынып таңда</h2><div class="tiles two" id="subjgrades"></div>`}
    ${index.grades.map((g) => `<a class="plink" href="#/grade/${g.grade}">Барлық тақырыптар (${g.topics.filter((t) => t.skills.length).length}) →</a>`).join("")}
    <a class="card tcard" href="#/teacher"><b>👩‍🏫 Мұғалім панелі</b><span>Үй тапсырмасы, жұмыс парағы, тесттер, нәтижелер, сынып баптаулары</span></a>`;
  SZ.bindPicker(app);
  if (SZ.cur() !== "math") loadCur().then(({ cur }) => { const el = document.getElementById("subjgrades"); if (el) el.innerHTML = cur.grades.map((g) => `<a class="tile big" href="#/cgrade/${g.grade}"><b>${g.grade}-сынып</b><small>${SZ.info().title}</small></a>`).join("") || `<p class="sub">Бұл пәннің мазмұны жақында қосылады.</p>`; }).catch(() => {});
  bindChest(); nextCard(index).catch(() => {}); planBox(index); showTour(false);
}

function todayBox(index) { // "Бүгін": what needs the teacher's attention, from data saved in this browser
  const today = new Date().toISOString().slice(0, 10), dd = (d) => Math.floor((new Date(today) - new Date(d)) / 864e5);
  const reps = store.get("sanzhol.practice", []), latest = {};
  for (const x of reps) if (!latest[x.key] || x.date > latest[x.key].date) latest[x.key] = x;
  const L = Object.values(latest), R = store.get("sanzhol.roster", {}), A = store.get("sanzhol.assign", []);
  const items = [], link = (h, t) => `<a class="btn alt tl" href="${h}">${t}</a>`;
  if (!L.length && window.AuthAPI && AuthAPI.ok && AuthAPI.signedIn()) return `<div class="today"><b>📋 Бүгін</b><p class="sub">Оқушылар карточкамен кіргенде нәтижелері бұлтқа өздігінен түседі: код жинаудың қажеті жоқ.</p>${link("today.html", "✅ Бүгін не істеу керек")} ${link("early-warning.html", "🚨 Назар аудару")}</div>`;
  if (!L.length) return `<div class="today"><b>📋 Бүгін</b><p class="sub">Әзірге оқушылардың есебі жоқ. Бастау үшін: 1) оқушыларға үй тапсырмасының сілтемесін жіберіңіз; 2) олар «Жетістіктер» бетінен есеп кодын жібереді; 3) кодтарды «Нәтижелер» бетіне қойыңыз.</p>${link("homework.html", "Үй тапсырмасын жасау")} ${link("results.html", "Нәтижелер")}</div>`;
  const rows = L.map((x) => { const last = x.s.map((y) => y[3]).filter(Boolean).sort().pop() || ""; return { ...x, idle: last ? dd(last) : 999, weak: x.s.filter(SZWeak.is) }; });
  const quiet = rows.filter((r) => r.idle > 7);
  if (quiet.length) items.push(`<li>😴 <b>${quiet.length}</b> оқушы 7 күннен артық жаттықпады: ${quiet.slice(0, 4).map((r) => esc(r.name)).join(", ")}${quiet.length > 4 ? "…" : ""} ${link("results.html", "Қарау")}</li>`);
  const toks = (n) => String(n).toLowerCase().split(/\s+/).filter(Boolean), loose = (a, b) => { const A = toks(a), B = toks(b), [m, g] = A.length <= B.length ? [A, B] : [B, A]; return m.length && m.every((t) => g.includes(t)); };
  let noRep = 0; for (const g of Object.keys(R)) noRep += R[g].filter((n) => !L.some((x) => x.group === g && loose(n, x.name))).length;
  if (noRep) items.push(`<li>📭 <b>${noRep}</b> оқушы әлі есеп жібермеген. Сынып чатына еске салу жіберіңіз. ${link("results.html", "Тізім")}</li>`);
  for (const d of A.slice(-4)) {
    const grp = L.filter((x) => !d.g || x.group === d.g); if (!grp.length || !d.d) continue;
    const done = grp.filter((x) => x.hw && x.hw[d.id] && d.sk.every((k) => x.hw[d.id][k] && x.hw[d.id][k][1])).length, left = -dd(d.d);
    const when = left < 0 ? `<span style="color:#c0392b">мерзімі өтті (${-left} күн)</span>` : left <= 3 ? `мерзімі ${left} күннен кейін` : "";
    if (when) items.push(`<li>📚 «${esc(d.t)}»: <b>${done}/${grp.length}</b> оқушы орындады, ${when} ${link("results.html", "Қарау")}</li>`);
  }
  const cnt = {}; for (const r of rows) for (const y of r.weak) cnt[y[0]] = (cnt[y[0]] || 0) + 1;
  const top = Object.entries(cnt).filter(([, n]) => n >= 3).sort((a, b) => b[1] - a[1]).slice(0, 3), sk = Object.fromEntries(allSkills(index).map((x) => [x.id, x]));
  if (top.length) items.push(`<li>🚨 Көп оқушы қателескен дағдылар: ${top.map(([id, n]) => `${esc(code(id))} ${esc((sk[id] || { title: "" }).title)} (${n})`).join("; ")} ${link("results.html", "Көмектесу")}</li>`);
  const lb = store.get("sanzhol.diag.lastBackup", null), bd = lb ? dd(lb) : null;
  if (bd === null || bd > 14) items.push(`<li>💾 Сақтық көшірме ${bd === null ? "әлі жасалмаған" : bd + " күн бұрын жасалды"}. ${link("results.html", "Көшірме жасау")}</li>`);
  const newest = rows.reduce((m, r) => (r.date > m ? r.date : m), ""), age = dd(newest);
  if (age > 6) items.push(`<li>🔄 Соңғы есеп ${age} күн бұрын жүктелді. Жаңа кодтарды сұраңыз. ${link("results.html", "Жүктеу")}</li>`);
  return `<div class="today"><b>📋 Бүгін</b> <small class="sub">${rows.length} оқушы · деректер ${newest}</small>${items.length ? `<ul>${items.join("")}</ul>` : `<p class="sub">✅ Бәрі жақсы: шұғыл ештеңе жоқ.</p>`}</div>`;
}

// ---- Auto homework: next week's homework from the weakest skills of a group, one click
function autoHwBox() {
  if (window.AuthAPI && AuthAPI.ok && AuthAPI.signedIn()) return `<div class="today" style="border-color:#9bd3ac"><b>⚡ Келесі үй тапсырмасы</b><p class="sub">Сайт топтың ең әлсіз дағдыларын өзі таңдайды. Тексеріп, бір батырмамен оқушылардың басты бетіне жібересіз.</p><a class="btn" href="homework.html" style="display:block;text-align:center;text-decoration:none">Көру және жіберу</a></div>`;
  const reps = store.get("sanzhol.practice", []); if (!reps.length) return "";
  const groups = [...new Set(reps.map((x) => x.group || ""))].sort();
  return `<div class="today" style="border-color:#9bd3ac"><b>⚡ Келесі апта үшін үй тапсырмасы</b><p class="sub">Топтың ең әлсіз дағдыларынан тапсырманы өзі жасайды. Мерзімі — 7 күн.</p>
    <select id="ahg" style="font-size:16px;padding:6px">${groups.map((g) => `<option value="${esc(g)}">${esc(g || "(топсыз)")}</option>`).join("")}</select>
    <button class="btn" id="ahgo" style="margin-top:8px">Жасау</button><div id="ahout"></div></div>`;
}
function bindAutoHw(index) {
  const go = document.getElementById("ahgo"); if (!go) return;
  go.onclick = () => {
    const g = document.getElementById("ahg").value, today = new Date().toISOString().slice(0, 10), latest = {};
    for (const x of store.get("sanzhol.practice", [])) if ((x.group || "") === g && (!latest[x.key] || x.date > latest[x.key].date)) latest[x.key] = x;
    const cnt = {}; for (const r of Object.values(latest)) for (const y of r.s) if (SZWeak.is(y)) cnt[y[0]] = (cnt[y[0]] || 0) + 1;
    let ids = Object.entries(cnt).sort((a, b) => b[1] - a[1]).map(([id]) => id).filter((id) => findSkill(index, id)).slice(0, 5);
    const out = document.getElementById("ahout");
    if (ids.length < 3) { out.innerHTML = `<p class="sub">Әлсіз дағдылар аз (${ids.length}). «Үй тапсырмасы» бетінде өзіңіз таңдаңыз.</p><a class="btn alt" href="homework.html" style="display:block;text-align:center;text-decoration:none">Қолмен жасау</a>`; return; }
    const A = store.get("sanzhol.assign", []), mt = ([...A].reverse().find((d) => d.mt) || {}).mt || 45, due = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
    const d = { id: "h" + Date.now().toString(36), t: "Қайталау: " + ids.length + " дағды", g, d: due, m: "n", n: 5, mt, sk: ids };
    A.push({ ...d, created: today, auto: true }); store.set("sanzhol.assign", A);
    const link = new URL("./#/hw/" + packJ(d), location.href).href, msg = `Үй тапсырмасы (${due} дейін): ${link}`;
    out.innerHTML = `<p class="sub">Дайын: ${ids.map((id) => esc(code(id))).join(", ")}. Сілтемені оқушыларға жіберіңіз.</p><textarea readonly style="width:100%;height:70px;font:12px monospace;box-sizing:border-box">${esc(link)}</textarea>
      <a class="btn" target="_blank" style="display:block;text-align:center;text-decoration:none" href="https://wa.me/?text=${encodeURIComponent(msg)}">WhatsApp</a>`;
  };
}
function teacherPage(index) {
  const T = (href, ic, t, sub) => `<a class="ttile" href="${href}"><span class="ti">${ic}</span><b>${t}</b><small>${sub}</small></a>`;
  app.innerHTML = `<a class="back" href="#/">← Басты бет</a><h1>👩‍🏫 Мұғалім панелі</h1><div class="sumhd"><div class="mas">${MAS("happy")}</div><div class="bub" style="margin:0;flex:1">Қыран көмектеседі: үй тапсырмасын жасаңыз немесе сабақта тікелей ойын бастаңыз!</div></div>${todayBox(index)}${autoHwBox()}
    <a class="live-hero" href="live-host.html"><span>📱</span><div><b>Тікелей сабақ</b><small>Сұрақ проекторда, оқушылар телефонынан PIN арқылы жауап береді</small></div><i>Бастау →</i></a>
    <h2>Тапсыру</h2><div class="tgrid">${T("homework.html", "📚", "Үй тапсырмасы", "сілтеме, мерзімімен")}${T("worksheet.html", "📝", "Жұмыс парағы", "қағазға басып шығару")}${T("diag.html", "🧪", "Диагностикалық тест", "тест пен кілт")}${T("scan.html", "📷", "Жауап парағы", "сканерлеу")}</div>
    <h2>Сабақта ойнау</h2><div class="tgrid">${T("game-hub.html", "🎮", "Сынып ойындары", "22 ойын, проекторға")}${T("jeopardy.html", "🔲", "Тақырыптар торы", "Jeopardy")}${T("board.html", "📽", "Тақта ойыны", "командалық")}${T("quiz.html", "🎯", "Сынып викторинасы", "Kahoot сияқты")}</div>
    <h2>Нәтиже және талдау</h2><div class="tgrid">${T("analytics.html", "📈", "Аналитика", "барлық есептер бір жерде")}${T("results.html", "📊", "Нәтижелер", "жаттығу, әлсіз дағдылар")}${T("class-heatmap.html", "🗺", "Сынып картасы", "кімге не қиын")}${T("early-warning.html", "🚨", "Назар аудару", "кімге көмек керек")}${T("group-trends.html", "📊", "Топтарды салыстыру", "апталық өсу")}${T("live-results.html", "📈", "Тікелей ойын нәтижесі", "сақталған ойындар")}${T("class-report.html", "🏫", "Сынып есебі", "әкімшілікке")}${T("school-live.html", "🏫", "Мектеп тақтасы", "бұлттан, тікелей")}${T("school-monthly.html", "🗓", "Айлық есеп", "әкімшілікке, PDF")}${T("school-report.html", "🏛", "Мектеп шолуы", "барлық топ бір бетте")}${T("account.html", "🔑", "Кабинет", "топтар, логин карталары")}</div>
    <h2>Қызықтыру</h2><div class="tgrid">${T("trophies.html", "🏆", "Кубоктар", "сынып сөресі")}${T("class-goal.html", "🌡", "Ортақ мақсат", "термометр")}${T("teams.html", "👥", "Командалар", "теңдестірілген")}${T("class-settings.html", "⚙️", "Баптаулар", "сыйлықтар")}${T("certificate.html", "📜", "Сертификат", "басып шығару")}</div>
    <h2>Мазмұн</h2><div class="tgrid">${T("studio.html", "🛠", "Контент студиясы", "дағдыларды өңдеу")}</div>`;
  bindAutoHw(index);
}

const avgD = (t) => t.skills.reduce((a, s) => a + (s.difficulty || 0), 0) / t.skills.length;
function gradePage(index, grade) {
  const g = index.grades.find((x) => String(x.grade) === grade);
  if (!g) return homePage(index);
  app.innerHTML = `<a class="back" href="#/">← Басты бет</a><h1>Барлық тақырыптар</h1><p class="sub">${grade === "1" || grade === "2" || grade === "3" || grade === "4" || grade === "7" || grade === "8" || grade === "9" || grade === "10" || grade === "11" ? `${grade}-сынып` : "5 және 6-сынып"}, оқулықтан тыс есептер де осында</p>` +
    g.topics.filter((t) => t.skills.length).sort((a, b) => avgD(a) - avgD(b)).map((t) => `<a class="card" href="#/topic/${t.id}"><b>${esc(t.title)}</b>${t.about ? `<span>${esc(t.about)}</span>` : ""}</a>`).join("");
}

// ---------- Curriculum view: chapters of the grade 5/6 textbooks -> sections -> skills ----------
async function loadCur() { const [cur, m] = await Promise.all([load(SZ.p("curriculum.json")), load(SZ.p("curriculum-map.json"))]); return { cur, map: m.map }; }
function skillCardOf(s) {
  const p = progress[s.id] || { score: 0 };
  return `<a class="card" href="#/skill/${s.id}">
      <em>${p.mastered ? "🏅 игерілді" : p.score ? p.score + "/100" : ""}</em><b><span class="code">${code(s.id)}</span> ${esc(s.title)}</b>
      ${dots(s.difficulty)}<div class="mini"><i style="width:${p.mastered ? 100 : p.score || 0}%"></i></div></a>`;
}
const byDiff = (x, y) => (x.difficulty || 0) - (y.difficulty || 0) || x.id.localeCompare(y.id, "en", { numeric: true });
function allSkills(index) { const a = []; for (const g of index.grades) for (const t of g.topics) for (const s of t.skills) a.push({ ...s, topic: t.title }); return a; }
// a curriculum section may list its own skill ids (third element), so one skill can sit in two textbooks
const inSec = (map, sec) => (s) => sec[2] ? sec[2].includes(s.id) : map[s.id] && map[s.id][0] === sec[0];
async function cGradePage(index, grade) {
  grade = decodeURIComponent(grade);
  const { cur, map } = await loadCur();
  const g = cur.grades.find((x) => String(x.grade) === grade);
  if (!g) return homePage(index);
  const count = {};
  for (const id in map) { const sec = map[id][0]; count[sec] = (count[sec] || 0) + 1; }
  app.innerHTML = `<a class="back" href="#/">← Басты бет</a><h1>${g.grade}-сынып</h1><p class="sub">Тарауды таңда</p>` +
    g.chapters.map((c) => { const n = c.sections.reduce((a, sc) => a + ((sc[2] ? sc[2].length : count[sc[0]] || 0)), 0); const all = allSkills(index); const ids = new Set(); c.sections.forEach((sc) => all.filter(inSec(map, sc)).forEach((s) => ids.add(s.id))); const done = [...ids].filter((id) => (progress[id] || {}).mastered).length, pc = ids.size ? Math.round((100 * done) / ids.size) : 0;
      return n ? `<a class="card chap" href="#/chapter/${c.id}"><b>${esc(c.title)}</b><span>${n} дағды${done ? ` · <b class="okc">${done} меңгерілді</b>` : ""}</span><i class="cbar"><u style="width:${pc}%"></u></i></a>` : ""; }).join("");
}
async function chapterPage(index, id) {
  const { cur, map } = await loadCur();
  let ch, grade;
  for (const g of cur.grades) { const c = g.chapters.find((x) => x.id === id); if (c) { ch = c; grade = g.grade; } }
  if (!ch) return homePage(index);
  const skills = allSkills(index);
  let body = "";
  for (const sec of ch.sections) {
    const [sid, title] = sec, list = skills.filter(inSec(map, sec)).sort(byDiff);
    if (!list.length) continue;
    const done = list.filter((s) => (progress[s.id] || {}).mastered).length;
    const open = JSON.parse(sessionStorage.getItem("openSecs") || "[]").includes(sid) || ch.sections.length === 1;
    body += `<details class="sec" data-sid="${sid}"${open ? " open" : ""}><summary class="sub-h">${esc(title)}<small>${done}/${list.length}</small></summary>` + list.map(skillCardOf).join("") + `</details>`;
  }
  app.innerHTML = `<a class="back" href="#/cgrade/${grade}">← ${grade}-сынып</a><h1>${esc(ch.title)}</h1><p class="sub">Дағдыны таңда</p>` + (body || `<p class="sub">Әзірге дағды жоқ.</p>`);
  app.querySelectorAll("details.sec").forEach((d) => d.addEventListener("toggle", () => {
    const set = new Set(JSON.parse(sessionStorage.getItem("openSecs") || "[]"));
    d.open ? set.add(d.dataset.sid) : set.delete(d.dataset.sid);
    sessionStorage.setItem("openSecs", JSON.stringify([...set]));
  }));
}
async function extraPage(index) {
  const { cur, map } = await loadCur();
  const skills = allSkills(index);
  let body = "";
  for (const ch of cur.extra.chapters) {
    let part = "";
    for (const [sid, title] of ch.sections) {
      const list = skills.filter((s) => map[s.id] && map[s.id][0] === sid).sort(byDiff);
      if (list.length) part += `<h3 class="sub-h">${esc(title)}<small>${list.length}</small></h3>` + list.map(skillCardOf).join("");
    }
    if (part) body += `<h2 class="sec-h">${esc(ch.title)}</h2>` + part;
  }
  app.innerHTML = `<a class="back" href="#/">← Басты бет</a><h1>Қосымша тақырыптар</h1><p class="sub">Оқулықтан тыс дағдылар</p>` + body;
}

function findTopic(index, id) {
  for (const g of index.grades) { const t = g.topics.find((x) => x.id === id); if (t) return { ...t, grade: g.grade }; }
}
function findSkill(index, id) {
  for (const g of index.grades) for (const t of g.topics) { const s = t.skills.find((x) => x.id === id); if (s) return { ...s, topic: t, grade: g.grade }; }
}

function topicPage(index, id) {
  const t = findTopic(index, id);
  if (!t) return homePage(index);
  const card = (s) => {
    const p = progress[s.id] || { score: 0 };
    return `<a class="card" href="#/skill/${s.id}">
        <em>${p.mastered ? "🏅 игерілді" : p.score ? p.score + "/100" : ""}</em><b><span class="code">${code(s.id)}</span> ${esc(s.title)}</b>
        ${dots(s.difficulty)}<div class="mini"><i style="width:${p.mastered ? 100 : p.score || 0}%"></i></div></a>`;
  };
  // Easiest first; same difficulty -> lowest code first
  const byCode = (x, y) => (x.difficulty || 0) - (y.difficulty || 0) || x.id.localeCompare(y.id, "en", { numeric: true });
  let body = "";
  // Subtopics: a topic may list "groups"; each skill says which group it belongs to.
  // Sections keep their order; inside a section, subtopics go from easiest to hardest (average difficulty).
  const avg = (g) => { const l = t.skills.filter((s) => s.group === g.id); return l.length ? l.reduce((a, s) => a + (s.difficulty || 0), 0) / l.length : 99; };
  const rawGroups = t.groups || [];
  const secOrder = [];
  rawGroups.forEach((g) => { if (!secOrder.includes(g.section)) secOrder.push(g.section); });
  const groups = rawGroups.map((g, i) => ({ g, i })).sort((x, y) => secOrder.indexOf(x.g.section) - secOrder.indexOf(y.g.section) || avg(x.g) - avg(y.g) || x.i - y.i).map((x) => x.g);
  const loose = t.skills.filter((s) => !groups.some((g) => g.id === s.group));
  if (loose.length) body += [...loose].sort(byCode).map(card).join("");
  let section = null;
  for (const g of groups) {
    const list = t.skills.filter((s) => s.group === g.id).sort(byCode);
    if (!list.length) continue;
    const done = list.filter((s) => (progress[s.id] || {}).mastered).length;
    if (g.section && g.section !== section) { section = g.section; body += `<h2 class="sec-h">${esc(section)}</h2>`; }
    body += `<h3 class="sub-h"><span class="code">${g.id.toUpperCase()}</span> ${esc(g.title)}<small>${done}/${list.length}</small></h3>` + list.map(card).join("");
  }
  app.innerHTML = `<a class="back" href="#/grade/${t.grade}">← Барлық тақырыптар</a><h1>${esc(t.title)}</h1><p class="sub">Дағдыны таңда</p>` + body;
}

// ---------- Practice session ----------
async function stateFor(meta, id) {
  loadCur().catch(() => {}); const skill = await load("content/" + meta.file); // both at the same time
  // "back" goes to the textbook chapter the skill sits in (same structure the student browsed), not the old topic list
  let back = { href: `#/topic/${meta.topic.id}`, title: meta.topic.title, grade: meta.grade };
  try {
    const { cur, map } = await loadCur(), sec = map[id] && map[id][0];
    for (const g of cur.grades) for (const c of g.chapters) if (sec && c.sections.some((x) => x[0] === sec)) back = { href: `#/chapter/${c.id}`, title: c.title, grade: g.grade };
  } catch {}
  return { meta, back, skill, score: (progress[id] && !progress[id].mastered && progress[id].score) || 0, asked: 0, right: 0, wrong: [], q: null };
}
async function skillPage(index, id) {
  const meta = findSkill(index, id);
  if (!meta) return homePage(index);
  next(await stateFor(meta, id));
}



// ---- Streaks and badges (kept in this browser, like the rest of the progress)
const stats = Object.assign({ right: 0, asked: 0, run: 0, best: 0, reviews: 0 }, store.get("sanzhol.stats", {}));
const mastered = () => Object.values(progress).filter((p) => p.mastered).length;
// ---- XP and levels: +10 per right answer (+5 on a 5-in-a-row streak), +5 per right drill answer, +50 for a newly mastered skill
if (stats.xp === undefined) stats.xp = stats.right * 10 + mastered() * 50;
const RANKS = ["Жаңадан бастаушы", "Үйренуші", "Зерттеуші", "Есепші", "Шебер", "Данышпан", "Сарапшы", "Математик", "Профессор", "Аңыз"];
const lvlOf = (xp) => Math.floor(Math.sqrt(xp / 50)) + 1;
const rankOf = (L) => RANKS[Math.min(L, RANKS.length) - 1];
function addXP(n) {
  const L0 = lvlOf(stats.xp); stats.xp += n; store.set("sanzhol.stats", stats);
  const L1 = lvlOf(stats.xp); if (L1 > L0) toast(`🎉 <b>${L1}-деңгей!</b> ${esc(rankOf(L1))}`);
}
// ---- Comeback: a warm welcome after missed days, with an easy 3-question restart (no guilt, streak is not shown as lost)
function comebackBox() {
  const ds = [...allDays()].sort(); if (!ds.length) return "";
  const gap = Math.floor((new Date(dayKey()) - new Date(ds[ds.length - 1])) / 864e5);
  if (gap < 3) return "";
  return `<a class="card" href="#/back" style="background:#eefaf1;border-color:#9bd3ac"><b>👋 Қайта оралғаныңа қуаныштымыз!</b><span>Тек 3 жеңіл сұрақ: жаңадан бастау үшін жеткілікті</span></a>`;
}
// ---- Display settings: larger text, calm mode (no animations), high contrast. Saved on this device.
const uiPrefs = () => Object.assign({ big: 0, calm: false, hc: false }, store.get("sanzhol.ui", {}));
function applyUi() {
  const u = uiPrefs(), c = document.body.classList;
  c.toggle("big1", u.big === 1); c.toggle("big2", u.big === 2); c.toggle("calm", !!u.calm); c.toggle("hc", !!u.hc);
}
function uiBox() {
  const u = uiPrefs(), opt = (v, t) => `<button class="uibtn${u.big === v ? " on" : ""}" data-big="${v}">${t}</button>`;
  return `<h2>⚙️ Көрініс</h2><div class="uibox"><div class="uirow"><span>Мәтін өлшемі</span><div>${opt(0, "A")}${opt(1, "A+")}${opt(2, "A++")}</div></div>
    <label class="uirow"><span>Тыныш режим (анимациясыз)</span><input type="checkbox" id="ui-calm"${u.calm ? " checked" : ""}></label>
    <label class="uirow"><span>Жоғары контраст</span><input type="checkbox" id="ui-hc"${u.hc ? " checked" : ""}></label></div>`;
}
function bindUi(index) {
  const set = (o) => { store.set("sanzhol.ui", Object.assign(uiPrefs(), o)); applyUi(); };
  document.querySelectorAll(".uibtn").forEach((b) => (b.onclick = () => { set({ big: +b.dataset.big }); mePage(index); }));
  document.getElementById("ui-calm").onchange = (e) => set({ calm: e.target.checked });
  document.getElementById("ui-hc").onchange = (e) => set({ hc: e.target.checked });
}
// ---- Study with a friend: both students get the same 5 questions (same seed); results compared by link, no server
const mulberry = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const packJ = (o) => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unpackJ = (t) => JSON.parse(decodeURIComponent(escape(atob(t.replace(/-/g, "+").replace(/_/g, "/")))));
function duelPage(index, codeStr) {
  let d = null;
  if (codeStr) { try { d = unpackJ(codeStr); if (!d.k || !d.k.length) throw 0; } catch (e) { app.innerHTML = `<a class="back" href="#/">← Басты бет</a>${OOPS("Сілтеме дұрыс емес. Мұғалімнен жаңа сілтеме сұра.")}`; return; } }
  const myName = store.get("sanzhol.profile", {}).n || "";
  if (!d) {
    const started = Object.keys(progress).filter((id) => progress[id].last && findSkill(index, id));
    const pool = allSkills(index).filter((x) => (x.difficulty || 3) <= 2 && !started.includes(x.id)).map((x) => x.id);
    const ids = []; while (ids.length < 5 && (started.length || pool.length)) { const src = started.length && Math.random() < 0.7 ? started : pool.length ? pool : started; const id = src[Math.floor(Math.random() * src.length)]; if (!ids.includes(id) || ids.length >= started.length + pool.length) ids.push(id); if (ids.length >= started.length + pool.length) break; }
    d = { v: 1, n: myName, s: Math.floor(Math.random() * 1e9), k: ids };
  }
  const friend = !!codeStr;
  app.innerHTML = `<a class="back" href="#/">← Басты бет</a><h1>🤝 Доспен жарыс</h1>
    <p class="sub">${friend ? `<b>${esc(d.n || "Досың")}</b> сені жарысқа шақырады${d.r ? `: ол ${d.r[0]}/${d.k.length} дұрыс жауап берді, ${d.r[1]} секунд.` : "."} Екеуің де бірдей ${d.k.length} сұрақты шешесіңдер: жеңіскер — көбірек дұрыс жауап бергенің; тең болса — жылдамырағы.` : `Бірдей ${d.k.length} сұрақты екі оқушы әр телефонда шешеді. Алдымен өзің ойна, содан кейін сілтемені досыңа жібер: ол да ойнап, нәтижелер салыстырылады.`}</p>
    <label class="sub">Атың<input id="dn" class="num" style="width:100%;box-sizing:border-box;margin:4px 0 12px" value="${esc(friend ? myName : d.n)}"></label>
    <button class="btn" id="dgo">Бастау</button>`;
  document.getElementById("dgo").onclick = () => {
    const nm = document.getElementById("dn").value.trim() || "Оқушы";
    store.set("sanzhol.profile", Object.assign(store.get("sanzhol.profile", {}), { n: nm }));
    reviewNext({ index, queue: d.k, i: -1, res: [], retried: new Set(), duel: { d, me: nm, friend, t0: Date.now() } });
  };
}
function duelSummary(R) {
  const { d, me, friend, t0 } = R.duel, right = R.res.filter((x) => x.right).length, secs = Math.round((Date.now() - t0) / 1000), n = d.k.length;
  let head = "", share;
  if (friend && d.r) {
    const win = right > d.r[0] || (right === d.r[0] && secs < d.r[1]), tie = right === d.r[0] && secs === d.r[1];
    head = `<div class="big">${tie ? "🤝" : win ? "🏆" : "💪"}</div><h2 style="text-align:center">${tie ? "Тең түсті!" : win ? "Сен жеңдің!" : "Бұл жолы " + esc(d.n || "дос") + " жеңді"}</h2>
      <table class="g" style="margin:10px auto"><tr><th></th><th>Дұрыс</th><th>Секунд</th></tr><tr><td>${esc(me)}</td><td>${right}/${n}</td><td>${secs}</td></tr><tr><td>${esc(d.n || "Дос")}</td><td>${d.r[0]}/${n}</td><td>${d.r[1]}</td></tr></table>`;
    share = `Санжол жарысы: ${me} ${right}/${n} (${secs} с) — ${d.n || "дос"} ${d.r[0]}/${n} (${d.r[1]} с)`;
  } else {
    const link = new URL("./#/duel/" + packJ({ v: 1, n: me, s: d.s, k: d.k, r: [right, secs] }), location.href).href;
    head = `<div class="big">${right >= n * 0.8 ? "👍" : "💪"}</div><div class="score">${right} / ${n}</div><p class="sub" style="text-align:center">${secs} секунд. Енді досыңа сілтеме жібер!</p>`;
    share = `Санжолда жарысайық! Мен ${right}/${n} жинадым (${secs} с). Жеңіп көр: ${link}`;
  }
  app.innerHTML = `${head}<a class="btn" style="display:block;text-align:center;text-decoration:none;margin-top:10px" target="_blank" href="https://wa.me/?text=${encodeURIComponent(share)}">WhatsApp-қа жіберу</a>
    <button class="btn alt" id="dcp">Көшіру</button><a class="btn alt" style="display:block;text-align:center;text-decoration:none" href="#/">Басты бет</a>`;
  document.getElementById("dcp").onclick = async () => { try { await navigator.clipboard.writeText(share); document.getElementById("dcp").textContent = "Көшірілді ✓"; } catch (e) { prompt("Көшіріңіз:", share); } };
  addXP(10);
}
// ---- Daily reminder: downloads a calendar file with a repeating daily event and an alarm
function remBox() {
  return `<h2>⏰ Күнделікті еске салу</h2><div class="uibox"><div class="uirow"><span>Жаттығу уақыты</span><input type="time" id="remt" value="${esc(store.get("sanzhol.remTime", "17:00"))}" style="font-size:18px;padding:6px"></div>
    <div class="uirow"><button class="btn" id="remgo" style="margin:0">Күнтізбеге қосу</button></div><p class="sub" style="margin:4px 0 8px">Телефонның күнтізбесіне күн сайын қайталанатын еске салғыш қосылады. Файлды ашқанда «Қосу» батырмасын басыңыз.</p></div>`;
}
function bindRem() {
  const go = document.getElementById("remgo"); if (!go) return;
  go.onclick = () => {
    const t = document.getElementById("remt").value || "17:00", [h, m] = t.split(":").map(Number); store.set("sanzhol.remTime", t);
    const d = new Date(), p2 = (n) => String(n).padStart(2, "0"), ymd = `${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}`, end = new Date(2000, 0, 1, h, m + 15);
    const url = new URL("./", location.href).href, stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
    const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Sanzhol//KK", "CALSCALE:GREGORIAN", "BEGIN:VEVENT", "UID:sanzhol-daily-reminder@sanzhol", `DTSTAMP:${stamp}`,
      `DTSTART:${ymd}T${p2(h)}${p2(m)}00`, `DTEND:${ymd}T${p2(end.getHours())}${p2(end.getMinutes())}00`, "RRULE:FREQ=DAILY", "SUMMARY:Санжол: 10 минут жаттығу", `DESCRIPTION:Бүгінгі қайталау мен күндік мақсатты орында. ${url}`, `URL:${url}`,
      "BEGIN:VALARM", "TRIGGER:PT0M", "ACTION:DISPLAY", "DESCRIPTION:Санжол: жаттығу уақыты!", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" })); a.download = "sanzhol-eske-salu.ics"; document.body.appendChild(a); a.click(); a.remove();
    go.textContent = "Файл жүктелді ✓";
  };
}
// ---- Class quiz (Kahoot-style, no server): same questions for everybody, timed, speed + streak points; result code goes to the teacher
function quizPage(index, codeStr) {
  let d; try { d = unpackJ(codeStr); if (!d.k || !d.k.length || !d.n) throw 0; } catch (e) { app.innerHTML = `<a class="back" href="#/">← Басты бет</a>${OOPS("Сілтеме дұрыс емес. Мұғалімнен жаңа сілтеме сұра.")}`; return; }
  const prof = store.get("sanzhol.profile", {});
  app.innerHTML = `<a class="back" href="#/">← Басты бет</a><h1>🎯 ${esc(d.t)}</h1>
    <p class="sub">${d.n} сұрақ, әрқайсысына ${d.sec} секунд. Жылдам әрі дұрыс жауап көп ұпай береді, қатарынан дұрыс жауап қосымша ұпай. Кідіртуге болмайды!</p>
    <label class="sub">Аты-жөнің<input id="qn" class="num" style="width:100%;box-sizing:border-box;margin:4px 0 12px" value="${esc(prof.n || "")}"></label>
    <button class="btn" id="qgo">Бастау</button>`;
  document.getElementById("qgo").onclick = () => {
    const me = document.getElementById("qn").value.trim(); if (!me) { document.getElementById("qn").focus(); return; }
    store.set("sanzhol.profile", Object.assign(prof, { n: me }));
    const queue = Array.from({ length: d.n }, (_, i) => d.k[i % d.k.length]);
    reviewNext({ index, queue, i: -1, res: [], retried: new Set(), quiz: { d, me, pts: 0, streak: 0, ok: 0, t0: Date.now(), qt: 0, timer: null, cur: null } });
  };
}
function quizStartTimer(s) {
  const Q = s.review.quiz; Q.cur = s; Q.qt = Date.now(); clearTimeout(Q.timer);
  app.insertAdjacentHTML("afterbegin", `<div class="qtimer" id="qtimer"><i style="width:100%"></i></div>`);
  const bar = document.querySelector("#qtimer i"); requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.transition = `width ${Q.d.sec}s linear`; bar.style.width = "0%"; }));
  Q.timer = setTimeout(() => { if (!s.done && Q.cur === s && document.getElementById("qtimer")) answer(s, "__t", null); }, Q.d.sec * 1000);
}
function quizScore(s, right, timeout) { // returns the HTML note for this question
  const Q = s.review.quiz; clearTimeout(Q.timer);
  const el = Math.min(Q.d.sec * 1000, Date.now() - Q.qt); let gain = 0;
  if (right) { Q.streak++; Q.ok++; gain = Math.round(1000 * (1 - el / (2 * Q.d.sec * 1000))) + Math.min(Q.streak - 1, 5) * 100; } else Q.streak = 0;
  Q.pts += gain;
  return `<div class="fb ${right ? "good" : "miss"}">${timeout ? "⏰ Уақыт бітті. " : ""}${right ? `+${gain} ұпай${Q.streak > 1 ? ` · 🔥 ${Q.streak} қатар` : ""}` : "0 ұпай"} <small style="float:right">${Q.pts}</small></div>`;
}
async function quizSummary(R) {
  const Q = R.quiz, N = R.queue.length, tt = Math.round((Date.now() - Q.t0) / 1000);
  const rep = { q: Q.d.id, n: Q.me, g: Q.d.g || "", sc: Q.pts, ok: Q.ok, N, tt };
  const b64u = (u8) => btoa(String.fromCharCode(...u8)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const codeStr = "QZ1." + b64u(new TextEncoder().encode(JSON.stringify(rep))), msg = `Санжол викторинасы «${Q.d.t}»: ${Q.me} — ${Q.pts} ұпай (${Q.ok}/${N})\n${codeStr}`;
  addXP(Math.min(60, Math.round(Q.pts / 200)));
  app.innerHTML = `<div class="big">${Q.ok >= N * 0.8 ? "🏆" : "💪"}</div><div class="score">${Q.pts} ұпай</div><p class="sub" style="text-align:center">${Q.ok} / ${N} дұрыс · ${tt} секунд</p>
    <p class="sub">Мына кодты мұғалімге жібер: ол жеңімпаздар тақтасын көрсетеді.</p><textarea id="qzc" readonly style="width:100%;height:80px;font:12px monospace;box-sizing:border-box">${esc(codeStr)}</textarea>
    <a class="btn" target="_blank" style="display:block;text-align:center;text-decoration:none" href="https://wa.me/?text=${encodeURIComponent(msg)}">WhatsApp</a><button class="btn alt" id="qzcp">Көшіру</button>
    <a class="btn alt" style="display:block;text-align:center;text-decoration:none" href="#/">Басты бет</a>`;
  document.getElementById("qzcp").onclick = async () => { try { await navigator.clipboard.writeText(codeStr); document.getElementById("qzcp").textContent = "Көшірілді ✓"; } catch (e) { document.getElementById("qzc").select(); } };
}
// ---- Teams (student side): open the teacher's team link, pick your name, see your team on the home page
function teamPage(codeStr) {
  let d; try { d = unpackJ(codeStr); if (!d.t || !d.t.length) throw 0; } catch (e) { app.innerHTML = `<a class="back" href="#/">← Басты бет</a>${OOPS("Сілтеме дұрыс емес. Мұғалімнен жаңа сілтеме сұра.")}`; return; }
  app.innerHTML = `<a class="back" href="#/">← Басты бет</a><h1>👥 Командалар</h1><p class="sub">${esc(d.g || "")} тобы. Өз атыңды бас:</p>` +
    d.t.map((t, i) => `<div class="card" style="border-color:${esc(t.c)}"><b>${esc(t.e)} ${esc(t.n)}</b>${t.m.map((m) => `<button class="btn alt tmbtn" data-i="${i}" data-n="${esc(m)}" style="margin:4px 0">${esc(m)}</button>`).join("")}</div>`).join("");
  app.querySelectorAll(".tmbtn").forEach((b) => (b.onclick = () => { const t = d.t[+b.dataset.i]; store.set("sanzhol.myteam", { g: d.g, e: t.e, n: t.n, c: t.c, m: t.m, me: b.dataset.n }); store.set("sanzhol.profile", Object.assign(store.get("sanzhol.profile", {}), { n: b.dataset.n, g: d.g })); location.hash = "#/"; }));
}
function teamChip() {
  const t = store.get("sanzhol.myteam", null); if (!t) return "";
  return `<div class="card" style="border-color:${esc(t.c)};background:#fff"><b>${esc(t.e)} ${esc(t.n)} командасы</b><span>${t.m.map((m) => (m === t.me ? "<u>" + esc(m) + "</u>" : esc(m))).join(", ")}</span><span style="display:block;margin-top:4px">Апталық мақсатқа бәрі қосылса, команда жеңеді! 💪</span></div>`;
}
// ---- Class goal thermometer (student side): snapshot link from the teacher, shown on the home page
function goalPage(codeStr) {
  let d; try { d = unpackJ(codeStr); if (!d.tg) throw 0; } catch (e) { app.innerHTML = `<a class="back" href="#/">← Басты бет</a>${OOPS("Сілтеме дұрыс емес. Мұғалімнен жаңа сілтеме сұра.")}`; return; }
  store.set("sanzhol.goalsnap", d); location.hash = "#/";
}
function goalChip() {
  const d = store.get("sanzhol.goalsnap", null); if (!d) return "";
  const pc = Math.min(100, Math.round((100 * d.cur) / d.tg));
  return `<div class="card" style="background:#fff"><b>🌡 Сыныптың ортақ мақсаты</b><span>${d.cur} / ${d.tg} ${esc(d.t)} · ${pc >= 100 ? "🎉 орындалды!" : "мерзімі " + esc(d.un)}</span><div class="mini" style="margin-top:8px;height:14px"><i style="width:${pc}%"></i></div>${d.rw ? `<span style="display:block;margin-top:6px">🎁 ${esc(d.rw)}</span>` : ""}<small class="sub">Деректер: ${esc(d.asof)}. Әрбір дұрыс жауап бүкіл сыныпқа көмектеседі!</small></div>`;
}
// ---- Collectible cards: one animal card per chapter; rarity grows with the share of mastered skills (1+ = bronze, 50% = silver, 100% = gold)
const CARD_ANIMALS = ["🦁", "🐯", "🐺", "🦅", "🐼", "🦊", "🐘", "🦒", "🐬", "🦉", "🐻", "🦄", "🐉", "🦋", "🐢", "🦓", "🐧", "🦈", "🐆", "🦜", "🐨", "🦦", "🦔", "🐙"];
const CARD_TIERS = [["", "Жабық"], ["bronze", "Қола"], ["silver", "Күміс"], ["gold", "Алтын"]];
const cardTier = (done, tot) => (!done ? 0 : done >= tot ? 3 : done * 2 >= tot ? 2 : 1);
async function cardsPage(index) {
  const P = await pathData(index), seen = store.get("sanzhol.cardseen", {}), next = { ...seen };
  let h = 0, got = 0, gold = 0;
  const cards = P.map((c, i) => {
    const done = c.skills.filter((x) => isDone(x.id)).length, tot = c.skills.length, t = cardTier(done, tot), an = CARD_ANIMALS[[...c.chap.id].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7) % CARD_ANIMALS.length];
    if (t) got++; if (t === 3) gold++; const fresh = t > (seen[c.chap.id] || 0); next[c.chap.id] = t;
    return { grade: c.grade, t, html: `<a class="ccard ${CARD_TIERS[t][0]}${fresh ? " fresh" : ""}" href="#/chapter/${c.chap.id}"><i>${t ? an : "❓"}</i><b>${esc(c.chap.title)}</b><span>${t ? CARD_TIERS[t][1] + " · " : ""}${done}/${tot}</span>${fresh ? "<em>ЖАҢА!</em>" : ""}</a>` };
  });
  const pc = cards.length ? Math.round((100 * got) / cards.length) : 0, say = gold ? `${gold} алтын карточка! Қыран мақтанады! 🥇` : got ? `${got} карточка жинадың. Келесісін ашайық!` : "Бірінші дағдыны игер — бірінші карточканы аласың!";
  app.innerHTML = `<a class="back" href="#/">← Басты бет</a><h1>🃏 Карточкаларым</h1><div class="sumhd"><div class="mas">${MAS(gold ? "cheer" : got ? "happy" : "think")}</div><div class="bub" style="margin:0;flex:1">${say}</div></div>
    <div class="card" style="background:#fff"><b>${got} / ${cards.length} ашылды · 🥇 ${gold}</b><div class="mini" style="height:12px"><i style="width:${pc}%;background:linear-gradient(90deg,#ffd45c,#f0b429)"></i></div><small class="sub">Қола — бірінші дағды, күміс — тараудың жартысы, алтын — толық игерсең.</small></div>` +
    [...new Set(cards.map((c) => c.grade))].sort((x, y) => (cards.some((c) => c.grade === y && c.t) ? 1 : 0) - (cards.some((c) => c.grade === x && c.t) ? 1 : 0)).map((gr) => { const all = cards.filter((c) => c.grade === gr), own = all.filter((c) => c.t).sort((x, y) => y.t - x.t), lock = all.filter((c) => !c.t);
      return `<h2>${gr}-сынып <small class="sub">${own.length}/${all.length}</small></h2>` + (own.length ? `<div class="cgrid">${own.map((c) => c.html).join("")}</div>` : "") +
        (lock.length ? `<details class="clock"${own.length ? "" : ""}><summary>🔒 Әлі ашылмаған: ${lock.length}</summary><div class="cgrid">${lock.map((c) => c.html).join("")}</div></details>` : ""); }).join("");
  store.set("sanzhol.cardseen", next);
}
// ---- Seasons: 28-day seasons with a theme; the season medal is for EFFORT (active days), not for talent
const SEASONS = [["🌱", "Көктем бастамасы"], ["🚀", "Ғарыш экспедициясы"], ["🏔", "Тау шыңы"], ["🌊", "Мұхит тереңдігі"], ["🏰", "Ортағасыр қамалы"], ["🌋", "Жанартау"], ["🦖", "Динозавр заманы"], ["🎪", "Цирк"]];
const SEASON0 = Date.UTC(2026, 0, 5), SEASON_LEN = 28;
function seasonInfo(day = dayKey()) {
  const n = Math.floor((Date.parse(day) - SEASON0) / 864e5), id = Math.floor(n / SEASON_LEN), st = new Date(SEASON0 + id * SEASON_LEN * 864e5);
  return { id, from: st.toISOString().slice(0, 10), to: new Date(+st + (SEASON_LEN - 1) * 864e5).toISOString().slice(0, 10), left: SEASON_LEN - (n - id * SEASON_LEN), th: SEASONS[((id % SEASONS.length) + SEASONS.length) % SEASONS.length] };
}
const SEASON_TIERS = [[8, "🥉", "Қола"], [16, "🥈", "Күміс"], [24, "🥇", "Алтын"]];
const seasonDays = (si) => store.get("sanzhol.days", []).filter((d) => d >= si.from && d <= si.to).length;
const seasonMedal = (n) => SEASON_TIERS.filter((t) => n >= t[0]).pop();
function seasonRoll() { // archive finished seasons the first time the app is opened afterwards
  const cur = seasonInfo(), hist = store.get("sanzhol.seasons", {}), last = store.get("sanzhol.seasonlast", cur.id);
  for (let id = last; id < cur.id; id++) { const f = new Date(SEASON0 + id * SEASON_LEN * 864e5), si = seasonInfo(f.toISOString().slice(0, 10)), n = seasonDays(si), m = seasonMedal(n); if (n) hist[id] = { n, m: m ? m[1] : "" }; if (m) setTimeout(() => toast(`${m[1]} <b>Маусым аяқталды!</b> ${esc(si.th[1])}: ${n} белсенді күн`), 1500); }
  store.set("sanzhol.seasons", hist); store.set("sanzhol.seasonlast", cur.id);
}
function seasonPage() {
  const si = seasonInfo(), n = seasonDays(si), m = seasonMedal(n), nx = SEASON_TIERS.find((t) => n < t[0]), hist = store.get("sanzhol.seasons", {});
  app.innerHTML = `<a class="back" href="#/">← Басты бет</a><h1>${si.th[0]} Маусым: ${esc(si.th[1])}</h1><p class="sub">Маусым 4 апта (28 күн) жалғасады: ${si.from} — ${si.to}. Қалды: ${si.left} күн. Медаль күшке емес, <b>еңбекке</b> беріледі: қанша күн жаттықсаң, сонша!</p>
    <div class="card" style="background:#fff"><b>${m ? m[1] + " " + m[2] + " медаль" : "Медаль әлі жоқ"}</b><span>${n} белсенді күн · 28 күннің ішінде</span><div class="mini" style="margin:8px 0;height:16px"><i style="width:${Math.min(100, (n / 24) * 100)}%"></i></div>
      <span>${SEASON_TIERS.map((t) => `${n >= t[0] ? t[1] : "⚪"} ${t[0]} күн`).join(" · ")}</span>${nx ? `<span style="display:block;margin-top:6px">Келесі медальға ${nx[0] - n} күн қалды 💪</span>` : `<span style="display:block;margin-top:6px">🎉 Ең жоғары медаль алынды!</span>`}</div>
    <h2>Өткен маусымдар</h2>${Object.keys(hist).length ? Object.keys(hist).sort((a, b) => b - a).map((id) => { const si2 = seasonInfo(new Date(SEASON0 + id * SEASON_LEN * 864e5).toISOString().slice(0, 10)); return `<p class="sub">${si2.th[0]} ${esc(si2.th[1])} · ${hist[id].n} күн · ${hist[id].m || "—"}</p>`; }).join("") : '<p class="sub">Әлі аяқталған маусым жоқ.</p>'}`;
}
// ---- Game prizes: a team prize link from the teacher's game (XP + game medal, claimed once); never touches mastery scores
function prizePage(codeStr) {
  let d; try { d = unpackJ(codeStr); if (!d.i || !d.xp) throw 0; } catch (e) { app.innerHTML = `<a class="back" href="#/">← Басты бет</a>${OOPS("Сілтеме дұрыс емес. Мұғалімнен жаңа сілтеме сұра.")}`; return; }
  const med = store.get("sanzhol.gamemedals", []), done = med.some((x) => x.i === d.i);
  if (!done) { med.push({ i: d.i, f: d.f, m: d.m, t: d.t, d: d.d }); store.set("sanzhol.gamemedals", med.slice(-100)); addXP(Math.min(60, +d.xp || 0)); }
  app.innerHTML = `<div class="big">${esc(d.m)}</div><h1 style="text-align:center">${done ? "Сыйлық бұрын алынған" : "🎁 Сыйлық алынды!"}</h1><p class="sub" style="text-align:center">${esc(d.f)} · ${esc(d.t)} командасы · ${esc(d.d)}</p>${done ? "" : `<div class="score">+${Math.min(60, +d.xp || 0)} XP</div>`}<a class="btn" style="display:block;text-align:center;text-decoration:none" href="#/me">Жетістіктерім</a>`;
}
function gameMedalsBox() {
  const med = store.get("sanzhol.gamemedals", []); if (!med.length) return "";
  return `<h2>🎮 Ойын медальдары (${med.length})</h2><div class="card" style="background:#fff"><span style="font-size:30px;letter-spacing:4px">${med.slice(-12).reverse().map((x) => esc(x.m)).join(" ")}</span><span>Соңғысы: ${esc(med[med.length - 1].f)} · ${esc(med[med.length - 1].d)}</span></div>`;
}
// ---- Class trophy shelf (student side): snapshot link from the teacher, shown on the home page
function shelfPage(codeStr) {
  let d; try { d = unpackJ(codeStr); if (!d.t) throw 0; } catch (e) { app.innerHTML = `<a class="back" href="#/">← Басты бет</a>${OOPS("Сілтеме дұрыс емес. Мұғалімнен жаңа сілтеме сұра.")}`; return; }
  store.set("sanzhol.shelf", d); location.hash = "#/";
}
function shelfChip() {
  const d = store.get("sanzhol.shelf", null); if (!d || !d.t.length) return "";
  return `<div class="card" style="background:linear-gradient(#fff7ea,#ffe9c4);border-color:#d9a85c"><b>🏆 ${esc(d.g || "Сынып")} кубоктары (${d.t.length})</b><span style="font-size:30px;letter-spacing:3px">${d.t.slice(-8).map((x) => esc(x.i)).join(" ")}</span><span>Соңғысы: ${esc(d.t[d.t.length - 1].n)}</span></div>`;
}
// ---- Solo mini-games for phones: "Тірі қал" (3 lives, rising difficulty) and "Уақытқа қарсы" (10 questions, fastest time, +5 s per mistake)
function miniPool(index) {
  const all = []; for (const g of index.grades) for (const t of g.topics) for (const s of t.skills) all.push(s);
  const seen = all.filter((s) => (progress[s.id] || {}).last);
  return seen.length >= 6 ? seen : all.filter((s) => (s.difficulty || 3) <= 3).slice(0, 120);
}
function miniHome(index) {
  const m = store.get("sanzhol.mini", {});
  app.innerHTML = `<a class="back" href="#/">← Басты бет</a><h1>🎮 Мини-ойындар</h1><p class="sub">Қысқа ойындар: ойнап жүріп жаттығасың.</p>
    <a class="card" href="#/mini/survive" style="text-decoration:none;color:inherit"><b>❤️ Тірі қал</b><span>3 жан. Сұрақтар біртіндеп қиындай береді. Қанша дұрыс жауап бере аласың?</span><br><span>Рекордың: <b>${m.survive || 0}</b></span></a>
    <a class="card" href="#/mini/race" style="text-decoration:none;color:inherit"><b>⏱ Уақытқа қарсы</b><span>10 сұрақ, мүмкіндігінше тез. Әр қате — +5 секунд.</span><br><span>Рекордың: <b>${m.race ? m.race + " с" : "—"}</b></span></a>
    <a class="card" href="#/drill" style="text-decoration:none;color:inherit"><b>⚡ Жылдам (60 секунд)</b><span>Бір минутта қанша есеп шығарасың?</span></a>`;
}
async function miniPlay(index, mode) {
  const pool = miniPool(index), cache = {}; const S = { mode, n: 0, right: 0, lives: 3, wrong: 0, t0: Date.now(), left: 10 };
  const pickSkill = () => { let d = mode === "survive" ? Math.min(5, 1 + Math.floor(S.n / 4)) : 0; let c = d ? pool.filter((s) => (s.difficulty || 3) === d) : pool; if (!c.length) c = pool; return c[Math.floor(Math.random() * c.length)]; };
  async function nextQ() {
    let q = null, tries = 0;
    while (!q && tries++ < 30) { const meta = pickSkill(); try { const sk = cache[meta.id] || (cache[meta.id] = await load("content/" + meta.file)); const c = E.makeQuestion(sk); if (c.type === "choice" || c.type === "text" || (c.type === "number" && c.fields.length === 1)) q = c; } catch (e) {} }
    if (!q) { app.innerHTML = `<a class="back" href="#/mini">← Мини-ойындар</a>${OOPS("Сұрақ табылмады. Басқа ойынды таңда.")}`; return; }
    const head = mode === "survive" ? `<p class="sub">${"❤️".repeat(S.lives)}${"🖤".repeat(3 - S.lives)} · дұрыс: <b>${S.right}</b></p>` : `<p class="sub">Сұрақ ${S.n + 1} / 10 · ⏱ <b id="mt">0</b> с · қате: ${S.wrong}</p>`;
    let body = `<a class="back" href="#/mini">← Шығу</a>${head}<p class="q">${rich(q.text)}</p>`;
    if (q.type === "text") body += `<div class="opts one">${q.options.map((o) => `<button class="opt txt" data-t="${esc(o)}">${rich(o)}</button>`).join("")}</div>`;
    else if (q.type === "choice") body += `<div class="opts">${q.options.map((o) => `<button class="opt" data-v="${o}">${E.fmt(o)}${q.unit ? " " + esc(q.unit) : ""}</button>`).join("")}</div>`;
    else body += `<input class="num" id="mi" inputmode="decimal" autocomplete="off" style="width:100%;box-sizing:border-box"><button class="btn" id="mok" style="margin-top:8px">Жауап беру</button>`;
    app.innerHTML = body + `<div id="mmsg"></div>`;
    let done = false; const fin = (resp, btn) => { if (done) return; done = true; const ok = E.check(q, resp); S.n++; if (ok) S.right++; else if (mode === "survive") S.lives--; else S.wrong++;
      if (btn) btn.classList.add(ok ? "right" : "wrong"); document.getElementById("mmsg").innerHTML = ok ? `<div class="fb good">✅</div>` : `<div class="fb miss">❌ Дұрыс жауап: ${rich(E.correctText(q))}</div>`;
      app.querySelectorAll(".opt").forEach((x) => (x.disabled = true));
      setTimeout(() => { if ((mode === "survive" && S.lives <= 0) || (mode === "race" && S.n >= 10)) return end(); nextQ(); }, ok ? 500 : 1500); };
    app.querySelectorAll(".opt").forEach((b) => (b.onclick = () => fin(q.type === "text" ? b.dataset.t : Number(b.dataset.v), b)));
    const mi = document.getElementById("mi"); if (mi) { const go = () => fin([mi.value], null); document.getElementById("mok").onclick = go; mi.onkeydown = (e) => { if (e.key === "Enter") go(); }; mi.focus(); }
    const mt = document.getElementById("mt"); if (mt) { const iv = setInterval(() => { if (!document.getElementById("mt")) return clearInterval(iv); mt.textContent = Math.round((Date.now() - S.t0) / 1000); }, 500); }
  }
  function end() {
    const m = store.get("sanzhol.mini", {}); let line;
    if (mode === "survive") { const best = S.right > (m.survive || 0); if (best) m.survive = S.right; line = `<div class="score">${S.right}</div><p class="sub" style="text-align:center">дұрыс жауап${best && S.right ? " · 🎉 жаңа рекорд!" : ""}</p>`; addXP(Math.min(30, S.right * 2)); }
    else { const tm = Math.round((Date.now() - S.t0) / 1000) + S.wrong * 5, best = !m.race || tm < m.race; if (best) m.race = tm; line = `<div class="score">${tm} с</div><p class="sub" style="text-align:center">${S.wrong} қате (+${S.wrong * 5} с)${best ? " · 🎉 жаңа рекорд!" : " · рекорд: " + m.race + " с"}</p>`; addXP(Math.max(0, 20 - S.wrong * 4)); }
    store.set("sanzhol.mini", m);
    app.innerHTML = `<div class="big">${mode === "survive" ? "❤️" : "⏱"}</div>${line}<a class="btn" style="display:block;text-align:center;text-decoration:none" href="#/mini/${mode}" onclick="setTimeout(()=>location.reload(),0)">Қайта ойнау</a><a class="btn alt" style="display:block;text-align:center;text-decoration:none;margin-top:8px" href="#/mini">Мини-ойындар</a>`;
  }
  nextQ();
}
// ---- First-time tour: 3 short steps for a new student
const TOUR = [
  { ic: "👋", t: "Санжолға қош келдің!", x: "Мұнда ойнап жүріп жаттығасың. Басты беттегі үлкен көк батырма сені келесі қадамға апарады." },
  { ic: "⭐", t: "Жаттықсаң — ұпай жинайсың", x: "Дұрыс жауап XP береді, XP деңгейіңді өсіреді. Күнде кішкентай тапсырмалар мен қазына күтіп тұр. Қателесу — қалыпты: сайт қатеңді түсіндіріп береді." },
  { ic: "⏱", t: "Күніне 10–15 минут жеткілікті", x: "Аз, бірақ күнде жаттыққан — ең жақсы жол. Бүгінгі қайталау ескі дағдыларды естен шығармауға көмектеседі." },
];
function showTour(force) {
  if (!force && (store.get("sanzhol.tour", false) || Object.keys(progress).length || document.querySelector(".tour"))) return;
  let i = 0; const ov = document.createElement("div"); ov.className = "tour";
  const draw = () => {
    const d = TOUR[i], last = i === TOUR.length - 1;
    ov.innerHTML = `<div class="tbox"><div class="tic">${d.ic}</div><h2>${d.t}</h2><p>${d.x}</p><div class="tdots">${TOUR.map((_, k) => `<i class="${k === i ? "on" : ""}"></i>`).join("")}</div><button class="btn" id="tn">${last ? "Бастайық!" : "Әрі қарай"}</button>${last ? "" : `<button class="tskip" id="ts">Өткізіп жіберу</button>`}</div>`;
    ov.querySelector("#tn").onclick = () => { if (last) done(); else { i++; draw(); } };
    const sk = ov.querySelector("#ts"); if (sk) sk.onclick = done;
  };
  const done = () => { store.set("sanzhol.tour", true); ov.remove(); };
  document.body.appendChild(ov); draw();
}
// ---- Class settings from the teacher (a link opened once): which mechanics are on, weekly minutes, custom rewards
const cfg = () => Object.assign({ xp: true, quests: true, goal: true, drill: true, boss: true, minutes: true }, store.get("sanzhol.cfg", {}));
const REWTYPES = { min: "апталық минутты орындау", xp: "XP жинау", lvl: "деңгейге жету", mast: "дағды игеру", days: "күн қатарынан жаттығу" };
function rewardOk(r) { const v = r.v; return r.t === "min" ? weekMins() >= minTarget() : r.t === "xp" ? stats.xp >= v : r.t === "lvl" ? lvlOf(stats.xp) >= v : r.t === "mast" ? mastered() >= v : reviewStreak() >= v; }
function rewardProg(r) { const v = r.v; return r.t === "min" ? `${Math.min(weekMins(), minTarget())}/${minTarget()} мин` : r.t === "xp" ? `${Math.min(stats.xp, v)}/${v} XP` : r.t === "lvl" ? `${Math.min(lvlOf(stats.xp), v)}/${v}-деңгей` : r.t === "mast" ? `${Math.min(mastered(), v)}/${v} дағды` : `${Math.min(reviewStreak(), v)}/${v} күн`; }
function checkRewards() {
  const list = cfg().rw || [], got = store.get("sanzhol.rewards", {});
  list.forEach((r, i) => { const id = (cfg().id || "c") + i; if (!got[id] && rewardOk(r)) { got[id] = dayKey(); toast(`${esc(r.i || "🎁")} <b>Сыйлық ашылды!</b> ${esc(r.x)} — мұғалімнен алыңыз`); } });
  store.set("sanzhol.rewards", got);
}
function rewardsBox() {
  const list = cfg().rw || []; if (!list.length) return "";
  const got = store.get("sanzhol.rewards", {});
  return `<div class="questbox" style="background:#fdf4ff;border-color:#e3c3f0"><b>🎁 Сыныптың сыйлықтары</b>${list.map((r, i) => `<div class="qrow${got[(cfg().id || "c") + i] ? " done" : ""}"><span>${got[(cfg().id || "c") + i] ? "✔️" : esc(r.i || "🎁")}</span><span style="flex:1">${esc(r.x)}<br><small>${esc(REWTYPES[r.t])}${r.t === "min" ? "" : ": " + r.v}</small></span><small>${got[(cfg().id || "c") + i] ? "алынды" : rewardProg(r)}</small></div>`).join("")}</div>`;
}
const drillCard = () => (cfg().drill === false ? "" : `${drillCard()}`);
function cfgPage(codeStr) {
  let d; try { d = JSON.parse(decodeURIComponent(escape(atob(codeStr.replace(/-/g, "+").replace(/_/g, "/"))))); } catch (e) { app.innerHTML = `<a class="back" href="#/">← Басты бет</a>${OOPS("Сілтеме дұрыс емес. Мұғалімнен жаңа сілтеме сұра.")}`; return; }
  store.set("sanzhol.cfg", d); if (d.mt) store.set("sanzhol.minTarget", d.mt);
  app.innerHTML = `<a class="back" href="#/">← Басты бет</a><h1>✅ Сынып баптаулары қабылданды</h1><p class="sub">${esc(d.g || "")} тобының мұғалімі баптауларды жіберді. Енді басты бетте осы сыныптың мақсаттары мен сыйлықтары көрінеді.</p>${rewardsBox()}<a class="btn" style="display:block;text-align:center;text-decoration:none" href="#/">Басты бетке</a>`;
}
// ---- Active minutes (idle gaps over 60 s are not counted) and homework assignments
function addSecs() {
  const now = Date.now(), last = +(sessionStorage.getItem("sz.t") || 0); sessionStorage.setItem("sz.t", now);
  const gap = last ? Math.min(60, (now - last) / 1000) : 15, m = store.get("sanzhol.secs", {}), k = dayKey();
  m[k] = (m[k] || 0) + gap; for (const x of Object.keys(m).sort().slice(0, -35)) delete m[x];
  store.set("sanzhol.secs", m);
}
const weekMins = () => { const m = store.get("sanzhol.secs", {}); let t = 0; for (let i = 0; i < 7; i++) t += m[dayKey(new Date(Date.now() - i * 864e5))] || 0; return Math.ceil(t / 60); };
const minTarget = () => store.get("sanzhol.minTarget", 45);
function minBox() {
  const w = weekMins(), t = minTarget(), pc = Math.min(100, Math.round((100 * w) / t));
  return `<div class="questbox" style="background:#f3fbf5;border-color:#b8e0c4"><div class="xpl"><b>⏱ Осы аптадағы жаттығу</b><span>${w} / ${t} мин</span></div><div class="mini"><i style="width:${pc}%"></i></div><small class="sub">${w >= t ? "🎉 Апталық мақсат орындалды!" : "Күніне 10–15 минут жеткілікті."}</small></div>`;
}
const hwDefs = () => store.get("sanzhol.hwdefs", {}), hwProg = () => store.get("sanzhol.hw", {});
function hwDone(def, sid) { const c = (hwProg()[def.id] || {})[sid] || 0; return def.m === "m" ? !!(progress[sid] || {}).mastered : c >= def.n; }
function hwTick(sid, hw) { // one right answer inside an opened assignment (or, in the 10-minute practice, for the assignment the question came from)
  const id = hw || sessionStorage.getItem("sz.hw"), def = id && hwDefs()[id]; if (!def || !def.sk.includes(sid)) return;
  const was = hwDone(def, sid), all = hwProg(); (all[id] ||= {})[sid] = (all[id][sid] || 0) + 1; store.set("sanzhol.hw", all);
  if (!was && hwDone(def, sid)) { toast(`📚 <b>Тапсырма орындалды:</b> ${esc(code(sid))}`); if (def.sk.every((x) => hwDone(def, x))) setTimeout(() => cloudSync(true), 1500), toast("🎉 <b>Барлық үй тапсырмасы орындалды!</b> Мұғалімге есеп жібер"); }
}
function hwPage(index, codeStr) {
  let d; try { d = JSON.parse(decodeURIComponent(escape(atob(codeStr.replace(/-/g, "+").replace(/_/g, "/"))))); } catch (e) { app.innerHTML = `<a class="back" href="#/">← Басты бет</a>${OOPS("Сілтеме дұрыс емес. Мұғалімнен жаңа сілтеме сұра.")}`; return; }
  const defs = hwDefs(); defs[d.id] = d; store.set("sanzhol.hwdefs", defs); if (d.mt) store.set("sanzhol.minTarget", d.mt);
  const meta = {}; for (const g of index.grades) for (const t of g.topics) for (const sk of t.skills) meta[sk.id] = sk;
  const left = Math.ceil((new Date(d.d) - new Date(dayKey())) / 864e5), doneN = d.sk.filter((x) => hwDone(d, x)).length, pc = Math.round((100 * doneN) / d.sk.length), c = hwProg()[d.id] || {};
  app.innerHTML = `<a class="back" href="#/">← Басты бет</a><h1>📚 ${esc(d.t)}</h1><p class="sub">${esc(d.g || "")} · мерзімі: <b>${esc(d.d)}</b> (${left > 0 ? left + " күн қалды" : left === 0 ? "бүгін!" : "мерзімі өтті"}) · ${d.m === "m" ? "әр дағдыны игеру (100/100)" : `әр дағдыдан ${d.n} дұрыс жауап`}</p>
    <div class="xpbox" style="display:block"><div class="xpl"><b>Орындалды</b><span>${doneN} / ${d.sk.length}</span></div><div class="mini"><i style="width:${pc}%"></i></div></div>` +
    d.sk.map((id) => { const ok = hwDone(d, id), m = meta[id]; return `<a class="card hwrow${ok ? " done" : ""}" href="#/skill/${id}" data-hw="${id}"><b>${ok ? "✅" : "▫️"} ${esc(code(id))} ${esc(m ? m.title : "")}</b><span>${d.m === "m" ? `${(progress[id] || {}).score || 0}/100` : `${Math.min(c[id] || 0, d.n)} / ${d.n} дұрыс`}</span></a>`; }).join("") +
    `<a class="btn alt" style="display:block;text-align:center;text-decoration:none;margin-top:10px" href="#/me">📨 Мұғалімге есеп жіберу</a>`;
  sessionStorage.setItem("sz.hw", d.id);
}
// ---- Daily quests: 3 small tasks a day; finishing all opens a chest (+30 XP and a sticker)
const QPOOL = [
  { id: "right8", icon: "✅", t: "8 дұрыс жауап бер", ok: (q) => q.right >= 8, prog: (q) => `${Math.min(q.right, 8)}/8` },
  { id: "right15", icon: "💪", t: "15 дұрыс жауап бер", ok: (q) => q.right >= 15, prog: (q) => `${Math.min(q.right, 15)}/15` },
  { id: "run5", icon: "🎯", t: "Қатарынан 5 дұрыс жауап бер", ok: (q) => q.run >= 5, prog: (q) => `${Math.min(q.run, 5)}/5` },
  { id: "rev", icon: "🔁", t: "«Бүгінгі қайталауды» орында", ok: (q) => q.rev >= 1, prog: (q) => (q.rev ? "✓" : "") },
  { id: "drill", icon: "⚡", t: "Жылдам есептеуді ойна", ok: (q) => q.drill >= 1, prog: (q) => (q.drill ? "✓" : "") },
  { id: "mast", icon: "🏅", t: "1 дағдыны игер (100/100)", ok: (q) => q.mast >= 1, prog: (q) => (q.mast ? "✓" : "") },
];
const STICKERS = ["🦄", "🐉", "🚀", "🌈", "🎨", "🧩", "🔭", "🧪", "🏔️", "🌋", "🪐", "🎸", "🦋", "🍀", "🧿", "🛸", "🏰", "🐬", "🦉", "🎲"];
function quests() {
  const k = dayKey(); let q = store.get("sanzhol.quests", null);
  if (!q || q.day !== k) {
    let h = 0; for (const c of k) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const idx = []; while (idx.length < 3) { h = (h * 1103515245 + 12345) >>> 0; const i = h % QPOOL.length; if (!idx.includes(i)) idx.push(i); }
    q = { day: k, ids: idx.map((i) => QPOOL[i].id), right: 0, run: 0, rev: 0, drill: 0, mast: 0, chest: false };
    store.set("sanzhol.quests", q);
  }
  return q;
}
function qTick(field, n = 1) { // field: right | rev | drill | mast ; run is set separately
  const q = quests(), before = q.ids.every((id) => QPOOL.find((x) => x.id === id).ok(q));
  q[field] += n; store.set("sanzhol.quests", q);
  if (!before && q.ids.every((id) => QPOOL.find((x) => x.id === id).ok(q))) toast("🎁 <b>Бүгінгі тапсырмалар орындалды!</b> Қазынаны ашыңыз (басты бет)");
}
function qRun(run) { const q = quests(); if (run > q.run) { q.run = run; store.set("sanzhol.quests", q); } }
function questBox() {
  const q = quests(), items = q.ids.map((id) => QPOOL.find((x) => x.id === id)), all = items.every((x) => x.ok(q));
  return `<div class="questbox"><b>📜 Бүгінгі тапсырмалар</b>${items.map((x) => `<div class="qrow${x.ok(q) ? " done" : ""}"><span>${x.ok(q) ? "✔️" : x.icon}</span><span style="flex:1">${esc(x.t)}</span><small>${x.prog(q)}</small></div>`).join("")}
    ${all ? (q.chest ? '<div class="sub">🎁 Бүгінгі қазына ашылды. Ертең жаңа тапсырмалар!</div>' : '<button class="btn" id="chestbtn">🎁 Қазынаны ашу</button>') : '<div class="sub">3 тапсырманы орындасаң — қазына ашылады 🎁</div>'}</div>`;
}
function bindChest() {
  const b = document.getElementById("chestbtn"); if (!b) return;
  b.onclick = () => {
    const q = quests(); if (q.chest) return; q.chest = true; store.set("sanzhol.quests", q);
    const have = store.get("sanzhol.stickers", []), left = STICKERS.filter((x) => !have.includes(x)), st = (left.length ? left : STICKERS)[Math.floor(Math.random() * (left.length || STICKERS.length))];
    if (!have.includes(st)) { have.push(st); store.set("sanzhol.stickers", have); }
    addXP(30); b.outerHTML = `<div class="sub" style="font-size:18px">🎁 Қазынадан: <b>+30 XP</b> және стикер <span style="font-size:36px">${st}</span></div>`;
  };
}
// ---- My weekly goal: the student picks one goal for the week (right answers / new mastered skills / practice days); reaching it gives XP and a sticker;
// weeks in a row with a reached goal give bigger rewards. Stored only on the device (store "sanzhol.wgoal"), nothing is sent to the cloud.
const WG_TYPES = { r: { icon: "✅", name: "дұрыс жауап", opts: [30, 60, 100] }, m: { icon: "🏅", name: "дағды игеру", opts: [1, 2, 3] }, d: { icon: "📅", name: "жаттығу күні", opts: [3, 5, 7] } };
const WG_MILE = { 2: 50, 4: 100, 8: 200, 12: 300 }; // consecutive reached weeks -> bonus XP
const weekKey = (d = new Date()) => dayKey(new Date(d.getTime() - ((d.getUTCDay() + 6) % 7) * 864e5)); // Monday of that week (UTC, like dayKey)
function wgProgress(g) { return g.t === "r" ? Math.max(0, stats.right - g.b.r) : g.t === "m" ? Math.max(0, mastered() - g.b.m) : [...allDays()].filter((x) => x >= g.wk).length; }
function wgState() { // current goal, carried into a new week with fresh baselines; null if the student never chose one
  let g = store.get("sanzhol.wgoal", null); if (!g) return null;
  const wk = weekKey(); if (g.wk !== wk) { g = { wk, t: g.t, n: g.n, b: { r: stats.right, m: mastered() }, done: false, hist: (g.hist || []).slice(-30) }; store.set("sanzhol.wgoal", g); }
  return g;
}
function wgStreak(g) { const hist = new Set(g.hist || []); let n = 0, d = new Date(); if (!g.done) d = new Date(d.getTime() - 7 * 864e5); for (;;) { const k = weekKey(d); if (hist.has(k) || (g.done && k === g.wk)) n++; else break; d = new Date(d.getTime() - 7 * 864e5); } return n; }
function wgSet(t, n) { const old = store.get("sanzhol.wgoal", null) || {}; store.set("sanzhol.wgoal", { wk: weekKey(), t, n, b: { r: stats.right, m: mastered() }, done: false, hist: old.hist || [] }); }
function wgCheck() { // called after every answer / review; gives the reward once per week
  const g = wgState(); if (!g || g.done || wgProgress(g) < g.n) return;
  g.done = true; g.hist = [...new Set([...(g.hist || []), g.wk])]; store.set("sanzhol.wgoal", g);
  const have = store.get("sanzhol.stickers", []), left = STICKERS.filter((x) => !have.includes(x)), st = (left.length ? left : STICKERS)[Math.floor(Math.random() * (left.length || STICKERS.length))];
  if (!have.includes(st)) { have.push(st); store.set("sanzhol.stickers", have); }
  const run = wgStreak(g), bonus = WG_MILE[run] || 0; addXP(40 + bonus);
  toast(`🎯 <b>Апталық мақсат орындалды!</b> +${40 + bonus} XP ${st}${run >= 2 ? `<br>🔥 ${run} апта қатарынан!` : ""}`);
}
function wgBox() {
  const b = homeTop(); if (!b || document.getElementById("wgbox")) return;
  let pick = false; const box = document.createElement("div"); box.id = "wgbox"; b.insertAdjacentElement("afterend", box);
  const draw = () => {
    const g = wgState();
    if (!g || pick) { box.innerHTML = `<div class="questbox" style="background:#f6f3ff;border-color:#cfc3f5"><div class="xpl"><b>🎯 Осы аптаның мақсаты</b></div><div class="sub" style="margin:4px 0">Бір мақсат таңда — орындасаң XP және стикер аласың:</div>${Object.entries(WG_TYPES).map(([t, v]) => `<div style="margin:4px 0">${v.icon} ${v.name}: ${v.opts.map((n) => `<button class="btn alt" style="display:inline-block;width:auto;min-width:52px;padding:4px 14px;margin:2px 4px;font-size:16px" data-wg="${t}:${n}">${n}</button>`).join("")}</div>`).join("")}</div>`; }
    else { const T = WG_TYPES[g.t], pr = Math.min(wgProgress(g), g.n), pc = Math.round((100 * pr) / g.n), run = wgStreak(g);
      box.innerHTML = `<div class="questbox" style="background:#f6f3ff;border-color:#cfc3f5"><div class="xpl"><b>🎯 Апталық мақсат: ${T.icon} ${g.n} ${T.name}</b><span>${pr} / ${g.n}</span></div><div class="mini"><i style="width:${pc}%"></i></div><small class="sub">${g.done ? "🎉 Орындалды! Келесі аптада жаңа мақсат." : "Аптаның аяғына дейін орындасаң — XP және стикер."}${run >= 1 ? ` · 🔥 ${run} апта қатарынан` : ""}</small>${g.done ? "" : ` <button class="btn alt" style="display:inline-block;width:auto;padding:2px 10px;margin:4px 0 0;font-size:13px" data-wgx="1">өзгерту</button>`}</div>`; }
    box.querySelectorAll("[data-wg]").forEach((x) => (x.onclick = () => { const [t, n] = x.dataset.wg.split(":"); wgSet(t, +n); pick = false; draw(); }));
    box.querySelectorAll("[data-wgx]").forEach((x) => (x.onclick = () => { pick = true; draw(); }));
  };
  draw();
}
const AVATARS = ["🥚", "🐣", "🐥", "🦊", "🐺", "🦁", "🐯", "🦄", "🐲", "🦅"];
const goalN = () => store.get("sanzhol.goal", 10);
const dailyN = () => (store.get("sanzhol.daily", {})[dayKey()] || 0);
function bumpDaily() { // one right answer today; reaching the goal gives +20 XP once a day
  const dl = store.get("sanzhol.daily", {}), k = dayKey(); dl[k] = (dl[k] || 0) + 1;
  for (const x of Object.keys(dl).sort().slice(0, -60)) delete dl[x];
  store.set("sanzhol.daily", dl);
  if (dl[k] === goalN()) { toast(`🎯 <b>Бүгінгі мақсат орындалды!</b> +20 XP`); addXP(20); }
}
function xpBar() {
  const L = lvlOf(stats.xp), lo = 50 * (L - 1) * (L - 1), hi = 50 * L * L, pc = Math.round((100 * (stats.xp - lo)) / (hi - lo));
  const g = goalN(), d = Math.min(dailyN(), g), C = 2 * Math.PI * 26, off = C * (1 - d / g);
  return `<div class="xpbox"><div class="avt">${AVATARS[Math.min(L, 10) - 1]}</div><div style="flex:1;min-width:0"><div class="xpl"><b>${L}-деңгей · ${esc(rankOf(L))}</b><span>${stats.xp} XP</span></div><div class="mini"><i style="width:${pc}%"></i></div><small>Келесі деңгейге ${hi - stats.xp} XP қалды</small></div>
    ${cfg().goal === false ? "" : `<div class="ring" title="Бүгінгі мақсат"><svg width="64" height="64" viewBox="0 0 64 64"><circle cx="32" cy="32" r="26" fill="none" stroke="#f0e2b0" stroke-width="7"/><circle cx="32" cy="32" r="26" fill="none" stroke="${d >= g ? "#27ae60" : "#f39c12"}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${off}" transform="rotate(-90 32 32)"/></svg><b>${d}/${g}</b></div>`}</div>`;
}
const BADGES = [
  { id: "first", icon: "🌱", name: "Бірінші қадам", how: "Бірінші дұрыс жауап бер", ok: () => stats.right >= 1 },
  { id: "r100", icon: "💯", name: "100 дұрыс жауап", how: "Барлығы 100 дұрыс жауап бер", ok: () => stats.right >= 100 },
  { id: "r500", icon: "🚀", name: "500 дұрыс жауап", how: "Барлығы 500 дұрыс жауап бер", ok: () => stats.right >= 500 },
  { id: "run10", icon: "🎯", name: "Мінсіз 10", how: "Қатарынан 10 дұрыс жауап бер", ok: () => stats.best >= 10 },
  { id: "m1", icon: "🏅", name: "Алғашқы игерген дағды", how: "1 дағдыны 100/100-ге жеткіз", ok: () => mastered() >= 1 },
  { id: "m5", icon: "🥈", name: "5 дағды игерілді", how: "5 дағдыны игер", ok: () => mastered() >= 5 },
  { id: "m25", icon: "🥇", name: "25 дағды игерілді", how: "25 дағдыны игер", ok: () => mastered() >= 25 },
  { id: "d3", icon: "🔥", name: "3 күн қатарынан", how: "3 күн қатарынан жаттық", ok: () => reviewStreak() >= 3 },
  { id: "d7", icon: "⚡", name: "Апта сериясы", how: "7 күн қатарынан жаттық", ok: () => reviewStreak() >= 7 },
  { id: "d30", icon: "👑", name: "Ай сериясы", how: "30 күн қатарынан жаттық", ok: () => reviewStreak() >= 30 },
  { id: "rev5", icon: "🔁", name: "Қайталау шебері", how: "«Бүгінгі қайталауды» 5 рет аяқта", ok: () => stats.reviews >= 5 },
];
function toast(msg) {
  const t = document.createElement("div"); t.className = "toast"; t.innerHTML = msg; document.body.appendChild(t);
  const up = [...document.querySelectorAll(".toast")].slice(0, -1).reduce((m, x) => Math.max(m, (+x.dataset.top || 0) + 8), document.querySelector("#next,#app p.q") || document.getElementById("bnav")?.offsetHeight ? 92 : 0), at = up && up < innerHeight * 0.7 ? up : 0; // above the ones still on screen
  if (at) t.style.bottom = at + "px"; t.dataset.top = (at || 24) + t.offsetHeight; // remembered, because the style is still moving
  setTimeout(() => t.classList.add("show"), 20); setTimeout(() => { t.classList.remove("show"); setTimeout(() => t.remove(), 400); }, 4500);
}
function checkBadges() {
  checkRewards(); wgCheck();
  const got = store.get("sanzhol.badges", {});
  for (const b of BADGES) if (!got[b.id] && b.ok()) { got[b.id] = dayKey(); toast(`${b.icon} <b>Жаңа жетістік!</b> ${esc(b.name)}`); }
  store.set("sanzhol.badges", got);
}
function recordPractice(right) {
  addSecs(); stats.asked++;
  if (right) { stats.right++; stats.run++; stats.best = Math.max(stats.best, stats.run); } else stats.run = 0;
  store.set("sanzhol.stats", stats);
  if (right) { addXP(stats.run >= 5 ? 15 : 10); bumpDaily(); qRun(stats.run); qTick("right"); }
  const d = new Set(store.get("sanzhol.days", [])); d.add(dayKey()); store.set("sanzhol.days", [...d].slice(-400));
  checkBadges();
}
function buildReport(n, g) {
  const mkc = store.get("sanzhol.mk", {}); // answers and wrong answers per skill: tells "just started" from "struggling" (weak.js)
  const days = allDays(), cut = dayKey(new Date(Date.now() - 29 * 864e5));
  const rep = { v: 1, n, g, d: dayKey(), st: reviewStreak(), a30: [...days].filter((x) => x >= cut).length, r: stats.right, q: stats.asked, m: mastered(), rv: stats.reviews, xp: stats.xp, mn: weekMins(), rw: Object.keys(store.get("sanzhol.rewards", {})), hw: Object.fromEntries(Object.entries(hwProg()).map(([id, v]) => [id, Object.fromEntries(Object.entries(v).map(([k, c]) => [k, [c, hwDefs()[id] && hwDone(hwDefs()[id], k) ? 1 : 0]]))])), pl: Object.fromEntries(Object.entries(store.get("sanzhol.placement", {})).map(([k, v]) => [k, v.level])),
    s: Object.entries(progress).filter(([, p]) => p.score || p.mastered || p.last).map(([id, p]) => [id, p.score || 0, p.mastered ? 1 : 0, p.last ? dayKey(new Date(p.last)) : "", boxOf(p), ...(mkc[id] ? [mkc[id].a, mkc[id].w] : [])]) };
  return rep;
}
// ---- cloud sync: a logged-in student's report is saved to the school database when something changed: on opening, after a session, every 2 minutes while practising
// and when the page is left (no name is sent). First the newest report from the student's OTHER devices is added to this one (sync.js), so that a phone never overwrites the school computer's work.
let cloudBusy = null; const CLOUD_ME = (store.get("sanzhol.profile", {}).cloud || {}).u;
addEventListener("storage", (e) => { if (e.key === "sanzhol.profile" && (store.get("sanzhol.profile", {}).cloud || {}).u !== CLOUD_ME) location.reload(); }); // another student signed in in another tab: this tab must not mix the two
async function cloudPull() {
  const me = SZSync.device(), rep = await SZSync.newest(AuthAPI, !Object.keys(progress).length); sessionStorage.setItem("sz.pulled", String(Date.now())); if (!rep || rep.dv === me) return;
  const g = (k) => store.get("sanzhol." + k, {}), L = { progress, stats, days: store.get("sanzhol.days", []), secs: g("secs"), hw: g("hw"), mk: g("mk"), mkd: g("mkd"), placement: g("placement"), rewards: g("rewards"), badges: g("badges") };
  if (!SZSync.merge(L, rep)) return;
  for (const k in L) store.set("sanzhol." + k, L[k]); if (/^#?\/?$/.test(location.hash)) route(); // the home page shows the added work at once
}
async function cloudSync(force, leaving) {
  while (cloudBusy) { if (leaving) return; await cloudBusy; }
  let free; cloudBusy = new Promise((r) => (free = r));
  try {
    const pr = store.get("sanzhol.profile", {}); if (!pr.cloud || pr.cloud.u !== CLOUD_ME || !window.AuthAPI || !AuthAPI.signedIn()) return;
    if (!leaving && Date.now() - (+sessionStorage.getItem("sz.pulled") || 0) > 600000) await cloudPull();
    const rep = buildReport("", pr.g || ""); delete rep.n;
    try { const mk = mkExport(); if (mk.length) rep.mk = mk; rep.mw = SZKinds.week(store.get("sanzhol.mkd", {}), dayKey()); } catch (e) {}
    const secs = store.get("sanzhol.secs", {}); rep.dv = SZSync.device(); rep.dy = [...allDays()].sort().slice(-30); rep.sc = Object.fromEntries(Object.entries(secs).sort().slice(-7)); rep.bd = Object.keys(store.get("sanzhol.badges", {}));
    const sig = pr.cloud.u + JSON.stringify(rep); let h = 0; for (let i = 0; i < sig.length; i++) h = (h * 31 + sig.charCodeAt(i)) | 0;
    if (String(h) === localStorage.getItem("sanzhol.cloud.sig")) return; // nothing new since the last time
    await AuthAPI.rpc("stu_report_save", { p_payload: rep }); localStorage.setItem("sanzhol.cloud.last", String(Date.now())); localStorage.setItem("sanzhol.cloud.sig", String(h));
  } catch (e) {} finally { cloudBusy = null; free(); }
}
addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") cloudSync(false, true); });
setTimeout(() => cloudSync(), 1500); setInterval(() => { if (document.visibilityState === "visible") cloudSync(); }, 120000);
function mePage(index) {
  const got = store.get("sanzhol.badges", {}), streak = reviewStreak();
  app.innerHTML = `<a class="back" href="#/">← Басты бет</a><h1>🏅 Менің жетістіктерім</h1><div class="sumhd"><div class="mas">${MAS(Object.keys(got).length ? "cheer" : "think")}</div><div class="bub" style="margin:0;flex:1">${Object.keys(got).length ? `${Object.keys(got).length} жетістік жинадың — тамаша! Келесісіне бірге ұмтыламыз.` : "Бірінші жетістікке аз қалды. Бүгін аз-ақ жаттығайық!"}</div></div>${cfg().xp ? xpBar() : ""}${cfg().quests ? questBox() : ""}${rewardsBox()}${gameMedalsBox()}<a class="btn alt" style="display:block;text-align:center;text-decoration:none;margin:10px 0" href="#/season">${seasonInfo().th[0]} Маусым: ${esc(seasonInfo().th[1])} · ${seasonDays(seasonInfo())} күн</a><a class="btn alt" style="display:block;text-align:center;text-decoration:none;margin:10px 0" href="#/cards">🃏 Карточкаларым (әр тарау — бір жануар)</a><h2>🎴 Стикерлерім (${store.get("sanzhol.stickers", []).length}/${STICKERS.length})</h2><div class="stk">${STICKERS.map((x) => `<span class="${store.get("sanzhol.stickers", []).includes(x) ? "on" : ""}">${store.get("sanzhol.stickers", []).includes(x) ? x : "❔"}</span>`).join("")}</div><a class="btn alt" style="display:block;text-align:center;text-decoration:none;margin:8px 0" id="mycert" href="#">🏆 Сертификат (басып шығару)</a><label class="sub">Күндік мақсат (дұрыс жауап): <select id="goalsel">${[5, 10, 20, 30, 50].map((n) => `<option ${n === goalN() ? "selected" : ""}>${n}</option>`).join("")}</select></label>
    <div class="mestats"><div><b>🔥 ${streak}</b><span>күн қатарынан</span></div><div><b>${stats.right}</b><span>дұрыс жауап</span></div><div><b>${mastered()}</b><span>игерілген дағды</span></div></div>
    <p class="sub">${Object.keys(got).length} / ${BADGES.length} жетістік ашылды</p>
    ${remBox()}${uiBox()}<h2>Мұғалімге есеп жіберу</h2><p class="sub">Мұғалімің сенің сайттағы жаттығуыңды көргісі келсе, мына жерден код жасап, оған жібер.</p>
    <label class="sub">Аты-жөнің<input id="pn" class="num" style="width:100%;box-sizing:border-box;margin:4px 0 8px" value="${esc(store.get("sanzhol.profile", {}).n || "")}"></label>
    <label class="sub">Тобың (мысалы 6А)<input id="pg" class="num" style="width:100%;box-sizing:border-box;margin:4px 0 8px" value="${esc(store.get("sanzhol.profile", {}).g || "")}"></label>
    <button class="btn" id="mkrep">Есеп жасау</button><div id="repout"></div>
        <div class="badges">${BADGES.map((b) => `<div class="badge${got[b.id] ? " on" : ""}"><i>${got[b.id] ? b.icon : "🔒"}</i><b>${esc(b.name)}</b><span>${got[b.id] ? "Ашылды: " + got[b.id] : esc(b.how)}</span></div>`).join("")}</div>`;
  document.getElementById("mycert").onclick = (e) => { e.preventDefault(); const pr = store.get("sanzhol.profile", {}), L = lvlOf(stats.xp); location.href = "certificate.html#" + new URLSearchParams({ n: pr.n || "", a: `${L}-деңгейге жеткені үшін · ${rankOf(L)}`, s: `${stats.xp} XP · ${mastered()} дағды игерілді` }); };
  bindChest(); bindUi(index); bindRem();
  document.getElementById("goalsel").onchange = (e) => { store.set("sanzhol.goal", +e.target.value); mePage(index); };
  const b64u = (u8) => btoa(String.fromCharCode(...u8)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  document.getElementById("mkrep").onclick = async () => {
    const n = document.getElementById("pn").value.trim(), g = document.getElementById("pg").value.trim(), out = document.getElementById("repout");
    if (!n) { out.innerHTML = '<p class="sub" style="color:#c0392b">Алдымен аты-жөнінді жаз.</p>'; return; }
    store.set("sanzhol.profile", { n, g });
    const rep = buildReport(n, g);
    const r = new Response(new Blob([new TextEncoder().encode(JSON.stringify(rep))]).stream().pipeThrough(new CompressionStream("deflate-raw")));
    const code = "SP1." + b64u(new Uint8Array(await r.arrayBuffer())), msg = `Санжол · жаттығу есебі · ${n}\n${code}`;
    out.innerHTML = `<p class="sub">Мына кодты мұғалімге жібер:</p><textarea id="repcode" readonly style="width:100%;height:100px;font:12px monospace;box-sizing:border-box">${esc(code)}</textarea>
      <button class="btn alt" id="repcp">Кодты көшіру</button>
      <a class="btn alt" style="display:block;text-align:center;text-decoration:none" target="_blank" href="https://wa.me/?text=${encodeURIComponent(msg)}">WhatsApp</a>
      <a class="btn alt" style="display:block;text-align:center;text-decoration:none" target="_blank" href="https://t.me/share/url?url=${encodeURIComponent(code)}&text=${encodeURIComponent("Санжол · жаттығу есебі · " + n)}">Telegram</a>`;
    document.getElementById("repcp").onclick = async () => { const t = document.getElementById("repcode"); t.select(); try { await navigator.clipboard.writeText(code); } catch { document.execCommand("copy"); } document.getElementById("repcp").textContent = "Көшірілді ✔"; };
  };
}


// ---- Learning path: textbook order + difficulty decide the next skill in each chapter
async function pathData(index) {
  const { cur, map } = await loadCur(), meta = {};
  for (const g of index.grades) for (const t of g.topics) for (const sk of t.skills) meta[sk.id] = sk;
  const by = {};
  for (const id in map) (by[map[id][0]] ||= []).push(meta[id]);
  const out = [];
  for (const g of cur.grades) for (const c of g.chapters) {
    const secs = c.sections.map(([sid, title, ids]) => ({ sid, title, skills: (ids ? ids.map((i) => meta[i]) : by[sid] || []).filter(Boolean).sort((a, b) => (a.difficulty || 0) - (b.difficulty || 0) || (a.id < b.id ? -1 : 1)) })).filter((x) => x.skills.length);
    if (secs.length) out.push({ grade: g.grade, chap: c, secs, skills: secs.flatMap((x) => x.skills) });
  }
  return out;
}
const isDone = (id) => !!(progress[id] || {}).mastered;
function nextIn(ch) { // started but not finished first, then the first one not yet mastered (from the placement level, if any)
  const started = ch.skills.filter((x) => !isDone(x.id) && (progress[x.id] || {}).score > 0).sort((a, b) => (progress[b.id].last || 0) - (progress[a.id].last || 0));
  const lv = (store.get("sanzhol.placement", {})[ch.chap.id] || {}).level || 1;
  return started[0] || ch.skills.find((x) => !isDone(x.id) && (x.difficulty || 3) >= lv - 1) || ch.skills.find((x) => !isDone(x.id)) || null;
}
// ---- "My plan": weak skills from cloud tests and from the placement test, until they are mastered
function planBox(index) {
  const box = document.getElementById("plan"); if (!box) return;
  const ids = [];
  for (const x of store.get("sanzhol.diagplan", [])) for (const id of x.weak || []) if (!ids.includes(id)) ids.push(id);
  for (const v of Object.values(store.get("sanzhol.placement", {}))) for (const id of v.gaps || []) if (!ids.includes(id)) ids.push(id);
  const known = ids.filter((id) => findSkill(index, id)); if (!known.length) return;
  const open = known.filter((id) => !isDone(id)), done = known.length - open.length;
  box.innerHTML = `<div class="plan"><div class="mas">${MAS(open.length ? "think" : "cheer")}</div><div><b>📋 Менің жоспарым</b><div class="mini"><i style="width:${Math.round((100 * done) / known.length)}%"></i></div><small>${done} / ${known.length} дағды игерілді</small>
    ${open.length ? open.slice(0, 5).map((id) => { const s = findSkill(index, id); return `<a href="#/skill/${id}"><span class="code">${code(id)}</span> ${esc(s.title)}</a>`; }).join("") + (open.length > 5 ? `<small>…тағы ${open.length - 5} дағды</small>` : "") : "<p class='sub' style='margin:6px 0 0'>🎉 Жоспар орындалды! Жаңа тест тапсыра аласың.</p>"}</div></div>`;
}
async function nextCard(index) {
  const box = document.getElementById("nextcard"); if (!box) return;
  const P = await pathData(index);
  let lastId = null, lastT = 0;
  for (const [id, p] of Object.entries(progress)) if ((p.last || 0) > lastT) { lastT = p.last; lastId = id; }
  const ch = lastId ? P.find((c) => c.skills.some((x) => x.id === lastId)) : null;
  const nx = ch && nextIn(ch);
  box.innerHTML = nx
    ? `<a class="hero2" href="#/skill/${nx.id}"><small>Жалғастыр</small><b>${code(nx.id)} ${esc(nx.title)}</b><span>${esc(ch.chap.title)}</span><i>Бастау →</i></a>`
    : `<a class="hero2" href="#/placement"><small>Бастайық!</small><b>Деңгейіңді анықта</b><span>Қысқа тест: қай тараудан бастау керек</span><i>Бастау →</i></a>`;
}
// ---- Chapter map: a winding trail of chapters coloured by progress; "you are here" marks the chapter to continue
async function mapPage(index) {
  const P = await pathData(index);
  let lastId = null, lastT = 0;
  for (const [id, pr] of Object.entries(progress)) if ((pr.last || 0) > lastT) { lastT = pr.last; lastId = id; }
  const cur = (lastId && P.find((c) => c.skills.some((x) => x.id === lastId) && c.skills.some((x) => !isDone(x.id)))) || P.find((c) => c.skills.some((x) => !isDone(x.id)));
  const node = (c, i) => {
    const done = c.skills.filter((x) => isDone(x.id)).length, tot = c.skills.length, pc = Math.round((100 * done) / tot), R = 30, C = 2 * Math.PI * R;
    const st = pc >= 100 ? "full" : done || c.skills.some((x) => (progress[x.id] || {}).last) ? "part" : "new", here = cur === c;
    const off = [0, 18, 32, 18][i % 4];
    return `<a class="mnode ${st}${here ? " here" : ""}" href="#/chapter/${c.chap.id}" style="margin-left:${off}%;width:${96 - off}%">
      <svg width="76" height="76" viewBox="0 0 76 76"><circle cx="38" cy="38" r="${R}" fill="#fff" stroke="#e1e8f0" stroke-width="8"/><circle cx="38" cy="38" r="${R}" fill="none" stroke="${pc >= 100 ? "#2fa35b" : "#e8a317"}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pc / 100)}" transform="rotate(-90 38 38)"/></svg>
      <b class="mi">${pc >= 100 ? "🏅" : here ? "📍" : done ? pc + "%" : "★"}</b><span class="mt">${esc(c.chap.title)}<small>${done}/${tot}</small></span></a>`;
  };
  app.innerHTML = `<a class="back" href="#/">← Басты бет</a><h1>🗺 Тарау картасы</h1><p class="sub">Әр дөңгелек — бір тарау. 📍 — қазір жалғастыратын жерің. <a href="#/path">Тізім түрінде көру</a></p>` +
    [...new Set(P.map((c) => c.grade))].map((gr) => `<h2>${gr}-сынып</h2><div class="mtrail">${P.filter((c) => c.grade === gr).map(node).join("")}</div>`).join("");
  const h = app.querySelector(".mnode.here"); if (h) setTimeout(() => h.scrollIntoView({ block: "center" }), 100);
}
async function pathPage(index) {
  const P = await pathData(index);
  app.innerHTML = `<a class="back" href="#/">← Басты бет</a><h1>🧭 Менің жолым</h1><p class="sub"><a href="#/map">🗺 Картада көру</a></p><p class="sub">Әр тарауда сабақ тәртібімен ең жеңілінен қиынына қарай. «Жалғастыру» келесі игерілмеген дағдыны ашады.</p>` +
    [...new Set(P.map((c) => c.grade))].map((gr) => `<h2>${gr}-сынып</h2>` + P.filter((c) => c.grade === gr).map((c) => {
      const done = c.skills.filter((x) => isDone(x.id)).length, tot = c.skills.length, nx = nextIn(c), pc = Math.round((100 * done) / tot);
      return `<div class="pathrow"><div class="pt"><b>${esc(c.chap.title)}</b><div class="mini"><i style="width:${pc}%"></i></div><small>${done} / ${tot} игерілді${(store.get("sanzhol.placement", {})[c.chap.id] || {}).level ? ` · деңгей ${store.get("sanzhol.placement", {})[c.chap.id].level}/5` : ""}</small></div>${nx ? `<a class="btn alt pgo" href="#/skill/${nx.id}">${done || (progress[nx.id] || {}).score ? "Жалғастыру" : "Бастау"} →</a>` : '<span class="okmsg">🏅 Бітті</span>'}<a class="pmore" href="#/chapter/${c.chap.id}">Барлық дағдылар</a>${cfg().boss === false ? "" : `<a class="pmore" href="#/boss/${c.chap.id}">⚔️ Босс ${(store.get("sanzhol.bosses", {})[c.chap.id] || 0) >= 7 ? "🏆" : ""}${store.get("sanzhol.bosses", {})[c.chap.id] ? "(үздік " + store.get("sanzhol.bosses", {})[c.chap.id] + "/10)" : ""}</a>`}</div>`;
    }).join("")).join("");
}


// ---- Placement test: 3 adaptive questions per chosen chapter (right -> harder, wrong -> easier) give a level 1-5 per chapter
const placement = () => store.get("sanzhol.placement", {});
const LEVELS = ["", "Негізін қайталау керек", "Бастапқы деңгей", "Орташа деңгей", "Жақсы деңгей", "Жоғары деңгей"];
async function placementPage(index, pre) {
  const P = await pathData(index), pl = placement(), want = pre ? decodeURIComponent(pre).split(",") : [];
  app.innerHTML = `<a class="back" href="#/">← Басты бет</a><h1>🎯 Деңгейімді анықтау</h1><p class="sub">Әр таңдалған тараудан 3–5 сұрақ. Дұрыс жауап берсең, келесі сұрақ қиындайды, қате болса — жеңілдейді. Соңында әр тараудағы деңгейің мен жаттығуды қайдан бастау керек екені көрсетіледі.</p>` +
    [...new Set(P.map((c) => c.grade))].map((gr) => `<h2>${gr}-сынып</h2>` + P.filter((c) => c.grade === gr).map((c) => `<label class="plrow"><input type="checkbox" value="${c.chap.id}"${want.includes(c.chap.id) ? " checked" : ""}> <span>${esc(c.chap.title)}</span>${pl[c.chap.id] ? `<small>деңгей: ${pl[c.chap.id].level}/5</small>` : ""}</label>`).join("")).join("") +
    `<button class="btn" id="plgo">Бастау</button><p class="sub" id="plmsg" style="color:#c0392b"></p>`;
  document.getElementById("plgo").onclick = () => {
    const ids = [...app.querySelectorAll("input:checked")].map((x) => x.value);
    if (!ids.length) { document.getElementById("plmsg").textContent = "Кемінде бір тарауды белгіле (5–6 тарау жеткілікті)."; return; }
    placeRun({ P, ids: ids.slice(0, 12), ci: 0, qi: 0, d: 3, res: {} });
  };
}
async function placeRun(R) {
  const ch = R.P.find((c) => c.chap.id === R.ids[R.ci]);
  if (!ch) return placeDone(R);
  const have = [...new Set(ch.skills.map((x) => x.difficulty || 3))].sort(), d = have.reduce((a, b) => (Math.abs(b - R.d) < Math.abs(a - R.d) ? b : a), have[0]);
  const pool = ch.skills.filter((x) => (x.difficulty || 3) === d), meta = pool[Math.floor(Math.random() * pool.length)];
  const skill = await load("content/" + meta.file);
  let q = E.makeQuestion(skill); for (let i = 0; i < 8 && q.type === "order"; i++) q = E.makeQuestion(skill);
  R.cur = { ch, meta, q, d };
  let body = `<a class="back" href="#/placement">← Тоқтату</a><p class="sub">Тарау ${R.ci + 1} / ${R.ids.length} · сұрақ ${R.qi + 1} · ${esc(ch.chap.title)}</p><p class="q">${rich(q.text)}</p>${fig(q)}`;
  if (q.type === "text") body += `<div class="opts one">${q.options.map((o) => `<button class="opt txt" data-t="${esc(o)}">${rich(o)}</button>`).join("")}</div>`;
  else if (q.type === "choice") body += `<div class="opts">${q.options.map((o) => `<button class="opt" data-v="${o}">${E.fmt(o)}${q.unit ? (q.unit === "°" ? "" : " ") + esc(q.unit) : ""}</button>`).join("")}</div>`;
  else body += q.fields.map((f, i) => `<label class="field">${f.label ? `<span>${rich(f.label)}</span>` : ""}<div class="row"><input class="num" data-i="${i}" type="text" inputmode="decimal" autocomplete="off"><b>${esc(f.unit)}</b></div></label>`).join("") + `<button class="btn" id="go">Жауап беру</button><button class="btn alt" id="skip">Білмеймін</button>`;
  app.innerHTML = body;
  const fin = (right) => {
    const rs = (R.res[ch.chap.id] ||= []); rs.push({ ok: !!right, d, id: meta.id }); R.d = Math.max(1, Math.min(5, d + (right ? 1 : -1))); R.qi++;
    // 3 questions are enough when the answers are all right or all wrong; a mixed picture gets up to 2 more questions
    const mixed = rs.some((x) => x.ok) && rs.some((x) => !x.ok);
    if (R.qi >= 5 || (R.qi >= 3 && !mixed)) { R.ci++; R.qi = 0; R.d = 3; }
    placeRun(R);
  };
  if (q.type === "choice") app.querySelectorAll(".opt").forEach((b) => (b.onclick = () => fin(E.check(q, Number(b.dataset.v)))));
  else if (q.type === "text") app.querySelectorAll(".opt").forEach((b) => (b.onclick = () => fin(E.check(q, b.dataset.t))));
  else {
    const inputs = [...app.querySelectorAll("input.num")], go = () => inputs.every((x) => x.value.trim()) && fin(E.check(q, inputs.map((x) => x.value)));
    document.getElementById("go").onclick = go; document.getElementById("skip").onclick = () => fin(false);
    inputs.forEach((x) => x.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); })); inputs[0].focus();
  }
}
function placeDone(R) {
  const pl = placement(), today = dayKey(), rows = [];
  for (const id of R.ids) {
    const r = R.res[id] || [], P = R.P.find((c) => c.chap.id === id);
    // level = difficulty the student would be asked next: start 3, +1 for a right answer, -1 for a wrong one
    const level = r.reduce((d, x) => Math.max(1, Math.min(5, d + (x.ok ? 1 : -1))), 3), gaps = [...new Set(r.filter((x) => !x.ok).map((x) => x.id))];
    pl[id] = { level, date: today, gaps }; rows.push({ P, level, ok: r.filter((x) => x.ok).length, n: r.length, gaps });
  }
  store.set("sanzhol.placement", pl);
  cloudSync(true); // a logged-in student's levels reach the teacher at once (no name is sent)
  const sent = !!store.get("sanzhol.profile", {}).cloud, lows = rows.slice().sort((x, y) => x.level - y.level), avgL = rows.length ? rows.reduce((s, x) => s + x.level, 0) / rows.length : 0;
  const sum = `<div class="card" style="margin:10px 0;display:flex;gap:12px;align-items:center"><div style="flex:none;width:72px;height:72px">${MAS(avgL >= 3.5 ? "cheer" : "happy")}</div><div><p style="margin:0 0 6px"><b>Орташа деңгейің: ${avgL.toFixed(1)} / 5.</b>${rows.length > 1 ? `<br>Ең күшті тарау: <b>${esc(lows[lows.length - 1].P.chap.title)}</b> (${lows[lows.length - 1].level}/5)<br>Бұдан бастау керек: <b>${esc(lows[0].P.chap.title)}</b> (${lows[0].level}/5)` : ""}</p><small class="sub">${sent ? "✅ Нәтижең мұғалімге жіберілді." : "Нәтиже осы телефонда сақталды. Мұғалімге көрінуі үшін карточкаңмен кір («Кіру» бетінде)."}</small></div></div>`;
  app.innerHTML = `<h1>🎯 Нәтиже</h1><p class="sub">Әр тараудағы деңгейің. Жаттығуды осы деңгейден бастау ұсынылады.</p>` + sum +
    rows.map((x) => { const nx = nextIn(x.P); return `<div class="pathrow"><div class="pt"><b>${esc(x.P.chap.title)}</b><div class="mini"><i style="width:${x.level * 20}%"></i></div><small>Деңгей ${x.level}/5 · ${LEVELS[x.level]} · ${x.ok}/${x.n} дұрыс</small>${x.gaps.length ? `<div class="gapl">Қиналған дағды: ${x.gaps.map((g) => `<a href="#/skill/${g}">${code(g)}</a>`).join(", ")}</div>` : ""}</div>${nx ? `<a class="btn alt pgo" href="#/skill/${nx.id}">Бастау →</a>` : ""}</div>`; }).join("") +
    `<a class="btn" style="display:block;text-align:center;text-decoration:none" href="#/path">🧭 Менің жолым</a>`;
}


// ---- Speed drill: 60 seconds of easy questions from one chapter, personal best per chapter
let drillTimer = null;
async function drillPage(index) {
  clearInterval(drillTimer);
  const P = await pathData(index), best = store.get("sanzhol.drill", {});
  app.innerHTML = `<a class="back" href="#/">← Басты бет</a><h1>⚡ Жылдам есептеу</h1><p class="sub">60 секунд ішінде қанша есепті дұрыс шығарасың? Жеңіл есептер, жауапты жазып Enter бас. Рекордыңды жақсарт!</p>` +
    [...new Set(P.map((c) => c.grade))].map((gr) => `<h2>${gr}-сынып</h2>` + P.filter((c) => c.grade === gr).map((c) => `<a class="plrow" href="#/drill/${c.chap.id}" style="text-decoration:none;color:inherit"><span>${esc(c.chap.title)}</span>${best[c.chap.id] ? `<small>рекорд: ${best[c.chap.id]}</small>` : ""}</a>`).join("")).join("");
}
async function drillRun(index, chapId) {
  clearInterval(drillTimer);
  const P = await pathData(index), ch = P.find((c) => c.chap.id === chapId);
  if (!ch) return drillPage(index);
  let pool = ch.skills.filter((x) => (x.difficulty || 3) <= 2); if (pool.length < 3) pool = ch.skills.filter((x) => (x.difficulty || 3) <= 3); if (pool.length < 3) pool = ch.skills;
  pool = pool.slice().sort(() => Math.random() - 0.5).slice(0, 12);
  app.innerHTML = `<p class="sub">Жүктелуде…</p>`;
  const skills = await Promise.all(pool.map((m) => load("content/" + m.file)));
  let left = 60, right = 0, wrong = 0, q = null, busy = false;
  const next = () => {
    let sk = skills[Math.floor(Math.random() * skills.length)]; q = E.makeQuestion(sk);
    for (let i = 0; i < 8 && q.type === "order"; i++) q = E.makeQuestion(sk);
    let b = `<div class="row" style="justify-content:space-between"><b id="dt" style="font-size:28px">${left}</b><span>✔ <b id="dr">${right}</b> &nbsp; ✘ ${wrong}</span></div><div class="mini"><i id="dbar" style="width:${(left / 60) * 100}%"></i></div><p class="q">${rich(q.text)}</p>${fig(q)}`;
    if (q.type === "text") b += `<div class="opts one">${q.options.map((o) => `<button class="opt txt" data-t="${esc(o)}">${rich(o)}</button>`).join("")}</div>`;
    else if (q.type === "choice") b += `<div class="opts">${q.options.map((o) => `<button class="opt" data-v="${o}">${E.fmt(o)}${q.unit ? (q.unit === "°" ? "" : " ") + esc(q.unit) : ""}</button>`).join("")}</div>`;
    else b += q.fields.map((f) => `<label class="field">${f.label ? `<span>${rich(f.label)}</span>` : ""}<div class="row"><input class="num" type="text" inputmode="decimal" autocomplete="off"><b>${esc(f.unit)}</b></div></label>`).join("") + `<button class="btn" id="go">Жауап</button>`;
    app.innerHTML = b; busy = false;
    const fin = (ok) => { if (busy) return; busy = true; ok ? right++ : wrong++; recordPractiseSafe(ok); next(); };
    if (q.type === "choice") app.querySelectorAll(".opt").forEach((x) => (x.onclick = () => fin(E.check(q, Number(x.dataset.v)), Number(x.dataset.v))));
    else if (q.type === "text") app.querySelectorAll(".opt").forEach((x) => (x.onclick = () => fin(E.check(q, x.dataset.t), x.dataset.t)));
    else { const ins = [...app.querySelectorAll("input.num")], go = () => ins.every((x) => x.value.trim()) && fin(E.check(q, ins.map((x) => x.value)), ins.map((x) => x.value)); document.getElementById("go").onclick = go; ins.forEach((x) => x.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); })); ins[0].focus(); }
  };
  const recordPractiseSafe = (ok) => { addSecs(); stats.asked++; if (ok) { stats.right++; addXP(5); bumpDaily(); qTick("right"); } store.set("sanzhol.stats", stats); const d = new Set(store.get("sanzhol.days", [])); d.add(dayKey()); store.set("sanzhol.days", [...d].slice(-400)); };
  next();
  drillTimer = setInterval(() => {
    if (!location.hash.startsWith("#/drill/")) return clearInterval(drillTimer);
    left--; const t = document.getElementById("dt"); if (t) { t.textContent = left; document.getElementById("dbar").style.width = (left / 60) * 100 + "%"; }
    if (left <= 0) {
      clearInterval(drillTimer); qTick("drill");
      const bs = store.get("sanzhol.drill", {}), old = bs[chapId] || 0, rec = right > old; if (rec) { bs[chapId] = right; store.set("sanzhol.drill", bs); }
      app.innerHTML = `<h1>⏱ Уақыт бітті!</h1><div class="mestats"><div><b>${right}</b><span>дұрыс</span></div><div><b>${wrong}</b><span>қате</span></div><div><b>${Math.max(old, right)}</b><span>рекорд</span></div></div>${rec && right > 0 ? '<p class="okmsg">🏆 Жаңа рекорд!</p>' : ""}<button class="btn" id="again">Қайта ойнау</button><a class="btn alt" style="display:block;text-align:center;text-decoration:none;margin-top:8px" href="#/drill">Басқа тарау</a>`;
      document.getElementById("again").onclick = () => drillRun(index, chapId);
    }
  }, 1000);
}


// ---- Boss battle: 10 mixed questions from a chapter; 7 right defeats the boss (trophy, +100 XP the first time)
async function bossRun(index, chapId) {
  const P = await pathData(index), ch = P.find((c) => c.chap.id === chapId); if (!ch) return pathPage(index);
  const bosses = store.get("sanzhol.bosses", {});
  const pickSk = () => { const w = ch.skills.map((x) => (x.difficulty || 3)), tot = w.reduce((a, b) => a + b, 0); let r = Math.random() * tot; for (let i = 0; i < ch.skills.length; i++) { r -= w[i]; if (r <= 0) return ch.skills[i]; } return ch.skills[0]; };
  const metas = []; while (metas.length < 10) { const m = pickSk(); if (metas.filter((x) => x === m).length < 2 || ch.skills.length < 6) metas.push(m); }
  app.innerHTML = `<p class="sub">Босс шақырылуда…</p>`;
  const skills = await Promise.all(metas.map((m) => load("content/" + m.file)));
  let i = 0, hits = 0;
  const hp = () => `<div class="bossbar"><span>👹 Босс</span><div class="mini bosshp"><i style="width:${(100 * (10 - hits)) / 10}%"></i></div><b>${10 - hits}/10</b></div>`;
  const ask = () => {
    if (i >= 10) return end();
    let q = E.makeQuestion(skills[i]); for (let k = 0; k < 8 && q.type === "order"; k++) q = E.makeQuestion(skills[i]);
    let b = `<a class="back" href="#/path">← Тоқтату</a>${hp()}<p class="sub">Сұрақ ${i + 1} / 10 · ${esc(ch.chap.title)}</p><p class="q">${rich(q.text)}</p>${fig(q)}`;
    if (q.type === "text") b += `<div class="opts one">${q.options.map((o) => `<button class="opt txt" data-t="${esc(o)}">${rich(o)}</button>`).join("")}</div>`;
    else if (q.type === "choice") b += `<div class="opts">${q.options.map((o) => `<button class="opt" data-v="${o}">${E.fmt(o)}${q.unit ? (q.unit === "°" ? "" : " ") + esc(q.unit) : ""}</button>`).join("")}</div>`;
    else b += q.fields.map((f) => `<label class="field">${f.label ? `<span>${rich(f.label)}</span>` : ""}<div class="row"><input class="num" type="text" inputmode="decimal" autocomplete="off"><b>${esc(f.unit)}</b></div></label>`).join("") + `<button class="btn" id="go">Соққы беру ⚔️</button>`;
    app.innerHTML = b;
    const fin = (ok, resp) => {
      if (ok) hits++;
      app.innerHTML = `${hp()}<h2>${ok ? "💥 Дәл тидің!" : "🛡 Босс қорғанды"}</h2><p class="q">${rich(q.text)}</p>${fig(q)}<div class="keyline" style="background:${ok ? "#e8f7ee" : "#fdecea"};padding:8px 12px;border-radius:10px">${!ok && E.diagnose(q, resp) ? `<div style="margin-bottom:6px">💡 <b>Ықтимал қате:</b> ${rich(E.diagnose(q, resp))}</div>` : ""}<b>Дұрыс жауап:</b> ${rich(E.correctText(q))}${q.explain ? `<div class="sub" style="margin:4px 0 0">${rich(q.explain)}</div>` : ""}</div><button class="btn" id="nx">${i === 9 ? "Нәтиже" : "Келесі сұрақ →"}</button>`;
      document.getElementById("nx").onclick = () => { i++; ask(); };
    };
    if (q.type === "choice") app.querySelectorAll(".opt").forEach((x) => (x.onclick = () => fin(E.check(q, Number(x.dataset.v)))));
    else if (q.type === "text") app.querySelectorAll(".opt").forEach((x) => (x.onclick = () => fin(E.check(q, x.dataset.t))));
    else { const ins = [...app.querySelectorAll("input.num")], go = () => ins.every((x) => x.value.trim()) && fin(E.check(q, ins.map((x) => x.value))); document.getElementById("go").onclick = go; ins.forEach((x) => x.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); })); ins[0].focus(); }
  };
  const end = () => {
    const win = hits >= 7, first = win && !bosses[chapId] || false;
    if (hits > (bosses[chapId] || 0)) { bosses[chapId] = hits; store.set("sanzhol.bosses", bosses); }
    if (first) { addXP(100); toast("🏆 <b>Босс жеңілді!</b> +100 XP"); }
    app.innerHTML = `<h1>${win ? "🏆 Босс жеңілді!" : "👹 Босс әзірге тірі"}</h1>${hp()}<p class="sub">${hits} / 10 дұрыс. Жеңу үшін кемінде 7 керек.${win ? "" : " Тақырыпты жаттығып, қайта шақыр!"}${first ? " +100 XP!" : ""}</p><button class="btn" id="again">Қайта шайқасу</button><a class="btn alt" style="display:block;text-align:center;text-decoration:none;margin-top:8px" href="#/path">🧭 Менің жолым</a>`;
    document.getElementById("again").onclick = () => bossRun(index, chapId);
  };
  ask();
}


// ---- Class challenge: the teacher sends a link with the goal and the class progress so far
function challengePage(index, code) {
  let c; try { c = JSON.parse(decodeURIComponent(escape(atob(code.replace(/-/g, "+").replace(/_/g, "/"))))); } catch (e) { app.innerHTML = `<a class="back" href="#/">← Басты бет</a>${OOPS("Сілтеме дұрыс емес. Мұғалімнен жаңа сілтеме сұра.")}`; return; }
  const all = store.get("sanzhol.challenges", {}); if (!all[c.id]) { all[c.id] = { base: stats.right }; store.set("sanzhol.challenges", all); }
  const mine = Math.max(0, stats.right - all[c.id].base), pc = Math.min(100, Math.round((100 * c.p) / c.g)), today = dayKey(), left = Math.ceil((new Date(c.e) - new Date(today)) / 864e5);
  app.innerHTML = `<a class="back" href="#/">← Басты бет</a><h1>🏁 ${esc(c.t)}</h1><p class="sub">${esc(c.n || "Сынып")} · ${esc(c.s)} – ${esc(c.e)}</p>
    <div class="xpbox" style="display:block"><div class="xpl"><b>Сыныптың жалпы нәтижесі</b><span>${c.p} / ${c.g}</span></div><div class="mini" style="height:18px"><i style="width:${pc}%"></i></div><small>${pc >= 100 ? "🎉 Мақсатқа жетті!" : left > 0 ? `Мерзімге ${left} күн қалды` : left === 0 ? "Бүгін соңғы күн!" : "Мерзімі аяқталды"} · мұғалім жіберген соңғы жаңарту: ${esc(c.u)}</small></div>
    <div class="mestats"><div><b>${mine}</b><span>менің қосқан үлесім (осы ашқаннан бері)</span></div></div>
    <p class="sub">Әрқайсымыз дұрыс жауап берсек, сынып мақсатқа жетеді. Көбірек жаттық — және мұғалімге «Менің жетістіктерім» бетінен есеп жібер, сонда үлесің санға қосылады.</p>
    <a class="btn" style="display:block;text-align:center;text-decoration:none" href="#/review">🔁 Жаттығуды бастау</a>`;
}

// ---- 10-minute practice: one button, about 10 questions: homework that is due, reviews, weak skills and a new skill (choice: smart.js)
const SMWHY = { hw: "📚 Үй тапсырмасы", rev: "🔁 Қайталау", weak: "💪 Әлсіз жерің", base: "🪜 Негізі", cont: "▶️ Жалғастыру", new: "🌱 Жаңа дағды" };
const smLeft = (d) => Math.ceil((new Date(d) - new Date(dayKey())) / 864e5);
const smHomework = (index) => SZSmart.homework(Object.values(hwDefs()).map((h) => ({ ...h, sk: (h.sk || []).filter((id) => findSkill(index, id)) })), (h, id) => (hwProg()[h] || {})[id] || 0, hwDone, smLeft);
const smToday = () => store.get("sanzhol.smart", {})[dayKey()];
function smartCard(index) { // shown when there is something to build the set from
  if (!Object.values(progress).some((p) => p.last) && !smHomework(index).length) return "";
  const t = smToday();
  return `<a class="hero2" id="smartcard" href="#/smart" style="background:linear-gradient(135deg,#2fa35b,#1d7a41);box-shadow:0 6px 0 #1d7a41"><small>${t ? "✅ Бүгін орындалды" : "Бүгінгі жаттығу"}</small><b>✨ 10 минут — саған арналған</b><span>${t ? "Тағы бір жиынтық жасаймыз ба?" : "Үй тапсырмасы, қайталау, әлсіз жерің және жаңа дағды — бәрі бірге"}</span><i style="color:#1d7a41">${t ? "Тағы бастау" : "Бастау"} →</i></a>`;
}
async function smartPage(index) {
  app.innerHTML = '<p class="sub">Саған жаттығу жинап жатырмыз…</p>';
  const P = await pathData(index), here = (id) => !!findSkill(index, id), pr = (id) => progress[id] || {}, now = Date.now();
  const open = {}; for (const m of mistakes()) if (!m.fixed) open[m.sid] = (open[m.sid] || 0) + 1;
  const mk = store.get("sanzhol.mk", {}), row = (id) => [id, pr(id).score, 0, "", 0, (mk[id] || {}).a, (mk[id] || {}).w];
  const isWeak = (id) => !isDone(id) && (SZWeak.is(row(id)) || open[id]), rested = (id) => now - (pr(id).last || 0) > 4 * 36e5;
  const due = dueList(index).map((x) => x.id), rev = due.filter((id) => !isWeak(id));
  const gaps = [...store.get("sanzhol.diagplan", []).flatMap((x) => x.weak || []), ...Object.values(store.get("sanzhol.placement", {})).flatMap((v) => v.gaps || [])].filter((id) => !isDone(id) && !pr(id).last);
  const weak = [...new Set([...Object.keys(progress).filter((id) => isWeak(id) && pr(id).last && rested(id)).sort((a, b) => (open[b] || 0) - (open[a] || 0) || pr(a).score - pr(b).score), ...gaps])].filter(here);
  const base = weak[0] && open[weak[0]] >= 2 && pr(weak[0]).score < 40 ? (await easierOf(weak[0]).catch(() => [])).slice(0, 1).map((k) => k.id) : []; // stuck: first an easier skill it rests on
  // where the student is now: the chapter of the last practised skill, then the next chapters of the same grade
  let lastId = null, lastT = 0; for (const id in progress) if ((pr(id).last || 0) > lastT && here(id)) { lastT = pr(id).last; lastId = id; }
  const ci = lastId ? P.findIndex((c) => c.skills.some((x) => x.id === lastId)) : -1, ahead = ci < 0 ? [] : P.slice(ci).filter((c) => c.grade === P[ci].grade).slice(0, 4);
  const started = ci < 0 ? [] : P[ci].skills.filter((x) => !isDone(x.id) && pr(x.id).last && !isWeak(x.id) && !due.includes(x.id)).sort((a, b) => pr(b.id).last - pr(a.id).last).map((x) => x.id);
  const lv = (c) => (store.get("sanzhol.placement", {})[c.chap.id] || {}).level || 1, fresh = ahead.flatMap((c) => c.skills.filter((x) => !pr(x.id).last && !isDone(x.id) && (x.difficulty || 3) >= lv(c) - 1)).slice(0, 2).map((x) => x.id);
  const set = SZSmart.pick({ hw: smHomework(index), rev, weak, base, cont: started.length >= 3 ? started : [], fresh });
  if (location.hash.slice(2).split("/")[0] !== "smart") return; // the student left while it was loading
  if (!set.length) { app.innerHTML = `<a class="back" href="#/">← Басты бет</a><h1>✨ 10 минут</h1><p class="sub">Жаттығу жинау үшін алдымен деңгейіңді анықта немесе кез келген дағдыны жаттықтыр.</p><a class="btn" style="display:block;text-align:center;text-decoration:none" href="#/placement">🎯 Деңгейімді анықтау</a>`; return; }
  const why = {}; for (const x of set) why[x.id] ||= { why: x.why, hw: x.hw };
  reviewNext({ index, queue: set.map((x) => x.id), i: -1, res: [], retried: new Set(), smart: { why, n: set.length } });
}
function smartSummary(R) {
  const right = R.res.filter((x) => x.right).length, by = {}, all = R.res.length >= R.smart.n, first = all && !smToday();
  for (const x of R.res) { const k = R.smart.why[x.id].why; (by[k] ||= [0, 0])[1]++; if (x.right) by[k][0]++; }
  if (by.rev) { qTick("rev"); stats.reviews++; store.set("sanzhol.stats", stats); }
  if (all) { const d = store.get("sanzhol.smart", {}); d[dayKey()] = (d[dayKey()] || 0) + 1; for (const k of Object.keys(d).sort().slice(0, -60)) delete d[k]; store.set("sanzhol.smart", d); }
  if (first) addXP(20); checkBadges(); if (R.res.length) cloudSync(true); // the teacher sees homework progress at once
  const left = new Set(smHomework(R.index).map((x) => x.id)).size, hard = [...new Set(R.res.filter((x) => !x.right).map((x) => x.id))], streak = reviewStreak();
  app.innerHTML = `<div class="big">${R.res.length && right >= R.res.length * 0.8 ? "👍" : "💪"}</div><div class="score">${right} / ${R.res.length}</div>
    <p class="sub" style="text-align:center">${all ? "✨ Бүгінгі жаттығу аяқталды!" : "Жаттығу ерте аяқталды."}${first ? " <b>+20 XP</b>" : ""}${streak > 1 ? `<br>🔥 ${streak} күн қатарынан!` : ""}</p>
    <div class="card" style="cursor:default">${Object.entries(by).map(([k, v]) => `<div style="display:flex;justify-content:space-between;padding:3px 0"><span>${SMWHY[k]}</span><b>${v[0]} / ${v[1]}</b></div>`).join("") || "Жауап берілген жоқ."}</div>
    ${by.hw ? `<p class="sub">${left ? `📚 Үй тапсырмасынан әлі <b>${left}</b> дағды қалды.` : "📚 🎉 Үй тапсырмасы толық орындалды!"}</p>` : ""}
    ${hard.length ? `<p><b>Тағы бір қарап шық:</b></p>${hard.map((id) => { const m = findSkill(R.index, id); return `<a class="card" href="#/skill/${id}"><b><span class="code">${code(id)}</span> ${esc(m ? m.title : id)}</b></a>`; }).join("")}` : ""}
    <a class="btn" style="display:block;text-align:center;text-decoration:none" href="#/">Басты бет</a>`;
}

// ---- Mixed practice: skills from different chapters interleaved (recent ones and older ones together)
async function mixPage(index, cap = 10) {
  const P = await pathData(index);
  const lists = P.map((c) => c.skills.filter((x) => progress[x.id] && progress[x.id].last).sort((a, b) => progress[b.id].last - progress[a.id].last)).filter((l) => l.length);
  const total = lists.reduce((n, l) => n + l.length, 0);
  if (total < 3) { app.innerHTML = `<a class="back" href="#/">← Басты бет</a><h1>🔀 Аралас жаттығу</h1><p class="sub">Алдымен кемінде 3 дағдыны жаттық, сонда әртүрлі тақырыптардан араластырып береміз.</p>`; return; }
  const queue = [], used = new Set();
  for (let guard = 0; queue.length < Math.min(cap, total) && guard < 200; guard++) {
    const l = lists[guard % lists.length], it = l[Math.floor(Math.random() * Math.random() * l.length)]; // recent skills are likelier
    if (!used.has(it.id)) { used.add(it.id); queue.push(it.id); }
  }
  reviewNext({ index, queue: queue.sort(() => Math.random() - 0.5), i: -1, res: [], retried: new Set() });
}
// ---- Daily review (spaced repetition): skills come back after about 4 hours, 1, 3, 7, 14, 30 days depending on the box they are in.
const GAPS = [0.17, 1, 3, 7, 14, 30]; // days; box 0 (just missed) returns after about 4 hours
const boxOf = (p) => (p.box !== undefined ? p.box : p.mastered ? 3 : p.score >= 60 ? 1 : 0);
function dueList(index) {
  const now = Date.now(), out = [];
  for (const g of index.grades) for (const t of g.topics) for (const sk of t.skills) {
    const p = progress[sk.id]; if (!p || !(p.score || p.mastered || p.last)) continue;
    const b = boxOf(p), due = (p.last || 0) + GAPS[b] * 864e5;
    if (due <= now) out.push({ id: sk.id, b, over: now - due });
  }
  return out.sort((x, y) => x.b - y.b || y.over - x.over);
}
const dayKey = (d = new Date()) => d.toISOString().slice(0, 10);
const allDays = () => new Set([...store.get("sanzhol.days", []), ...store.get("sanzhol.reviewDays", [])]);
function reviewStreak() { // days in a row with any practice; one rest day in any 7 does not break it
  const days = allDays(); let n = 0, d = new Date(), i = 0, lastRest = -99;
  if (!days.has(dayKey(d))) d = new Date(Date.now() - 864e5); // today not done yet: the streak is still alive until tomorrow
  for (;;) {
    if (days.has(dayKey(d))) n++;
    else if (i - lastRest >= 7 && days.has(dayKey(new Date(d.getTime() - 864e5)))) lastRest = i; // free rest day
    else break;
    d = new Date(d.getTime() - 864e5); i++;
  }
  return n;
}
async function reviewPage(index) {
  const list = dueList(index);
  if (!list.length) {
    app.innerHTML = `<a class="back" href="#/">← Басты бет</a><h1>🔁 Бүгінгі қайталау</h1><p class="sub">Қайталайтын дағды әзірге жоқ. Бірнеше дағдыны жаттықтыр — келесі күндері олар осында қайта шығады.</p>`;
    return;
  }
  const R = { index, queue: list.slice(0, 10).map((x) => x.id), i: -1, res: [], retried: new Set() };
  reviewNext(R);
}
async function reviewNext(R) {
  if (R.busy || R.over) return; R.busy = true; // a double tap on "next" must not skip a question
  let s; try {
    let meta = null; while (!meta && R.i < R.queue.length - 1) meta = findSkill(R.index, R.queue[++R.i]);
    if (!meta) return reviewSummary(R);
    try { s = await stateFor(meta, R.queue[R.i]); } catch (e) { R.i--; toast("📶 Интернет жоқ. Байланыс оралғанда қайта бас."); return; }
  } finally { R.busy = false; }
  s.review = R;
  next(s);
}
function reviewSummary(R) {
  if (R.over) return; R.over = true; // counted once, however many times the button is tapped
  if (R.duel) return duelSummary(R);
  if (R.quiz) return quizSummary(R);
  if (R.smart) return smartSummary(R);
  const right = R.res.filter((x) => x.right).length, missed = [...new Set(R.res.filter((x) => !x.right).map((x) => x.id))];
  if (R.res.length) { qTick("rev"); stats.reviews++; store.set("sanzhol.stats", stats); checkBadges(); }
  const streak = reviewStreak(), fixed = R.fix && fixDone(R);
  app.innerHTML = `<div class="big">${R.res.length && right >= R.res.length * 0.8 ? "👍" : "💪"}</div><div class="score">${right} / ${R.res.length}</div>
    ${R.fix ? `<div class="card" style="cursor:default"><b>🎯 ${esc(SZKinds.nameOf(R.fix.kind))}</b><span>${fixed ? "✅ Бұл қатені жеңдің! Қайталанса, қайта еске саламыз." : esc(SZKinds.tipOf(R.fix.kind)) + " Тағы бір рет жаттығып көр."}</span></div>` : ""}<p class="sub" style="text-align:center">${streak > 1 ? `🔥 ${streak} күн қатарынан жаттықтың!` : R.fix ? "Жаттығу аяқталды!" : "Бүгінгі қайталау аяқталды!"}</p>
    ${missed.length ? `<p><b>Қиын болған дағдылар (ертең қайта шығады):</b></p>${missed.map((id) => { const m = findSkill(R.index, id); return `<a class="card" href="#/skill/${id}"><b><span class="code">${code(id)}</span> ${esc(m ? m.title : id)}</b></a>`; }).join("")}` : '<p class="okmsg" style="text-align:center">Бәрін дұрыс орындадың!</p>'}
    <a class="btn" style="display:block;text-align:center;text-decoration:none" href="#/">Басты бет</a>`;
}

function next(s) {
  const R = s.review, seed = R && R.duel ? R.duel.d.s : R && R.quiz ? R.quiz.d.s : null;
  if (seed !== null) { const orig = Math.random; Math.random = mulberry(seed + R.i * 9973); try { s.q = E.makeQuestion(s.skill); } finally { Math.random = orig; } }
  else {
    // redraw when this exact question was asked among the last few
    const key = (q) => q.text + "|" + E.correctText(q);
    s.seen = s.seen || (R && R.fix && R.fix.seen) || [];
    for (let i = 0; i < 15; i++) { s.q = E.makeQuestion(s.skill); if (!s.seen.includes(key(s.q)) && (!R || !R.fix || i > 11 || SZKinds.possible(E, s.q, R.fix.kind, s.meta.id))) break; } // #/fix: prefer questions where that mistake can be made
    s.seen = s.seen.concat(key(s.q)).slice(-8); if (R && R.fix) R.fix.seen = s.seen; // one list for the whole set: a skill comes back several times
  }
  s.done = false;
  draw(s);
  if (R && R.quiz) quizStartTimer(s);
}

function meter(s) {
  if (s.review && s.review.quiz) return `<a class="back" href="#/">← Шығу</a><p class="sub">🎯 ${s.review.i + 1} / ${s.review.queue.length} · ${s.review.quiz.pts} ұпай</p><div class="meter" hidden><i></i><span></span></div>`;
  if (s.review && s.review.smart) return `<a class="back" href="#/">← Басты бет</a><p class="sub">✨ ${s.review.i + 1} / ${s.review.queue.length} · ${SMWHY[(s.review.smart.why[s.meta.id] || {}).why] || ""}</p>
    <div class="skill"><span class="code">${code(s.meta.id)}</span> ${esc(s.meta.title)}</div>
    <div class="meter"><i style="width:${s.score}%"></i><span>${s.score}/100</span></div>`;
  if (s.review && s.review.fix) return `<a class="back" href="#/">← Басты бет</a><p class="sub">🎯 Қателеріммен жұмыс: ${s.review.i + 1} / ${s.review.queue.length}</p><div class="fixhd"><b>${esc(SZKinds.nameOf(s.review.fix.kind))}</b><span>💡 ${esc(SZKinds.tipOf(s.review.fix.kind))}</span></div>
    <div class="skill"><span class="code">${code(s.meta.id)}</span> ${esc(s.meta.title)}</div>
    <div class="meter"><i style="width:${s.score}%"></i><span>${s.score}/100</span></div>`;
  if (s.review) return `<a class="back" href="#/">← Басты бет</a><p class="sub">🔁 Қайталау: ${s.review.i + 1} / ${s.review.queue.length}</p>
    <div class="skill"><span class="code">${code(s.meta.id)}</span> ${esc(s.meta.title)}</div>
    <div class="meter"><i style="width:${s.score}%"></i><span>${s.score}/100</span></div>`;
  return `<a class="back" href="${s.back.href}">← ${esc(s.back.title)}</a>
    <div class="skill"><span class="code">${code(s.meta.id)}</span> ${esc(s.meta.title)}</div>
    <div class="meter"><i style="width:${s.score}%"></i><span>${s.score}/100</span></div>`;
}

function draw(s) {
  const q = s.q;
  let body = `<div class="qcard"><p class="q">${rich(q.text)}</p>${fig(q)}</div>`;
  if (q.type === "text") {
    body += `<div class="opts one">${q.options.map((o) => `<button class="opt txt" data-t="${esc(o)}">${rich(o)}</button>`).join("")}</div>`;
  } else if (q.type === "choice") {
    body += `<div class="opts">${q.options.map((o) => `<button class="opt" data-v="${o}">${E.fmt(o)}${q.unit ? (q.unit === "°" ? "" : " ") + esc(q.unit) : ""}</button>`).join("")}</div>`;
  } else if (q.type === "number") {
    body += q.fields.map((f, i) => `<label class="field">${f.label ? `<span>${rich(f.label)}</span>` : ""}
      <div class="row"><input class="num" data-i="${i}" type="text" inputmode="decimal" autocomplete="off"><b>${esc(f.unit)}</b></div></label>`).join("") +
      `<button class="btn" id="go">Жауап беру</button>`;
  } else if (q.type === "order") {
    s.pool = E.shuffle(q.steps.map((t, i) => ({ t, i })));
    s.chosen = [];
    body += `<div id="chosen" class="chosen"></div><div id="pool" class="pool"></div>
      <button class="btn alt" id="reset">Қайта бастау</button><button class="btn" id="go" disabled>Тексеру</button>`;
  }
  app.innerHTML = `${meter(s)}${body}<div class="msg" id="msg"></div>`;

  if (q.type === "choice") app.querySelectorAll(".opt").forEach((b) => (b.onclick = () => answer(s, Number(b.dataset.v), b)));
  if (q.type === "text") app.querySelectorAll(".opt").forEach((b) => (b.onclick = () => answer(s, b.dataset.t, b)));
  if (q.type === "number") {
    const inputs = [...app.querySelectorAll("input.num")];
    const go = () => inputs.every((x) => x.value.trim()) && answer(s, inputs.map((x) => x.value), null);
    document.getElementById("go").onclick = go;
    inputs.forEach((x) => x.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); }));
    if (!(matchMedia("(pointer: coarse)").matches && q.text.length > 60)) inputs[0].focus(); // on a phone the keyboard would cover a long question: first read, then tap the field
  }
  if (q.type === "order") {
    const render = () => {
      document.getElementById("chosen").innerHTML = s.chosen.map((c, n) => `<div class="step done">${n + 1}. ${rich(c.t)}</div>`).join("") ||
        `<div class="hint">Қадамдарды дұрыс ретімен бас</div>`;
      document.getElementById("pool").innerHTML = s.pool.map((c, n) => `<button class="step" data-n="${n}">${rich(c.t)}</button>`).join("");
      document.getElementById("go").disabled = s.pool.length > 0;
      app.querySelectorAll("#pool .step").forEach((b) => (b.onclick = () => { s.chosen.push(s.pool.splice(Number(b.dataset.n), 1)[0]); render(); }));
    };
    document.getElementById("reset").onclick = () => { s.pool = E.shuffle(q.steps.map((t, i) => ({ t, i }))); s.chosen = []; render(); };
    document.getElementById("go").onclick = () => answer(s, s.chosen.map((c) => c.t), null);
    render();
  }
}

// ---- error patterns: per skill how many answers, how many wrong, and which "likely mistake" hint matched (the misconception). Anonymous counts only;
// they travel with the cloud report (never in the manual link report) and feed the teacher page "Қателер талдауы".
function mkTag(t) { return String(t || "").replace(/<[^>]*>/g, "").replace(/[0-9]+([.,][0-9]+)?/g, "#").replace(/\s+/g, " ").trim().slice(0, 60); }
function noteMisc(sid, right, hint) {
  const M = store.get("sanzhol.mk", {}), e = (M[sid] ||= { a: 0, w: 0, t: {} });
  e.a++;
  if (!right) { e.w++; const k = mkTag(hint); if (k) { e.t[k] = (e.t[k] || 0) + 1; const ks = Object.keys(e.t); if (ks.length > 6) { ks.sort((x, y) => e.t[x] - e.t[y]); delete e.t[ks[0]]; } } }
  const ids = Object.keys(M); if (ids.length > 120) { ids.sort((x, y) => M[x].a - M[y].a); delete M[ids[0]]; }
  store.set("sanzhol.mk", M);
  if (!right) store.set("sanzhol.mkd", SZKinds.note(store.get("sanzhol.mkd", {}), dayKey(), sid, hint)); // the same by day, for "this week" and for #/fix
}
function mkExport() { // [[skill, answers, wrong, [[tag, count], top 2]]] for the 30 skills with most wrong answers
  const M = store.get("sanzhol.mk", {});
  return Object.entries(M).filter(([, e]) => e.w > 0).sort((x, y) => y[1].w - x[1].w).slice(0, 30).map(([id, e]) => [id, e.a, e.w, Object.entries(e.t).sort((x, y) => y[1] - x[1]).slice(0, 2)]);
}
// ---- mistake notebook: every wrong answer is kept on this device (question, right answer, how to solve it). A mistake counts as FIXED
// after 2 right answers in a row on fresh questions of the same skill. Only generated questions are stored, never the teacher's source exercises.
const mistakes = () => store.get("sanzhol.mistakes", []);
const mkey = (sid, q) => sid + "|" + q.text.replace(/\s+/g, " ").slice(0, 160);
function noteMistake(sid, q, right) {
  const L = mistakes();
  if (right) { let ch = false; for (const m of L) if (m.sid === sid && !m.fixed) { m.ok = (m.ok || 0) + 1; if (m.ok >= 2) { m.fixed = dayKey(); ch = true; } } if (L.some((m) => m.sid === sid)) store.set("sanzhol.mistakes", L); return; }
  for (const m of L) if (m.sid === sid && !m.fixed) m.ok = 0; // "in a row": a new mistake restarts the count
  const k = mkey(sid, q), old = L.find((m) => m.k === k);
  if (old) { old.n++; old.ok = 0; old.fixed = null; old.d = dayKey(); }
  else L.unshift({ k, sid, text: q.text, figure: q.figure || null, ans: (() => { try { return E.correctText(q); } catch (e) { return ""; } })(), exp: q.explain || "", d: dayKey(), n: 1, ok: 0, fixed: null });
  store.set("sanzhol.mistakes", L.slice(0, 150));
}
function mistakeChip() {
  const open = mistakes().filter((m) => !m.fixed);
  return open.length ? `<a class="lgn" href="#/mistakes" style="display:block;margin:8px 0">📓 Қателер дәптері: <b>${open.length}</b> қате қайталауды күтіп тұр</a>` : "";
}
async function mistakesPage(index) {
  const L = mistakes(), open = L.filter((m) => !m.fixed), fixed = L.filter((m) => m.fixed), meta = {};
  for (const g of index.grades) for (const t of g.topics) for (const sk of t.skills) meta[sk.id] = sk;
  const bySid = {}; for (const m of open) (bySid[m.sid] ||= []).push(m);
  const sids = Object.keys(bySid).sort((x, y) => bySid[y].length - bySid[x].length);
  app.innerHTML = `<a class="back" href="#/">← Басты бет</a><h1>📓 Қателер дәптері</h1>
    <p class="sub">Қателескен есептерің осында сақталады. Сол дағдыдан жаңа есептерді <b>қатарынан 2 рет</b> дұрыс шығарсаң, қате «түзетілді» болады ✅.</p>
    <div class="card" style="margin:10px 0"><b>Қайталау керек: ${open.length}</b> · түзетілді: ${fixed.length}</div>${fixCard(index)}` +
    (sids.length ? sids.map((sid) => `<div class="card" style="margin:10px 0"><b><span class="code">${esc(code(sid))}</span> ${esc((meta[sid] || {}).title || "")}</b> <small class="sub">· ${bySid[sid].length} қате</small>
      ${bySid[sid].slice(0, 5).map((m) => `<details class="how" style="margin-top:8px"><summary>${rich(m.text.length > 90 ? m.text.slice(0, 90) + "…" : m.text)}${m.n > 1 ? ` <small class="sub">(${m.n} рет)</small>` : ""}</summary><p class="q" style="margin:8px 0">${rich(m.text)}</p>${m.figure ? window.SanzholFigure.svg(m.figure) : ""}<p><b>Дұрыс жауап:</b> ${rich(m.ans)}</p>${m.exp ? `<div class="note"><b>Қалай шешеміз:</b> ${rich(m.exp)}</div>` : ""}</details>`).join("")}
      <a class="btn" style="display:block;text-align:center;text-decoration:none;margin-top:10px" href="#/skill/${esc(sid)}">Жаңа есептермен жаттықтыру →</a></div>`).join("") : `<div class="card"><p>🎉 Қайталайтын қате жоқ! Жаттығуды жалғастыр — қателесіп қалсаң, осында сақталады.</p></div>`) +
    (fixed.length ? `<details class="how"><summary>✅ Түзетілген қателер (${fixed.length})</summary>${fixed.slice(0, 20).map((m) => `<p class="sub">${esc(code(m.sid))} · ${esc(m.fixed)}</p>`).join("")}</details>` : "");
}
// ---- "Қателеріммен жұмыс" (#/fix): 5-8 questions from the skills where this student makes the same KIND of mistake most often (last 14 days, mistake-kinds.js).
const fixMine = (index) => { const on = {}; return SZKinds.mine(store.get("sanzhol.mkd", {}), (id) => (on[id] ??= !!findSkill(index, id))); };
function fixCard(index) { // only when one kind was repeated 3+ times
  const f = fixMine(index);
  return f ? `<a class="lgn" id="fixcard" href="#/fix" style="display:block;margin:8px 0">🎯 Қателеріммен жұмыс: <b>${esc(SZKinds.nameOf(f.kind))}</b> · ${f.n} рет →</a>` : "";
}
function fixPage(index) {
  const f = fixMine(index);
  if (!f) { app.innerHTML = `<a class="back" href="#/">← Басты бет</a><h1>🎯 Қателеріммен жұмыс</h1><p class="sub">Қазір жиі қайталанатын қатең жоқ. Жаттығуды жалғастыр!</p>`; return; }
  const queue = SZKinds.queue(f.skills);
  reviewNext({ index, queue, i: -1, res: [], retried: new Set(queue), fix: { kind: f.kind, n: queue.length } }); // "retried": every skill comes several times anyway
}
function fixDone(R) { // most answers right: this kind counts as worked through and the card goes away until the mistake is repeated
  if (R.res.length < R.fix.n || R.res.filter((x) => x.right).length < R.fix.n * 0.8) return false;
  store.set("sanzhol.mkd", SZKinds.done(store.get("sanzhol.mkd", {}), R.fix.kind, dayKey())); return true;
}
// ---- step back: after two wrong answers in a row on a hard skill, offer the easier skills of the same section; when one of them is
// practised well enough (70+), offer the way back. "Easier" = same section, lower difficulty (nothing invented), not yet mastered.
const stepback = () => store.get("sanzhol.stepback", {});
let __prq = null;
let __skp = null;
async function prereqSkip() { if (__skp) return __skp; try { __skp = new Set((await load(SZ.p("prereq-skip.json") + "")).skip || []); } catch (e) { __skp = new Set(); } return __skp; }
async function prereqLinks() { if (__prq) return __prq; try { __prq = (await load(SZ.p("prereq-links.json") + "")).links || {}; } catch (e) { __prq = {}; } return __prq; }
async function easierOf(id) { // skills to step back to: easier ones of the same section first, then basic skills of the prerequisite chapters (draft map, see graph.html)
  if (!window.__szIndex) return [];
  const P = await pathData(window.__szIndex), links = await prereqLinks(), meta = {};
  for (const c of P) for (const k of c.skills) meta[k.id] = k;
  return SZPrereq.stepBack(P, links, id, isDone, 2, await prereqSkip()).map((x) => meta[x.id]).filter(Boolean);
}
async function stepOffer(s) {
  const id = s.meta.id, ez = await easierOf(id);
  if (!ez.length) return;
  const sb = stepback(); sb[id] = { to: ez.map((k) => k.id), at: Date.now() }; store.set("sanzhol.stepback", sb);
  const box = document.getElementById("msg"); if (!box || !document.body.contains(box)) return;
  box.insertAdjacentHTML("beforeend", `<div class="how" style="background:#eaf4ff;border-color:#9cc4f0"><b>🪜 Қиындап кетті ме?</b> Бұл дағды алдыңғы дағдыларға сүйенеді. Алдымен жеңілірек дағдыны жаттықтырып ал, сосын осыған қайтамыз:<div style="margin-top:6px">${ez.map((k) => `<a class="btn alt" style="display:block;text-align:center;text-decoration:none;margin:4px 0" href="#/skill/${k.id}">${esc(code(k.id))} · ${esc(k.title)}</a>`).join("")}</div></div>`);
}
function stepBackHome(sid) { // called when a skill was practised: if it was a step-back target and is good enough now, offer the way back
  const sb = stepback(), keys = Object.keys(sb).filter((f) => sb[f].to.includes(sid));
  if (!keys.length || (progress[sid] || {}).score < 70 && !(progress[sid] || {}).mastered) return;
  const from = keys[0]; delete sb[from]; store.set("sanzhol.stepback", sb);
  toast(`↩️ <b>Жарайсың!</b> Енді қиын болған дағдыға қайт: <a href="#/skill/${from}">${esc(code(from))}</a>`);
}
const PRAISE = ["Дұрыс!", "Тамаша!", "Керемет!", "Жарайсың!", "Дәл солай!"];
function answer(s, response, el) {
  if (s.done) return;
  s.done = true;
  const q = s.q;
  const right = E.check(q, response);
  s.asked++;
  app.querySelectorAll("button,input").forEach((x) => (x.disabled = true));
  if (el) el.classList.add(right ? "ok" : "bad");
  if (q.type === "choice" && !right) app.querySelectorAll(".opt").forEach((b) => Number(b.dataset.v) === q.answer && b.classList.add("ok"));
  if (q.type === "text" && !right) app.querySelectorAll(".opt").forEach((b) => b.dataset.t === q.answer && b.classList.add("ok"));
  if (right) { s.right++; s.score = Math.min(100, s.score + (s.score >= 80 ? 5 : 10)); }
  else { s.score = Math.max(0, s.score - 15); s.wrong.push(q.text.replace(/\n/g, " ") + " → " + E.correctText(q)); if (q.figure) (s.figs ||= {})[s.wrong.length - 1] = fig(q); }
  const pp = progress[s.meta.id] || {}, b0 = boxOf(pp), now = Date.now();
  // spaced repetition: a right answer moves the skill up one box (at most once per 12 hours), a wrong one sends it back to box 0
  if (s.score >= 100 && !pp.mastered) { addXP(50); qTick("mast"); }
  progress[s.meta.id] = { score: s.score, mastered: s.score >= 100 || pp.mastered, last: now, box: right ? (now - (pp.last || 0) > 432e5 ? Math.min(5, b0 + 1) : b0) : 0 };
  store.set("sanzhol.progress", progress);
  recordPractice(right); if (right) hwTick(s.meta.id, s.review && s.review.smart && (s.review.smart.why[s.meta.id] || {}).hw);
  s.wrongRun = right ? 0 : (s.wrongRun || 0) + 1; if (right) stepBackHome(s.meta.id);
  if (!s.review || !s.review.quiz) noteMistake(s.meta.id, q, right, response);
  if (!s.review || !s.review.quiz) { try { noteMisc(s.meta.id, right, right ? "" : E.diagnose(q, response)); } catch (e) {} }
  app.querySelector(".meter i").style.width = s.score + "%";
  app.querySelector(".meter span").textContent = s.score + "/100";
  const qnote = s.review && s.review.quiz ? quizScore(s, right, response === "__t") : "";
  document.getElementById("msg").innerHTML = qnote + (right ? (qnote ? "" : `<div class="fb good">✅ ${PRAISE[Math.floor(Math.random() * PRAISE.length)]}${stats.run >= 3 ? ` <span class="fire">🔥 ${stats.run}</span>` : ""}</div>`) : `<div class="fb miss"><small>Ештеңе етпейді! Дұрыс жауап:</small><b>${rich(E.correctText(q))}</b></div>`) +
    (!right && E.diagnose(q, response) ? `<div class="how wrongx" style="background:#fff3cd;border-color:#f0d27a"><b>💡 Ықтимал қате:</b> ${rich(E.diagnose(q, response))}</div>` : "") +
    (q.explain ? (right ? `<details class="how"><summary>Қалай шығарылады?</summary><div class="note">${rich(q.explain)}</div></details>`
      : `<div class="how wrongx"><b>Қалай шешеміз:</b><div class="note">${rich(q.explain)}</div></div>`) : "");
  if (!right && !s.review && s.wrongRun >= 2 && s.score < 40 && !s.stepOffered) { s.stepOffered = true; stepOffer(s); }
  document.getElementById("msg").insertAdjacentHTML("beforeend", `<div class="rptw"><button class="rptb" id="rpt" type="button">⚑ Сұрақта қате бар ма?</button></div>`);
  document.getElementById("rpt").onclick = () => reportQuestion(s.meta.id, q, document.querySelector(".rptw"));
  if (s.review) {
    const R = s.review, id = s.meta.id;
    R.res.push({ id, right });
    if (!right && !R.duel && !R.quiz && !R.retried.has(id)) { R.retried.add(id); R.queue.push(id); } // a missed skill comes back once, later in the same session
    const lastQ = R.i >= R.queue.length - 1;
    app.insertAdjacentHTML("beforeend", `<button class="btn" id="next">${lastQ ? "Нәтижені көру" : "Келесі"}</button><button class="btn alt" id="stop">Аяқтау</button>`);
    document.getElementById("next").onclick = () => (lastQ ? reviewSummary(R) : reviewNext(R));
    document.getElementById("stop").onclick = () => reviewSummary(R);
    setTimeout(() => afterAnswer(right), 250);
    return;
  }
  const mastered = s.score >= 100;
  app.insertAdjacentHTML("beforeend", `<button class="btn" id="next">${mastered ? "🏅 Игердің!" : "Әрі қарай"}</button>
    <button class="btn alt" id="stop">Аяқтау және нәтиже</button>`);
  document.getElementById("next").onclick = () => (mastered ? summary(s, true) : next(s));
  document.getElementById("stop").onclick = () => summary(s, false);
  // Focus later: the Enter key that submitted the answer must not also press the new button.
  setTimeout(() => afterAnswer(right), 250);
}
// a quick double tap on "next": the second tap must not press whatever the new screen put under the finger (the menu, an answer)
let nextTap = null;
document.addEventListener("click", (e) => {
  if (nextTap && e.detail > 0 && Date.now() - nextTap.t < 450 && Math.hypot(e.clientX - nextTap.x, e.clientY - nextTap.y) < 30) { e.preventDefault(); e.stopPropagation(); return; }
  nextTap = e.target.closest && e.target.closest("#next") ? { t: Date.now(), x: e.clientX, y: e.clientY } : null;
}, true);
// the button gets the focus; after a wrong answer the page moves so that the right answer and "how to solve" are not hidden below the screen or behind the button
function afterAnswer(right) {
  const n = document.getElementById("next"), m = document.getElementById("msg"); if (!n || !m) return;
  n.focus({ preventScroll: true }); if (right) return;
  const last = [...m.querySelectorAll(".fb,.wrongx")].pop(); if (!last) return;
  const space = innerHeight - n.offsetHeight - 40, down = last.getBoundingClientRect().bottom - space, top = m.getBoundingClientRect().top - 12;
  if (down > 0) scrollBy({ top: Math.min(down, Math.max(top, 0)), behavior: document.body.classList.contains("calm") ? "auto" : "smooth" });
}

function summary(s, mastered) {
  cloudSync();
  const report = `Санжол | ${s.back.grade}-сынып | ${s.back.title} | ${s.meta.title}\nЕсеп: ${s.asked}, дұрыс: ${s.right}, деңгей: ${s.score}/100${mastered ? " (игерілді)" : ""}\nҚателер:\n${s.wrong.join("\n") || "жоқ"}`;
  const pc = s.asked ? s.right / s.asked : 0, stars = mastered || pc >= 0.9 ? 3 : pc >= 0.6 ? 2 : 1;
  const say = mastered ? "Керемет! Дағдыны игердің! 🏅" : pc >= 0.9 ? "Тамаша жұмыс! Қыран сенімен мақтанады!" : pc >= 0.6 ? "Жақсы! Тағы бір рет — және одан да жақсы болады." : "Қателесу — үйрену жолы. Қайталайық, міндетті түрде шығады!";
  app.innerHTML = `<div class="sumhd"><div class="mas">${MAS(mastered || pc >= 0.9 ? "cheer" : pc >= 0.6 ? "happy" : "sad")}</div><div class="bub" style="margin:0;flex:1">${say}</div></div>
    <div class="stars">${[1, 2, 3].map((i) => `<span class="${i <= stars ? "on" : ""}">★</span>`).join("")}</div>
    <div class="score">${s.right} / ${s.asked}</div>
    <p class="sub" style="text-align:center">${esc(s.meta.title)}<br>Деңгей: ${s.score}/100</p>
    ${s.wrong.length ? `<p><b>Қайталау керек:</b></p>${s.wrong.map((w, i) => `<div class="wrong">${rich(w)}${(s.figs || {})[i] || ""}</div>`).join("")}` : ""}
    <button class="btn" id="more">${mastered ? "Тағы жаттығу" : "Жалғастыру"}</button>
    <a class="btn alt" style="display:block;text-align:center;text-decoration:none" href="${s.back.href}">Дағдылар</a>
    <p class="sub" style="margin-top:22px">Нәтижені мұғалімге жіберу үшін көшіріп ал:</p><textarea readonly>${esc(report)}</textarea>`;
  document.getElementById("more").onclick = () => { if (mastered) s.score = 0; next(s); };
}

// ---------- Search across the whole site ----------
const norm = (t) => String(t).toLowerCase().replace(/[.\-_]/g, "");
let searchData = null;
async function loadSearch() {
  if (searchData) return searchData;
  const index = await load(SZ.p("index.json") + ""), { cur, map } = await loadCur();
  const secTitle = {}, secPath = {};
  for (const g of cur.grades) for (const c of g.chapters) for (const [id, t] of c.sections) { secTitle[id] = t; secPath[id] = `${g.grade}-сынып › ${c.title} › ${t}`; }
  for (const c of cur.extra.chapters) for (const [id, t] of c.sections) { secTitle[id] = t; secPath[id] = `Қосымша › ${c.title} › ${t}`; }
  const items = allSkills(index).map((s) => {
    const sec = map[s.id] ? map[s.id][0] : null, path = (sec && secPath[sec]) || s.topic;
    return { s, path, hay: norm(`${s.id} ${s.title} ${path} ${s.topic}`) };
  });
  const chapters = [];
  for (const g of cur.grades) for (const c of g.chapters) chapters.push({ href: `#/chapter/${c.id}`, title: `${g.grade}-сынып · ${c.title}`, hay: norm(`${g.grade} ${c.title} ${c.sections.map((x) => x[1]).join(" ")}`) });
  for (const c of cur.extra.chapters) chapters.push({ href: `#/extra`, title: `Қосымша · ${c.title}`, hay: norm(`қосымша ${c.title} ${c.sections.map((x) => x[1]).join(" ")}`) });
  return (searchData = { items, chapters });
}
async function doSearch(q) {
  const words = q.trim().split(/\s+/).map(norm).filter(Boolean);
  if (!words.length) return route();
  const { items, chapters } = await loadSearch();
  const ok = (h) => words.every((w) => h.includes(w));
  const ch = chapters.filter((c) => ok(c.hay)).slice(0, 8);
  const strong = (i) => { const h = norm(`${i.s.id} ${i.s.title} ${i.path}`); return words.every((w) => h.includes(w)) ? 0 : 1; }; // title/section match first, topic-name match after
  const found = items.filter((i) => ok(i.hay)).sort((a, b) => strong(a) - strong(b));
  const list = found.slice(0, 60);
  app.innerHTML = `<h1>Іздеу</h1><p class="sub">${found.length} дағды табылды${found.length > 60 ? " (алғашқы 60)" : ""}</p>` +
    (ch.length ? `<h3 class="sub-h">Тараулар</h3>` + ch.map((c) => `<a class="card" href="${c.href}"><b>${esc(c.title)}</b></a>`).join("") : "") +
    (list.length ? `<h3 class="sub-h">Дағдылар</h3>` + list.map(({ s, path }) => `<a class="card" href="#/skill/${s.id}"><b><span class="code">${code(s.id)}</span> ${esc(s.title)}</b><span class="path">${esc(path)}</span>${dots(s.difficulty)}</a>`).join("") : `<p class="sub">Ештеңе табылмады.</p>`);
}
const qbox = document.getElementById("q");
let qTimer;
if (qbox) {
  qbox.addEventListener("input", () => { clearTimeout(qTimer); qTimer = setTimeout(() => doSearch(qbox.value).catch(() => {}), 200); });
  qbox.addEventListener("keydown", (e) => { if (e.key === "Enter") { clearTimeout(qTimer); doSearch(qbox.value).catch(() => {}); } });
}
window.addEventListener("hashchange", () => { if (qbox) qbox.value = ""; route(); });
route();

// ---- "report a problem with this question": goes to the platform owner (signed in) or waits in a small queue on this device until signed in
function reportQuestion(sid, q, box) {
  const kinds = [["wrong", "Жауабы дұрыс емес сияқты"], ["unclear", "Сұрақ түсініксіз"], ["typo", "Қате жазылған"], ["level", "Тым қиын немесе тым оңай"]];
  box.innerHTML = kinds.map(([k, t]) => `<button class="rptb big" data-k="${k}" type="button">${t}</button>`).join("") + `<button class="rptb" data-k="" type="button">Болдырмау</button>`;
  box.querySelectorAll("button").forEach((b) => (b.onclick = async () => {
    if (!b.dataset.k) { box.innerHTML = `<button class="rptb" id="rpt" type="button">⚑ Сұрақта қате бар ма?</button>`; document.getElementById("rpt").onclick = () => reportQuestion(sid, q, box); return; }
    let ans = ""; try { ans = E.correctText(q); } catch (e) {}
    const opts = Array.isArray(q.options) ? " | нұсқалар: " + q.options.map((o) => String(o)).join("; ") : "";
    const sample = (String(q.text).replace(/\s+/g, " ") + opts + " | жауап: " + ans).slice(0, 600);
    const item = { p_skill: sid, p_kind: b.dataset.k, p_sample: sample };
    const Q = store.get("sanzhol.qreports", []) || []; Q.push(item); store.set("sanzhol.qreports", Q.slice(-20));
    box.innerHTML = `<div class="sub">Рақмет! Хабарландық. ✅</div>`;
    flushReports();
  }));
}
async function flushReports() {
  if (!window.AuthAPI || !AuthAPI.ok || !AuthAPI.signedIn()) return;
  let Q = store.get("sanzhol.qreports", []) || []; if (!Q.length) return;
  const keep = []; for (const it of Q) { try { await AuthAPI.rpc("question_report", it); } catch (e) { if (!/too many|bad /.test(String(e && e.message))) keep.push(it); } }
  store.set("sanzhol.qreports", keep);
}
setTimeout(flushReports, 5000);
