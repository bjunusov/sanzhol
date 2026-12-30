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
  // skills to step back to for skill `id`. isDone(id) -> mastered. Returns [{id, difficulty, why}] (max n)
  //  1) easier skills of the same section (hardest of the easier ones first), 2) basic skills (difficulty <= 2) of the prerequisite chapters, nearest chapter first, easiest first
  function stepBack(P, links, id, isDone, n) {
    n = n || 2; let me = null, home = null;
    for (const c of P) for (const x of c.secs) { const k = x.skills.find((s) => s.id === id); if (k) { me = k; home = { c, x }; } }
    if (!me) return [];
    const out = [], have = new Set([id]);
    for (const k of home.x.skills.filter((s) => (s.difficulty || 3) < (me.difficulty || 3) && !isDone(s.id)).sort((a, b) => (b.difficulty || 0) - (a.difficulty || 0))) { if (out.length >= n) break; out.push({ id: k.id, difficulty: k.difficulty, why: "section" }); have.add(k.id); }
    if (out.length >= n) return out;
    const byId = {}; for (const c of P) byId[c.chap.id] = c;
    for (const cid of before(links || {}, home.c.chap.id, 2)) { const c = byId[cid]; if (!c) continue;
      for (const k of c.skills.filter((s) => (s.difficulty || 3) <= 2 && !isDone(s.id) && !have.has(s.id)).sort((a, b) => (a.difficulty || 0) - (b.difficulty || 0))) { if (out.length >= n) return out; out.push({ id: k.id, difficulty: k.difficulty, why: "chapter", chapter: cid }); have.add(k.id); } }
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
  const api = { before, stepBack, rootCauses, wouldCycle, cycles };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.SZPrereq = api;
})(typeof window !== "undefined" ? window : this);
