// Санжол: what the parent page works out from the child's own reports (no names, nothing is sent). Pure functions, tested by practice/tools/test-parent-insights.js.
//   H = [{ d, p }] reports of the last 60 days, oldest first. p.sc = { day: seconds }, p.dy = practice days, p.m = mastered skills so far, p.mw = [[day, skill, kind, count]], p.s = skill rows (weak.js)
(() => {
  const W = typeof module !== "undefined" ? require("./weak.js") : window.SZWeak, KIND = typeof module !== "undefined" ? require("./mistake-kinds.js") : window.SZKinds;
  const num = (d) => Math.floor(Date.parse(d + "T00:00:00Z") / 864e5), str = (n) => new Date(n * 864e5).toISOString().slice(0, 10), monday = (n) => n - ((n + 3) % 7);
  const minutes = (H) => { const M = {}; for (const r of H) for (const [d, s] of Object.entries((r.p || {}).sc || {})) M[d] = Math.max(M[d] || 0, +s || 0); return M; };

  // the last 8 weeks (Monday to Sunday): [{ from, min, days, got, now }]; weeks before the first report are left out
  function weeks(H, today) {
    if (!H.length) return []; const M = minutes(H), D = new Set([...H.flatMap((r) => (r.p || {}).dy || []), ...Object.keys(M)]), t = num(today), out = [];
    const first = Math.min(...[...D].map(num), num(H[0].d)), at = (n) => { const r = H.filter((x) => num(x.d) <= n).pop(); return r ? (r.p || {}).m || 0 : null; };
    for (let i = 7; i >= 0; i--) {
      const a = monday(t) - 7 * i, b = Math.min(a + 6, t); if (b < first) continue;
      let sec = 0, days = 0; for (let n = a; n <= b; n++) { sec += M[str(n)] || 0; if (D.has(str(n))) days++; }
      const m0 = at(a - 1), m1 = at(b), base = m0 == null ? (H[0].p || {}).m || 0 : m0;
      out.push({ from: str(a), min: Math.ceil(sec / 60), days, got: m1 == null ? 0 : Math.max(0, m1 - base), now: i === 0 });
    }
    return out;
  }
  // the last 4 full weeks against the 3 before them, minutes per week; null when there is too little to compare
  function trend(w) {
    const f = w.filter((x) => !x.now), a = f.slice(-4), b = f.slice(0, -4); if (b.length < 2) return null;
    const av = (l) => l.reduce((s, x) => s + x.min, 0) / l.length, x = av(a), y = av(b); if (x + y < 10) return null;
    return x > y * 1.2 + 2 ? "up" : x < y * 0.8 - 2 ? "down" : "same";
  }
  // the kinds of mistakes of the last 28 days made 3 times or more, at most 3: [{ kind, n, less }]; less = clearly fewer in the last 14 days although the child went on practising
  function mistakes(H, today) {
    const t = num(today), R = {}; for (const r of H) for (const [d, sid, key, n] of (r.p || {}).mw || []) { const k = d + "|" + sid + "|" + key; R[k] = Math.max(R[k] || 0, +n || 0); }
    const K = {}; for (const k in R) { const [d, , key] = k.split("|"), ago = t - num(d); if (!KIND.nameOf(key) || key[0] === "~" || !(ago >= 0 && ago < 28)) continue; const e = (K[key] ||= { kind: key, n: 0, late: 0 }); e.n += R[k]; if (ago < 14) e.late += R[k]; }
    const M = minutes(H), sum = (lo, hi) => Object.entries(M).reduce((s, [d, x]) => s + (t - num(d) >= lo && t - num(d) < hi ? x : 0), 0), went = sum(0, 14) > 0 && sum(0, 14) >= sum(14, 28) * 0.7;
    return Object.values(K).filter((e) => e.n >= 3).sort((a, b) => b.n - a.n).slice(0, 3).map((e) => ({ kind: e.kind, n: e.n, less: went && e.n - e.late >= 3 && e.late * 2 <= e.n - e.late }));
  }
  // one curriculum section: rows = the child's rows of its skills, n = how many skills it has -> "good" | "mid" | "weak" | "none"
  function level(rows, n) {
    const r = rows.filter((y) => y[2] || y[1] > 0 || y[5] > 0); if (!r.length) return "none";
    const av = r.reduce((s, y) => s + (y[2] ? 100 : Math.min(100, y[1] || 0)), 0) / r.length;
    if (r.some(W.is) && av < 60) return "weak"; return av >= 75 && r.length >= Math.min(3, Math.ceil(n / 2)) && !r.some(W.is) ? "good" : "mid";
  }
  // a test: topics = section ids, SK = { section: [skill ids] } -> { rows: [[section, level]], todo: up to 3 skill ids (weak ones first, then untouched topics) }
  function ready(topics, SK, s) {
    const by = Object.fromEntries((s || []).map((y) => [y[0], y])), T = topics.filter((x) => (SK[x] || []).length), rows = T.map((x) => [x, level(SK[x].map((i) => by[i]).filter(Boolean), SK[x].length)]);
    const weak = [...new Set(T.flatMap((x) => SK[x]))].filter((i) => by[i] && W.is(by[i])).sort((a, b) => by[a][1] - by[b][1]);
    const fresh = rows.filter((r) => r[1] === "none").map((r) => SK[r[0]][0]), mid = rows.filter((r) => r[1] === "mid").map((r) => SK[r[0]].find((i) => !by[i] || !by[i][2])).filter(Boolean);
    return { rows, todo: [...new Set([...weak.slice(0, fresh.length ? 2 : 3), ...fresh, ...weak, ...mid])].slice(0, 3) };
  }
  // curriculum.json + curriculum-map.json -> { T: { section: title }, SK: { section: [skill ids] } }
  function sections(cur, map) {
    const T = {}, SK = {}; for (const id in map) (SK[map[id][0]] ||= []).push(id);
    for (const g of cur.grades) for (const c of g.chapters) for (const x of c.sections) { T[x[0]] = x[1]; if (x[2]) SK[x[0]] = x[2]; } for (const k in SK) if (!T[k]) delete SK[k]; return { T, SK };
  }
  // which grade: written in the group's name ("7А", "5 «Білім»", "8-сынып"), otherwise the grade of most of the practised skills; null when nothing is known
  function gradeOf(group, cur, SK, s) {
    const has = (g) => cur.grades.some((x) => String(x.grade) === String(g)), m = String(group || "").match(/(?:^|[^0-9])(1[01]|[1-9])(?=\s*(?:-\s*)?(?:сынып|[«"]|[А-ЯЁӘҒҚҢӨҰҮҺІA-Z](?![а-яёәғқңөұүһі]{2})))/);
    if (m && has(m[1])) return m[1];
    const by = new Set((s || []).filter((y) => y[2] || y[1] > 0 || y[5] > 0).map((y) => y[0])), n = cur.grades.map((g) => [String(g.grade), g.chapters.flatMap((c) => c.sections).reduce((t, x) => t + (SK[x[0]] || []).filter((i) => by.has(i)).length, 0)]).sort((a, b) => b[1] - a[1])[0];
    return n && n[1] ? n[0] : null;
  }
  // the year: { good, mid, none, all, chapters: [{ title, good, mid, none, all }] } counted in sections that have exercises; "mid" = begun
  function year(grade, cur, SK, s) {
    const by = Object.fromEntries((s || []).map((y) => [y[0], y])), sum = { good: 0, mid: 0, none: 0, all: 0, chapters: [] }, g = cur.grades.find((x) => String(x.grade) === String(grade)); if (!g) return sum;
    for (const c of g.chapters) { const o = { title: c.title, good: 0, mid: 0, none: 0, all: 0 }; for (const x of c.sections) { const k = SK[x[0]] || []; if (!k.length) continue; const l = level(k.map((i) => by[i]).filter(Boolean), k.length), f = l === "weak" ? "mid" : l; o[f]++; o.all++; sum[f]++; sum.all++; } if (o.all) sum.chapters.push(o); }
    return sum;
  }
  // the last 5 weeks day by day, Monday first: [{ d, min, on, future }], on = practised that day; habit: "good" (spread out), "rare", "rush" (most of the time in one day) or null (too little)
  function month(H, today) {
    const M = minutes(H), D = new Set([...H.flatMap((r) => (r.p || {}).dy || []), ...Object.keys(M).filter((d) => M[d] > 0)]), t = num(today), a = monday(t) - 28;
    const days = Array.from({ length: 35 }, (_, i) => ({ d: str(a + i), min: Math.ceil((M[str(a + i)] || 0) / 60), on: D.has(str(a + i)), future: a + i > t })), last = days.filter((x) => !x.future && num(x.d) > t - 28), n = last.filter((x) => x.on).length, tot = last.reduce((s, x) => s + x.min, 0);
    const habit = !n ? null : n >= 10 ? "good" : tot >= 40 && Math.max(...last.map((x) => x.min)) >= tot * 0.6 ? "rush" : "rare";
    return { days, n, habit };
  }
  // what is kept on the parent's own phone after a visit, and what changed since the visit before (prev = the last visit of an EARLIER day)
  const snap = (H, today) => { const p = (H[H.length - 1] || {}).p || {}; return { d: today, m: p.m || 0, r: p.r || 0, sec: minutes(H)[today] || 0, less: mistakes(H, today).filter((x) => x.less).map((x) => x.kind) }; };
  const visit = (old, now) => (!old || !old.now ? { now } : old.now.d < now.d ? { prev: old.now, now } : { prev: old.prev, now: old.now }); // several visits in one day are compared with the same earlier day
  function since(prev, H, today) {
    if (!prev || prev.d >= today) return null; const M = minutes(H), n = snap(H, today), sec = Object.entries(M).reduce((s, [d, x]) => s + (d >= prev.d ? x : 0), 0) - (prev.sec || 0);
    return { d: prev.d, min: Math.max(0, Math.ceil(sec / 60)), got: Math.max(0, n.m - prev.m), right: Math.max(0, n.r - prev.r), less: n.less.filter((k) => !(prev.less || []).includes(k)) };
  }
  const api = { gradeOf, year, month, snap, visit, since, weeks, trend, mistakes, level, ready, sections };
  if (typeof module !== "undefined") module.exports = api; else window.SZParent = api;
})();
