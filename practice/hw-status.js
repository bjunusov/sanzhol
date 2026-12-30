// Who has finished a homework that was sent to a group (db/023_homework.sql), and ready reminder texts. Pure functions, tested by practice/tools/test-hw-status.js.
// Used by homework.html and today.html. Names come from the teacher's browser (or the names the school chose to save) and are never sent anywhere from here.
(() => {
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
  const api = { statuses, unfinished, when, msgGroup, msgStudent, msgParent, urgent, left };
  if (typeof module !== "undefined") module.exports = api; else window.SZHw = api;
})();
