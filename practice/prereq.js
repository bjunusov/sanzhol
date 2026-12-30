// Prerequisite helpers: pure functions, no DOM. Works in the browser (window.SZPrereq) and in node (module.exports).
// A "chapter list" is what app.js pathData() returns: [{grade, chap:{id,title}, secs:[{skills:[{id,difficulty}]}], skills:[...]}]
(function (root) {
  // all chapters that must come before cid, nearest first (breadth-first), cycle-safe
  function before(links, cid, depth) {
    const seen = new Set([cid]), out = []; let level = [cid];
    for (let d = 0; d < (depth || 2); d++) { const next = [];
      for (const c of level) for (const p of (links[c] || [])) if (!seen.has(p)) { seen.add(p); out.push(p); next.push(p); }
      level = next; }
    return out;
  }
  // title similarity: words are cut to their first 5 letters so Kazakh endings do not matter; 0 (nothing shared) .. 1 (same words)
  const STOP = new Set(["табу", "есеп", "амалд", "қолда", "көмег", "анықт", "арқыл", "бойын", "негіз", "санын", "санды", "сандар", "санға", "өрнек"]);
  function stems(t) { const s = new Set(); for (const w of String(t || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").split(" ")) if (w.length >= 4) { const k = w.slice(0, 5); if (!STOP.has(k)) s.add(k); } return s; }
  // weights: a stem found in many titles (e.g. "санын", "өрнек") says little, a rare one ("бином", "логар") says a lot: weight = ln(1 + N / titles containing it)
  const WCACHE = new WeakMap();
  function weights(P) { let w = WCACHE.get(P); if (w) return w; const df = {}; let N = 0;
    for (const c of P) for (const k of c.skills) { N++; for (const s of stems(k.title)) df[s] = (df[s] || 0) + 1; }
    w = { N, df }; WCACHE.set(P, w); return w; }
  // 0 (nothing shared) .. 1 (same words). W is optional: weights(P); without it every word counts the same
  function similar(a, b, W) { const A = stems(a), B = stems(b); if (!A.size || !B.size) return 0;
    const wt = (s) => (W ? Math.log(1 + W.N / (W.df[s] || 1)) : 1); let n = 0, sa = 0, sb = 0;
    for (const x of A) { sa += wt(x); if (B.has(x)) n += wt(x); } for (const x of B) sb += wt(x);
    return sa > 0 && sb > 0 ? n / Math.sqrt(sa * sb) : 0; }
  // skills to step back to for skill `id`. isDone(id) -> mastered. skip: optional Set of "from>to" pairs the teacher marked as wrong. Returns [{id, difficulty, why}] (max n)
  //  1) easier skills of the same section (hardest of the easier ones first)
  //  2) RELATED skills (similar title) that are easier: other sections of the same chapter and the prerequisite chapters (graph.html), best match and nearest first
  //  3) basic skills (difficulty <= 2) of the prerequisite chapters, nearest chapter first, easiest first
  function stepBack(P, links, id, isDone, n, skip) {
    n = n || 2; let me = null, home = null;
    for (const c of P) for (const x of c.secs) { const k = x.skills.find((s) => s.id === id); if (k && !me) { me = k; home = { c, x }; } } // first place wins: revision chapters list the same skills again later
    if (!me) return [];
    const out = [], have = new Set([id]), ok = (k) => !isDone(k.id) && !have.has(k.id) && !(skip && skip.has(id + ">" + k.id));
    for (const k of home.x.skills.filter((s) => (s.difficulty || 3) < (me.difficulty || 3) && ok(s)).sort((a, b) => (b.difficulty || 0) - (a.difficulty || 0))) { if (out.length >= n) break; out.push({ id: k.id, difficulty: k.difficulty, why: "section" }); have.add(k.id); }
    if (out.length >= n) return out;
    const byId = {}; for (const c of P) byId[c.chap.id] = c;
    const pre = before(links || {}, home.c.chap.id, 2), cand = [];
    for (const k of home.c.skills) if (!home.x.skills.includes(k) && (k.difficulty || 3) < (me.difficulty || 3)) cand.push({ k, dist: 0, cid: home.c.chap.id });
    const cap = Math.max(2, Math.min(3, me.difficulty || 3)); // an earlier-chapter skill that is harder than the one the student struggles with is no help
    pre.forEach((cid, i) => { const c = byId[cid]; if (c) for (const k of c.skills) if ((k.difficulty || 3) <= cap) cand.push({ k, dist: i + 1, cid }); });
    const W = weights(P), scored = cand.map((x) => ({ ...x, sim: similar(me.title, x.k.title, W) })).filter((x) => x.sim >= 0.4 && ok(x.k))
      .map((x) => ({ ...x, score: x.sim * 10 - x.dist * 1 - ((x.k.difficulty || 3) - 1) * 0.3 })).sort((a, b) => b.score - a.score);
    for (const x of scored) { if (out.length >= n) return out; if (have.has(x.k.id)) continue; out.push({ id: x.k.id, difficulty: x.k.difficulty, why: "related", chapter: x.cid, sim: Math.round(x.sim * 100) / 100 }); have.add(x.k.id); }
    for (const cid of pre) { const c = byId[cid]; if (!c) continue;
      for (const k of c.skills.filter((s) => (s.difficulty || 3) <= 2 && ok(s)).sort((a, b) => (a.difficulty || 0) - (b.difficulty || 0))) { if (out.length >= n) return out; out.push({ id: k.id, difficulty: k.difficulty, why: "chapter", chapter: cid }); have.add(k.id); } }
    return out;
  }
  // root-cause hints: chapters whose own average is low AND whose prerequisite chapters are also low -> "start here" is the deepest low prerequisite
  // avg: chapterId -> percent (or undefined if no data). Returns [{chapter, avg, root, rootAvg}] sorted by the lowest root average
  function rootCauses(links, avg, low) {
    low = low == null ? 50 : low; const out = [];
    for (const c in avg) { if (avg[c] >= low) continue;
      const lows = before(links, c, 3).filter((p) => avg[p] != null && avg[p] < low); if (!lows.length) continue;
      const root = lows.sort((a, b) => avg[a] - avg[b])[0]; out.push({ chapter: c, avg: avg[c], root, rootAvg: avg[root] }); }
    return out.sort((a, b) => a.rootAvg - b.rootAvg);
  }
  // would adding "p is a prerequisite of c" create a loop? (yes if c is already among p's own prerequisites, or p == c)
  function wouldCycle(links, c, p) { return p === c || before(links, p, 50).includes(c); }
  function cycles(links) { const out = []; for (const c in links) for (const p of links[c]) if (before(links, p, 50).includes(c) || p === c) out.push([c, p]); return out; }
  const api = { before, stepBack, similar, stems, rootCauses, wouldCycle, cycles };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.SZPrereq = api;
})(typeof window !== "undefined" ? window : this);
