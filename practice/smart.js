// "10-minute practice": chooses about 10 questions for one student from what the site already knows. Pure functions, tested by practice/tools/test-smart.js.
(() => {
  const SIZE = 10;
  // homework -> one entry per question still needed, nearest due date first, every skill once before any skill a second time (at most 2 per skill)
  // hw: [{id, d, m, n, sk, x}], count(hwId, skill) = right answers so far, done(def, skill), days(d) = days left
  function homework(hw, count, done, days) {
    const open = hw.filter((h) => h && !h.x && Array.isArray(h.sk) && days(h.d) >= -3).sort((a, b) => days(a.d) - days(b.d) || (a.id < b.id ? -1 : 1)), first = [], second = [], seen = new Set();
    for (const h of open) for (const id of h.sk) {
      if (seen.has(id) || done(h, id)) continue; seen.add(id); first.push({ id, hw: h.id, left: days(h.d) });
      if (h.m === "m" || h.n - count(h.id, id) > 1) second.push({ id, hw: h.id, left: days(h.d) });
    }
    return [...first, ...second];
  }
  // L = {hw:[{id,hw,left}], rev:[id], weak:[id], base:[id] (easier skills under a weak one), fresh:[id], cont:[id]} -> [{id, why, hw?}], a skill belongs to one kind only
  function pick(L, size = SIZE) {
    const used = new Set(), pool = {}, own = (list) => (list || []).filter((id) => !used.has(id) && used.add(id));
    pool.hw = L.hw || []; pool.hw.forEach((x) => used.add(x.id));
    pool.weak = [...own(L.base).map((id) => ({ id, why: "base" })), ...own(L.weak).map((id) => ({ id, why: "weak" }))];
    pool.rev = own(L.rev).map((id) => ({ id, why: "rev" }));
    pool.hw = pool.hw.map((x) => ({ id: x.id, why: "hw", hw: x.hw, left: x.left }));
    const nw = [...own(L.cont).slice(0, 1).map((id) => ({ id, why: "cont" })), ...own(L.fresh).slice(0, 2).map((id) => ({ id, why: "new" }))]; pool.fresh = nw.flatMap((x) => [x, { ...x }]); // two questions on it
    const soon = pool.hw.some((x) => x.left <= 1), want = { hw: soon ? 5 : 3, rev: 3, weak: 2, fresh: 2 }, take = {};
    let n = 0; for (const k in want) { take[k] = Math.min(want[k], pool[k].length, size - n); n += take[k]; }
    for (const k of ["rev", "weak", "hw", "fresh"]) { const more = Math.min(size - n, pool[k].length - take[k]); take[k] += more; n += more; }
    // mix the kinds: start with something known, then alternate; never the same skill twice in a row when it can be avoided
    const q = {}; for (const k in take) q[k] = pool[k].slice(0, take[k]);
    const out = [], order = ["rev", "hw", "weak", "fresh"]; let i = 0;
    while (out.length < n) {
      const last = out.length ? out[out.length - 1].id : null, ks = order.map((_, j) => order[(i + j) % 4]).filter((k) => q[k].length), k = ks.find((x) => q[x][0].id !== last) || ks[0];
      const at = Math.max(0, q[k].findIndex((x) => x.id !== last)); out.push(q[k].splice(at, 1)[0]); i = order.indexOf(k) + 1;
    }
    return out;
  }
  const api = { SIZE, homework, pick };
  if (typeof module !== "undefined") module.exports = api; else window.SZSmart = api;
})();
