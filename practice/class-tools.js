// Санжол: small calculations for the teacher's lesson: study pairs, the 5-minute warm-up, is the group ready for a test.
// Pure functions, tested by practice/tools/test-class-tools.js. A student = { key, name, s: rows of weak.js, mw: [[day, skill, kind, count]] }. Nothing is sent anywhere.
(() => {
  const N = typeof module !== "undefined", W = N ? require("./weak.js") : window.SZWeak, P = N ? require("./parent-insights.js") : window.SZParent;
  // the newest report of every student of a group, and the students without any report
  function students(recs, silent, group) {
    const by = {}; for (const x of recs) if ((x.group || "") === group && (!by[x.key] || x.date > by[x.key].date)) by[x.key] = x;
    return [...Object.values(by), ...(silent || []).filter((x) => (x.group || "") === group && !by[x.key])].map((x) => ({ key: x.key, name: x.name, s: x.s || [], mw: x.mw || [] })).sort((a, b) => a.name.localeCompare(b.name, "kk", { numeric: true }));
  }
  const rowsOf = (st, ids) => { const by = new Map(st.s.map((y) => [y[0], y])); return ids.map((i) => by.get(i)).filter((y) => y && (y[2] || y[1] > 0 || y[5] > 0)); };
  const score = (rows) => (rows.length ? Math.round(rows.reduce((t, y) => t + (y[2] ? 100 : Math.min(100, y[1] || 0)), 0) / rows.length) : null);
  // pairs for one topic (ids = its skills): the upper half helps the lower half, so nobody is paired with somebody too far away. turn = 1, 2, ... other pairs
  function pairs(L, ids, turn = 0) {
    const A = L.map((x) => { const r = rowsOf(x, ids); return { key: x.key, name: x.name, v: score(r), lv: P.level(r, ids.length) }; }).sort((a, b) => (b.v ?? -1) - (a.v ?? -1)), h = Math.floor(A.length / 2);
    const top = A.slice(0, h), low = A.slice(h), odd = low.length > h ? low.pop() : null, k = low.length ? ((turn % low.length) + low.length) % low.length : 0;
    const out = top.map((a, i) => [a, low[(i + k) % low.length]]); if (odd) out.length ? out[0].push(odd) : out.push([odd]);
    const strong = (a) => a.lv === "good" || (a.v ?? 0) >= 75;
    return { pairs: out.map((l) => ({ l, help: !((l[0].v ?? 0) >= 60) })), strong: A.filter(strong).length, known: A.filter((a) => a.v != null).length };
  }
  // skills for the warm-up: where most students of the group are weak or made mistakes in the last 7 days; then skills that many have begun and not finished
  function warm(L, has, max = 5) {
    const K = {}, add = (id, f, key) => { if (has(id)) ((K[id] ||= { id, weak: new Set(), mid: new Set() })[f]).add(key); };
    for (const x of L) { for (const y of x.s) if (W.is(y)) add(y[0], "weak", x.key); else if (!y[2] && y[1] > 0) add(y[0], "mid", x.key); const c = {}; for (const [, sid, , n] of x.mw) c[sid] = (c[sid] || 0) + (+n || 0); for (const sid in c) if (sid && c[sid] >= 2) add(sid, "weak", x.key); }
    return Object.values(K).sort((a, b) => b.weak.size - a.weak.size || b.mid.size - a.mid.size || (a.id < b.id ? -1 : 1)).slice(0, max).map((k) => ({ id: k.id, n: k.weak.size, mid: k.mid.size }));
  }
  // is the group ready: topics = section ids, SK = { section: skill ids }
  function ready(L, topics, SK) {
    const T = topics.filter((t) => (SK[t] || []).length), kids = L.map((x) => ({ key: x.key, name: x.name, lv: T.map((t) => P.level(rowsOf(x, SK[t]), SK[t].length)) }));
    const rows = T.map((t, i) => { const c = { good: 0, mid: 0, weak: 0, none: 0 }; for (const k of kids) c[k.lv[i]]++; return { t, ...c, need: c.weak * 2 + c.none * 1.5 + c.mid }; }).sort((a, b) => b.need - a.need);
    const help = kids.map((k) => ({ key: k.key, name: k.name, weak: T.filter((t, i) => k.lv[i] === "weak"), none: T.filter((t, i) => k.lv[i] === "none") })).filter((k) => k.weak.length || k.none.length > T.length / 2).sort((a, b) => b.weak.length - a.weak.length || b.none.length - a.none.length);
    const todo = rows.filter((r) => r.weak + r.mid + r.none > r.good).slice(0, 4).flatMap((r) => { const n = Object.fromEntries(SK[r.t].map((i) => [i, 0])); for (const x of L) for (const y of rowsOf(x, SK[r.t])) if (W.is(y)) n[y[0]]++; return SK[r.t].slice().sort((a, b) => n[b] - n[a]).slice(0, 2); });
    return { rows, help, todo: [...new Set(todo)] };
  }
  // praise for one week. H = { key: [{ d, p }] oldest first }, N = { key: name }, back = 0 this week, 1 last week. Effort first; every student is named once, the same result = the same award (up to 3)
  function awards(H, N, today, back = 0) {
    const L = Object.keys(H).map((k) => { const w = P.weeks(H[k], today), i = w.length - 1 - back, c = w[i], b = w[i - 1]; return c && c.days ? { key: k, name: N[k], min: c.min, days: c.days, got: c.got, up: b ? c.min - b.min : 0, was: b ? b.min : 0 } : null; }).filter(Boolean);
    const used = new Set(), out = [], give = (id, f, least) => { const F = L.filter((x) => !used.has(x.key) && f(x) >= least).sort((a, b) => f(b) - f(a) || b.min - a.min || String(a.name).localeCompare(b.name, "kk")); if (!F.length) return; const l = F.filter((x) => f(x) === f(F[0])).slice(0, 3); l.forEach((x) => used.add(x.key)); out.push({ id, n: f(F[0]), l }); };
    give("min", (x) => x.min, 10); give("days", (x) => x.days, 3); give("up", (x) => (x.was > 0 ? x.up : 0), 5); give("got", (x) => x.got, 1);
    return { awards: out, active: L.length };
  }
  // exit ticket: right = how many students solved each question, n = students in the room -> per cent and what to do: "go" | "short" | "again"
  function exit(right, n) { const p = right.map((x) => Math.round((100 * Math.min(x, n)) / n)), av = Math.round(p.reduce((a, b) => a + b, 0) / p.length); return { p, av, say: av >= 80 && Math.min(...p) >= 50 ? "go" : av >= 50 ? "short" : "again" }; }
  const api = { students, pairs, warm, ready, score, awards, exit };
  if (N) module.exports = api; else window.SZTools = api;
})();
