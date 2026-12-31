// Санжол: one student on several devices, several students on one device. Pure helpers plus the browser part (used by app.js, login.html, settings.html).
//  * switchTo(username): another student signs in on a shared computer -> the previous student's work is put aside under "sanzhol.box.<login>", the new one gets their own (or an empty) start.
//  * merge(L, rep): the newest cloud report of the SAME student is added to what this device knows; nothing is ever lowered or removed except a skill level that is older than the cloud's.
const SZSync = (() => {
  // everything on this device that belongs to one student (not to the device, not to a teacher)
  const KEYS = "badges bosses cardseen challenges cloud.last cloud.sig daily days diagplan drill exam.cur exam.grades exams gamemedals goal goalsnap hw hwdefs mini mistakes mk mkd myteam name placement profile progress quests reviewDays rewards seasonlast seasons secs shelf smart stats stepback stickers wgoal".split(" ").map((k) => "sanzhol." + k);
  const mine = (k) => KEYS.includes(k) || k.startsWith("sanzhol.online.") || k.startsWith("sanzhol.cloudtest.");
  const day = (ts) => new Date(ts).toISOString().slice(0, 10);
  // L = { progress, stats, days, secs, hw, mk, mkd, placement, rewards, badges }, changed in place. Returns true when something was added.
  function merge(L, rep, today = day(Date.now())) {
    const before = JSON.stringify(L), P = L.progress;
    for (const [id, sc, m, last, box] of rep.s || []) {
      const l = P[id], ld = l && l.last ? day(l.last) : "", ts = last ? Date.parse(last + "T12:00:00Z") : 0, b = box === undefined || box === null ? {} : { box };
      if (!l || (last || "") > ld) P[id] = { score: sc || 0, mastered: !!m || !!(l && l.mastered), ...(ts ? { last: ts } : {}), ...b };
      else if (last === ld) { l.score = Math.max(l.score || 0, sc || 0); l.mastered = !!(l.mastered || m); if (box != null && l.box !== undefined) l.box = Math.max(l.box, box); }
      else if (m) l.mastered = true;
    }
    const S = L.stats, up = (k, v) => { if ((v || 0) > (S[k] || 0)) S[k] = v; }; up("right", rep.r); up("asked", rep.q); up("reviews", rep.rv); up("xp", rep.xp);
    L.days = [...new Set([...L.days, ...(rep.dy || [])])].sort().slice(-400);
    for (const d in rep.sc || {}) L.secs[d] = Math.max(L.secs[d] || 0, rep.sc[d]);
    for (const h in rep.hw || {}) for (const k in rep.hw[h]) { const c = Array.isArray(rep.hw[h][k]) ? rep.hw[h][k][0] : 0; (L.hw[h] ||= {})[k] = Math.max(L.hw[h][k] || 0, c || 0); }
    for (const y of rep.s || []) if (y[5] > ((L.mk[y[0]] || {}).a || 0)) L.mk[y[0]] = { a: y[5], w: y[6] || 0, t: (L.mk[y[0]] || {}).t || {} };
    for (const [id, a, w, tags] of rep.mk || []) if (!L.mk[id] || L.mk[id].a < a || (L.mk[id].a === a && !Object.keys(L.mk[id].t).length && (tags || []).length)) L.mk[id] = { a, w, t: { ...((L.mk[id] || {}).t || {}), ...Object.fromEntries(tags || []) } };
    if (L.mkd) for (const [d, sid, key, c] of rep.mw || []) { const e = (L.mkd[d] ||= {}), k = (key === "?" ? "" : sid) + "|" + key; e[k] = Math.max(e[k] || 0, c || 0); } // mistakes by day (mistake-kinds.js)
    for (const c in rep.pl || {}) if (!L.placement[c]) L.placement[c] = { level: rep.pl[c] };
    for (const r of rep.rw || []) L.rewards[r] ||= today;
    for (const r of rep.bd || []) L.badges[r] ||= today;
    return JSON.stringify(L) !== before;
  }
  // storage part: ls = localStorage (or a stand-in with the same functions in the tests)
  function switchTo(user, ls = localStorage) {
    let was = null; try { was = ((JSON.parse(ls.getItem("sanzhol.profile")) || {}).cloud || {}).u || null; } catch (e) {}
    if (!was || was === user) return false; // first sign-in on this device keeps what was practised as a guest
    const keys = []; for (let i = 0; i < ls.length; i++) if (mine(ls.key(i))) keys.push(ls.key(i));
    const box = {}; for (const k of keys) box[k] = ls.getItem(k);
    ls.setItem("sanzhol.box." + was, JSON.stringify(box)); // throws when the storage is full: then nothing has been taken away yet
    for (const k of keys) ls.removeItem(k);
    let b = null; try { b = JSON.parse(ls.getItem("sanzhol.box." + user)); } catch (e) {}
    for (const k in b || {}) if (mine(k)) ls.setItem(k, b[k]);
    ls.removeItem("sanzhol.box." + user); try { sessionStorage.clear(); } catch (e) {}
    return true;
  }
  const forget = (ls = localStorage) => { const keys = []; for (let i = 0; i < ls.length; i++) if (mine(ls.key(i))) keys.push(ls.key(i)); for (const k of keys) ls.removeItem(k); try { sessionStorage.clear(); } catch (e) {} };
  const device = () => { let d = localStorage.getItem("sanzhol.device"); if (!d) { d = Math.random().toString(36).slice(2, 10); localStorage.setItem("sanzhol.device", d); } return d; };
  // the student's own newest report. 025 SQL gives just that; before it is installed the whole own history is read, but only when this device is still empty
  async function newest(A, empty) {
    try { return await A.rpc("stu_report_last"); }
    catch (e) { if (!/function/i.test(e.message)) throw e; if (!empty) return null; const r = ((await A.rpc("acct_my_data")) || {}).reports || []; return r.length ? r[r.length - 1].report : null; }
  }
  return { merge, switchTo, forget, device, newest };
})();
if (typeof module !== "undefined") module.exports = SZSync;
