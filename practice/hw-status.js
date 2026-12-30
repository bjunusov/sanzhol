// Who has finished a homework that was sent to a group (db/023_homework.sql), and ready reminder texts. Pure functions, tested by practice/tools/test-hw-status.js.
// Used by homework.html and today.html. Names come from the teacher's browser (or the names the school chose to save) and are never sent anywhere from here.
(() => {
  const W = typeof module !== "undefined" ? require("./weak.js") : window.SZWeak;
  const dayNo = (d) => Math.floor(new Date(String(d).slice(0, 10) + "T00:00:00Z").getTime() / 864e5), left = (due, today) => dayNo(due) - dayNo(today);
  const dm = (d) => String(d).slice(8, 10) + "." + String(d).slice(5, 7);
  // a: row of acct_hw_list, students: the group's students from acct_overview, reports: rows of acct_reports
  // -> [{id, num, st, done, total, seen}]; st: done | part (some skills ready or begun) | none (synced since it was sent, nothing done) | unknown (no report since then) | nologin
  function statuses(a, students, reports) {
    const last = {}; for (const r of reports) if (!last[r.id] || r.d > last[r.id].d) last[r.id] = r;
    return (students || []).map((s) => {
      const r = last[s.id], h = (r && r.p && r.p.hw && r.p.hw[a.id]) || {}, done = a.skills.filter((k) => h[k] && h[k][1]).length, begun = a.skills.some((k) => h[k] && h[k][0] > 0);
      const st = done === a.skills.length ? "done" : done || begun ? "part" : s.claimed === false ? "nologin" : r && r.d >= String(a.created).slice(0, 10) ? "none" : "unknown";
      return { id: s.id, num: s.num, name: s.name || "", st, done, total: a.skills.length, seen: r ? r.d : "" };
    });
  }
  const ORDER = { none: 0, part: 1, unknown: 2, nologin: 3, done: 4 };
  const unfinished = (list) => list.filter((x) => x.st !== "done").sort((a, b) => ORDER[a.st] - ORDER[b.st] || a.done - b.done || a.num - b.num);
  function when(due, today) { const n = left(due, today); return n < 0 ? `мерзімі өтіп кетті (${dm(due)})` : n === 0 ? "мерзімі — бүгін" : n === 1 ? `мерзімі — ертең (${dm(due)})` : `мерзімі — ${dm(due)}, ${n} күн қалды`; }
  // texts. The group text never contains names, so it can go to a class chat; the personal ones contain only that child
  const msgGroup = (a, today, url) => `Сәлем! 📚 «${a.title}» үй тапсырмасының ${when(a.due, today)}. Әлі бітірмегендер, Санжолға кіріп аяқтаңыздар: басты беттегі «Үй тапсырмасы» карточкасын ашыңыздар.\n${url}`;
  function msgStudent(a, x, name, today, url) {
    const how = x.st === "part" ? (x.done ? `Дайын дағдылар: ${x.done} / ${x.total}. Аз қалды!` : "Сен бастап қойдың, енді аяқтау ғана қалды.") : x.st === "nologin" ? "Алдымен мұғалім берген карточкамен сайтқа кір." : x.st === "unknown" ? "Аяқтап қойсаң, сайтты бір рет ашып шық: нәтижең маған жетеді." : "Сен әлі бастаған жоқсың, бүгін 10 минут бөліп көр.";
    return `Сәлем${name ? ", " + name : ""}! 📚 «${a.title}» үй тапсырмасының ${when(a.due, today)}. ${how}\n${url}`;
  }
  function msgParent(a, x, name, today) {
    const who = name || "Балаңыз", how = x.st === "part" ? `${who} тапсырманы бастады, бірақ әлі аяқтаған жоқ (дайын дағдылар: ${x.done} / ${x.total}).` : x.st === "none" ? `${who} тапсырманы әлі бастаған жоқ.` : x.st === "nologin" ? `${who} сайтқа әлі кірмеген: карточкадағы кодпен кіру керек.` : `${who} тапсырманы орындағаны туралы мәлімет әлі түскен жоқ.`;
    return `Сәлеметсіз бе! 📚 «${a.title}» үй тапсырмасының ${when(a.due, today)}. ${how} Еске салып қоюыңызды сұраймын. Рақмет!`;
  }
  // homework that needs attention today: due within a day or up to 3 days late, with unfinished students
  const urgent = (list, groups, reports, today) => (list || []).filter((a) => !a.archived && left(a.due, today) <= 1 && left(a.due, today) >= -3).map((a) => { const g = (groups || []).find((x) => x.id === a.group_id), s = statuses(a, g && g.students, reports); return { id: a.id, group: a.group, title: a.title, left: left(a.due, today), open: unfinished(s).length, n: s.length }; }).filter((x) => x.open).sort((a, b) => a.left - b.left);
  // next homework of a group from its students' latest reports -> [{id, kind, n, avg}], at most `size`
  // kind "weak": n students find it hard (weak.js); when there are too few of those, "grow": n students are on the way or have just started
  // left out: skills of the group's homework that is still running, skills nobody practised for 90 days, unknown skills; at most 3 skills of one topic (the id before the dash)
  function suggest(students, reports, running, known, today, size = 5) {
    const ids = new Set((students || []).map((s) => s.id)), last = {}; for (const r of reports) if (ids.has(r.id) && (!last[r.id] || r.d > last[r.id].d)) last[r.id] = r;
    const L = Object.values(last), busy = new Set(running.flatMap((a) => a.skills)), m = {}, need = L.length >= 4 ? 2 : 1;
    for (const r of L) for (const y of (r.p && r.p.s) || []) { const [id, sc, done, d] = y; if (done || busy.has(id) || !known(id) || (d && dayNo(today) - dayNo(d) > 90)) continue; const x = (m[id] ||= { id, w: 0, g: 0, sum: 0, c: 0 }); W.is(y) ? x.w++ : x.g++; x.sum += sc; x.c++; }
    const all = Object.values(m).map((x) => ({ ...x, avg: Math.round(x.sum / x.c) })), out = [], per = {};
    const take = (list, kind, k) => { for (const x of list) { const t = x.id.split("-")[0]; if (out.length >= size) return; if (out.some((y) => y.id === x.id) || (per[t] || 0) >= 3) continue; per[t] = (per[t] || 0) + 1; out.push({ id: x.id, kind, n: x[k], avg: x.avg }); } };
    take(all.filter((x) => x.w >= need).sort((a, b) => b.w - a.w || a.avg - b.avg || (a.id < b.id ? -1 : 1)), "weak", "w"); take(all.filter((x) => x.g + x.w >= need && x.g).sort((a, b) => b.g - a.g || a.avg - b.avg || (a.id < b.id ? -1 : 1)), "grow", "g");
    return { list: out, reported: L.length };
  }
  const api = { suggest, statuses, unfinished, when, msgGroup, msgStudent, msgParent, urgent, left };
  if (typeof module !== "undefined") module.exports = api; else window.SZHw = api;
})();
