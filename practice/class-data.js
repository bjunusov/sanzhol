// Class pages (early warning, class map, class report, group comparison, student report, school overview, class goal, teams, lesson plan):
// one place that gives them the students' reports, either from the cloud (students who sign in with a card) or from the codes loaded in this browser.
// Needs cloud-config.js and auth-api.js before it. Names are joined here in the browser. Pure parts are tested by practice/tools/test-class-data.js.
(() => {
  const DAY = 864e5, num = (v) => (typeof v === "number" && isFinite(v) ? v : 0), ago = (d, today) => Math.round((new Date(today) - new Date(d)) / DAY);
  // cloud rows -> the same shape as the codes loaded in the browser: {key, name, group, date, st, a30, r, q, m, rv, mn, hw, s}
  function toRecs(rows, names) {
    return (rows || []).map((r) => { const p = r.p || {}, nm = r.name || names[r.id] || ""; return { ...p, st: num(p.st), a30: num(p.a30), r: num(p.r), q: num(p.q), m: num(p.m), rv: num(p.rv), mn: num(p.mn), s: Array.isArray(p.s) ? p.s : [], key: r.id, name: nm || "№" + r.num, noname: !nm, group: r.group || "", date: r.d }; });
  }
  // students of the groups who have never sent a report
  function silentOf(ov, recs, names) {
    const have = new Set(recs.map((x) => x.key));
    return ((ov && ov.groups) || []).flatMap((g) => (g.students || []).filter((s) => !have.has(s.id)).map((s) => { const nm = s.name || names[s.id] || ""; return { key: s.id, name: nm || "№" + s.num, noname: !nm, group: g.name, date: "", st: 0, a30: 0, r: 0, q: 0, m: 0, rv: 0, mn: 0, s: [], silent: true, claimed: s.claimed !== false }; }));
  }
  const rosterOf = (ov, names) => Object.fromEntries(((ov && ov.groups) || []).map((g) => [g.name, (g.students || []).map((s) => s.name || names[s.id] || "№" + s.num)]));
  // homework sent to groups in the shape of the link homework; older than a month is left out, so that it is not held against a student forever
  const hwOf = (list, today) => (list || []).filter((a) => !a.archived && ago(a.due, today) <= 30).map((a) => ({ id: a.id, t: a.title, g: a.group, d: a.due, sk: a.skills || [] }));
  // "minutes this week" of a student who stopped weeks ago is not this week's: 0 in the newest report when it is over 7 days old
  function fresh(recs, today) {
    const last = {}; for (const x of recs) if (!last[x.key] || x.date > last[x.key]) last[x.key] = x.date;
    return recs.map((x) => (x.date === last[x.key] && ago(x.date, today) > 7 ? { ...x, mn: 0 } : x));
  }
  // which source to open: an explicit link (student k / group g) goes where that student or group exists; then the teacher's last choice; then the cloud if it has data
  function choose({ local, cloud, saved, k, g }) {
    const has = (L) => L.some((x) => (k ? x.key === k : (x.group || "") === g));
    if (!cloud) return "local"; if (k || g) { const a = has(cloud), b = has(local); if (a !== b) return a ? "cloud" : "local"; }
    return saved === "local" && local.length ? "local" : saved === "cloud" || cloud.length || !local.length ? "cloud" : "local";
  }
  // one point per week for charts, newest last: a student can have a report for every day
  function weekly(hist, max) {
    if (hist.length <= max) return hist; const w = (d) => Math.floor((new Date(d) / DAY + 3) / 7), by = new Map(); for (const h of hist) by.set(w(h.date), h); return [...by.values()].slice(-max);
  }
  const pure = { toRecs, silentOf, rosterOf, hwOf, fresh, choose, weekly };
  if (typeof module !== "undefined") { module.exports = pure; return; }

  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } }, today = new Date().toISOString().slice(0, 10), local = () => get("sanzhol.practice", []);
  let SRC = "local", C = null, signed = false;
  async function ready() {
    signed = !!(window.AuthAPI && AuthAPI.ok && AuthAPI.signedIn()); if (!signed) return;
    const out = document.getElementById("out"), q = new URLSearchParams(location.search); if (out && !out.innerHTML.trim()) out.innerHTML = '<p class="sub">Жүктелуде…</p>';
    let err = ""; try { const N = get("sanzhol.acct.names", {}), [ov, rows, hw] = await Promise.all([AuthAPI.rpc("acct_overview"), AuthAPI.rpc("acct_reports"), AuthAPI.rpc("acct_hw_list").catch(() => [])]), recs = toRecs(rows, N); C = { recs, silent: silentOf(ov, recs, N), roster: rosterOf(ov, N), hw: hwOf(hw, today) }; } catch (e) { err = window.AuthAPI && AuthAPI.why ? AuthAPI.why(e).replace(/\.$/, "") : "қате"; }
    if (out) out.innerHTML = "";
    let saved = null; try { saved = localStorage.getItem("sanzhol.src"); } catch (e) {}
    SRC = choose({ local: local(), cloud: C && C.recs, saved, k: q.get("k"), g: q.get("g") }); picker(err);
  }
  function picker(err) {
    const row = document.createElement("div"); row.className = "row noprint"; const at = document.querySelector("main .row, main .box2, main #tabs, main #pick") || document.querySelector("main > *");
    row.innerHTML = C ? `<label>Дерек көзі <select id="clsrc"><option value="cloud">Бұлт (карточкамен кіргендер)</option><option value="local">Осы браузердегі кодтар</option></select></label>` : `<span class="sub"></span>`;
    if (C) { const s = row.querySelector("select"); s.value = SRC; s.onchange = () => { localStorage.setItem("sanzhol.src", s.value); location.href = location.pathname; }; } else row.firstChild.textContent = "⚠️ Бұлт деректері жүктелмеді (" + err + "). Осы браузердегі кодтар көрсетілді.";
    at.before(row);
  }
  const cloud = () => SRC === "cloud" && !!C;
  window.SZClass = {
    ready, weekly, cloud, practice: () => (cloud() ? C.recs : local()), current: () => (cloud() ? fresh(C.recs, today) : local()), silent: () => (cloud() ? C.silent : []),
    assign: () => (cloud() ? [...get("sanzhol.assign", []), ...C.hw].sort((a, b) => ((a.d || "") < (b.d || "") ? -1 : 1)) : get("sanzhol.assign", [])), roster: () => (cloud() ? C.roster : get("sanzhol.roster", {})),
    empty: () => `<p class="sub">${cloud() ? "Бұлтта әзірге есеп жоқ. Оқушы карточкамен кіріп жаттыққанда деректер осында өздігінен шығады." : "Әзірге оқушы есебі жоқ. " + (signed ? "Бұл браузерге код жүктелмеген." : 'Оқушылар карточкамен кірсе, <a href="account.html">Кабинетке</a> кіріңіз: деректер өздігінен шығады. Болмаса «Нәтижелер» бетінде кодтарды жүктеңіз.')}</p>`,
  };
})();
