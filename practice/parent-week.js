// The weekly message for a parent: facts about one child and a ready Kazakh text. Pure functions, tested by practice/tools/test-parent-week.js; used by parent-week.html.
// Rules: only what the reports really say (no guess when a number is not certain), effort first, no comparison with other children, one child in one message.
(() => {
  const node = typeof module !== "undefined", W = node ? require("./weak.js") : window.SZWeak, H = node ? require("./hw-status.js") : window.SZHw;
  const no = (d) => Math.floor(new Date(String(d).slice(0, 10) + "T00:00:00Z").getTime() / 864e5), dm = (n) => { const s = new Date(n * 864e5).toISOString(); return s.slice(8, 10) + "." + s.slice(5, 7); };
  const nice = (t) => String(t || "").replace(/\^\(?(\d)\)?(?!\d)/g, (m, d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]).trim();
  // hist: this child's reports (class-data.js shape), any order; hw: the group's homework [{t, d, sk, id}]; daily: a report exists for every day of practice (students with a card)
  function facts(hist, { hw = [], today, title = (id) => id, daily = true, silent = false, claimed = true }) {
    const t = no(today), L = [...hist].sort((a, b) => (a.date < b.date ? -1 : 1)), last = L[L.length - 1], out = { st: "none", days: null, mins: null, right: null, fresh: [], hard: [], hw: [], total: 0, idle: null };
    if (silent || !last) { out.st = claimed ? "never" : "nologin"; return out; }
    const inWeek = (d) => d && t - no(d) >= 0 && t - no(d) <= 6, days = new Set(L.filter((r) => t - no(r.date) <= 6).flatMap((r) => r.s.map((y) => y[3])).filter(inWeek)), all = L.flatMap((r) => r.s.map((y) => y[3])).filter(Boolean).sort();
    out.total = last.s.filter((y) => y[2]).length; out.idle = all.length ? t - no(all[all.length - 1]) : null;
    if (days.size) {
      out.st = "ok"; if (daily) out.days = days.size;
      const rep = t - no(last.date); if (rep <= 3 && last.mn > 0) out.mins = last.mn; // "minutes" are the 7 days before that report, so an older report would mix two weeks
      const base = [...L].reverse().find((r) => t - no(r.date) >= 7), okBase = base && (daily || t - no(base.date) <= 14), was = new Set(base ? base.s.filter((y) => y[2]).map((y) => y[0]) : []);
      if (okBase && last.r > base.r) out.right = last.r - base.r;
      if (okBase || (!base && daily)) out.fresh = last.s.filter((y) => y[2] && !was.has(y[0]) && inWeek(y[3])).map((y) => nice(title(y[0]))).filter(Boolean);
      out.hard = last.s.filter((y) => W.is(y) && y[3] && t - no(y[3]) <= 13).sort((a, b) => a[1] - b[1]).slice(0, 2).map((y) => nice(title(y[0]))).filter(Boolean);
    }
    out.hw = hw.filter((a) => a.sk && a.sk.length && no(a.d) >= t - 7).map((a) => { const h = (last.hw || {})[a.id] || {}, done = a.sk.filter((k) => h[k] && h[k][1]).length; return { t: a.t, d: a.d, done, n: a.sk.length, begun: done > 0 || a.sk.some((k) => h[k] && h[k][0] > 0) }; })
      .sort((a, b) => (a.done === a.n) - (b.done === b.n) || (a.d < b.d ? -1 : 1)).slice(0, 2);
    return out;
  }
  const quote = (l) => l.map((x) => `«${x}»`).join(", ");
  function text(f, name, { today, note = "", link = "" }) {
    const t = no(today), who = name || "Балаңыз", l = [`Сәлеметсіз бе! ${who}: Санжолдағы апталық қорытынды (${dm(t - 6)}–${dm(t)}).`, ""];
    if (f.st === "nologin") l.push("Санжолға әлі кірмеген. Кіру үшін мұғалім берген карточка керек. Карточка жоғалса, маған жазыңыз, жаңасын беремін.");
    else if (f.st === "never") l.push("Әзірге жаттығу туралы мәлімет түскен жоқ. Күніне 10 минуттан бастаса жеткілікті. Кіруде қиындық болса, маған жазыңыз.");
    else if (f.st === "none") l.push("⏸ Осы аптада жаттығу туралы мәлімет түскен жоқ." + (f.total ? ` Бұған дейін ${f.total} дағды игерген, сол қарқынды жалғастырсақ жақсы болар еді.` : ""));
    else {
      l.push(`✅ ${f.days ? `Осы аптада ${f.days} күн жаттықты` : "Осы аптада жаттықты"}${f.mins ? `, шамамен ${f.mins} минут` : ""}${f.right ? `. Дұрыс жауабы: ${f.right}` : ""}.`);
      if (f.fresh.length) l.push(`🏅 Жаңадан ${f.fresh.length} дағды игерді: ${quote(f.fresh.slice(0, 2))}${f.fresh.length > 2 ? " және т.б." : "."}`);
    }
    for (const h of f.hw) l.push(`📚 «${h.t}» үй тапсырмасы: ${h.done === h.n ? "орындалды 👍" : `${h.done || h.begun ? `${h.n} дағдының ${h.done} дайын` : "әлі басталмаған сияқты"}, ${H.when(h.d, today)}`}.`);
    if (f.hard.length) l.push(`🧩 Қазір қиындау тиіп жүргені: ${quote(f.hard)}.`);
    if (f.st === "ok") l.push(f.days >= 4 ? "💬 Қарқыны жақсы. Еңбегі үшін мақтап қойыңызшы!" : f.hard.length ? "💬 Еңбегін мақтап, осы тақырыпқа күніне 10 минут бөлуге көмектесіңізші." : "💬 Еңбегін мақтап қойыңызшы. Күніне 10 минуттан жиірек жаттықса, нәтиже тезірек өседі.");
    if (f.st === "none") l.push("💬 Күніне 10 минут жеткілікті. Бір қиындық болса, маған жазыңыз, бірге шешеміз.");
    if (note.trim()) l.push("", "📌 " + note.trim()); if (link) l.push("", "Толығырақ: " + link);
    return l.join("\n");
  }
  const api = { facts, text, nice, wasSent: (d, today) => !!d && no(today) - no(d) >= 0 && no(today) - no(d) < 5 };
  if (node) module.exports = api; else window.SZParentWeek = api;
})();
