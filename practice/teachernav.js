// Shared header for all teacher pages: back to the teacher panel + the same tool links everywhere.
(() => {
  const here = location.pathname.split("/").pop() || "index.html";
  // six groups; every page of the teacher is in one of them. [title, [[page, name], ...]]
  const groups = [
    ["Бүгін", [["today.html", "Бүгін не істеу керек"], ["early-warning.html", "Назар аудару"], ["analytics.html", "Аналитика: барлық есеп"], ["class-report.html", "Сынып есебі"], ["calendar.html", "Күнтізбе"], ["announce.html", "Хабарландыру"]]],
    ["Тапсырма", [["homework.html", "Үй тапсырмасы"], ["worksheet.html", "Жұмыс парағы"], ["workbook.html", "Жеке жұмыс дәптері"], ["intervention.html", "Араласу жоспары"]]],
    ["Тест", [["diag.html", "Тест жасау"], ["cloud-tests.html", "Бұлт тесттері"], ["scan.html", "Жауап парағын сканерлеу"], ["results.html", "Нәтижелер"], ["group-ready.html", "Топ тестке дайын ба?"], ["levels.html", "Деңгейлер"], ["growth.html", "Өсу: екі тест"]]],
    ["Сабақ", [["lesson-plan.html", "Сабақ жоспары"], ["warmup.html", "5 минуттық қыздыру"], ["pairs.html", "Жұптар"], ["exit.html", "Шығу билеті"], ["live-host.html", "Тікелей сабақ"], ["quiz.html", "Викторина"], ["game-hub.html", "Ойындар"], ["board.html", "Тақта ойыны"], ["jeopardy.html", "Тақырыптар торы"], ["teams.html", "Командалар"]]],
    ["Ата-ана", [["parent-week.html", "Апталық хабарлама"], ["parent-links.html", "Ата-ана сілтемелері"], ["meeting-sheet.html", "Жиналысқа парақ"], ["consent.html", "Ата-ана келісімі"]]],
    ["Тағы", [["first-week.html", "Алғашқы апта жоспары"], ["account.html", "Кабинет: топтар, карточкалар"], ["class-settings.html", "Сынып баптаулары"], ["class-goal.html", "Ортақ мақсат"], ["trophies.html", "Кубоктар"], ["awards.html", "Апта марапаттары"], ["certificate.html", "Сертификат"], ["kudos.html", "Мақтау"], ["guide-teacher.html", "Қысқа нұсқаулық"], ["help-teacher.html", "Толық нұсқаулық"]]],
  ];
  const cur = groups.flatMap((g) => g[1]).find((x) => x[0] === here);
  const css = document.createElement("style");
  css.textContent = `.tnav{position:sticky;top:0;z-index:30;background:#fff;border-bottom:1px solid #dfe6ee;padding:7px 14px;display:flex;align-items:center;gap:2px}
    .tnav a,.tnav .gb{font:inherit;font-size:15px;font-weight:700;text-decoration:none;color:#3a4a5c;padding:9px 12px;border-radius:10px;border:0;background:none;cursor:pointer;white-space:nowrap;box-shadow:none}
    .tnav a.logo{color:#2f7de1;font-size:18px;padding-left:0}.tnav .gb::after{content:"";display:inline-block;width:6px;height:6px;border:solid #9aa7b5;border-width:0 2px 2px 0;transform:rotate(45deg);margin:0 0 3px 7px}
    .tnav a:hover,.tnav .gb:hover,.tnav .gb[aria-expanded=true]{background:#f0f5fb}.tnav .on{color:#1f5fb8;background:#eaf2fd}
    .tnav .gr{position:relative}.tnav .gl{display:none;position:absolute;left:0;top:calc(100% + 6px);min-width:240px;background:#fff;border:1px solid #dfe6ee;border-radius:14px;box-shadow:0 10px 30px rgba(20,40,80,.16);padding:6px}.tnav .gr.op .gl{display:block}.tnav .gl a{display:block;font-weight:600;padding:10px 12px}
    .tnav .gr:nth-of-type(n+5) .gl{left:auto;right:0}.tnav .mb,.tnav .now{display:none}
    @media screen and (max-width:960px){.tnav .mb{display:block;order:1;margin-left:auto;font:inherit;font-size:15px;font-weight:700;padding:7px 12px;min-height:40px;border-radius:10px;border:1.5px solid #cfe0f5;background:#fff;color:#1f5fb8;white-space:nowrap}
    .tnav:not(.open)>*{display:none!important}.tnav:not(.open)>.logo,.tnav:not(.open)>.mb,.tnav:not(.open)>.now{display:block!important}.tnav>.now{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:14px;font-weight:700;color:#5b6b7c;min-width:0}
    .tnav.open{display:block;max-height:100vh;overflow:auto;padding-bottom:20px}.tnav.open>.mb{position:absolute;right:14px;top:8px}.tnav.open>.logo{display:inline-block}.tnav.open>.pan{display:block}
    .tnav.open .gb{display:block;width:100%;text-align:left;color:#5b6b7c;font-size:14px;padding:14px 12px 4px;background:none!important;cursor:default}.tnav.open .gb::after{display:none}
    .tnav.open .gl{display:grid!important;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:6px;position:static;border:0;box-shadow:none;padding:0;min-width:0}.tnav.open .gl a{background:#f4f8fd;white-space:normal;min-height:44px;display:flex;align-items:center;line-height:1.25;overflow-wrap:anywhere}.tnav.open .gl a.on{background:#2f7de1;color:#fff}
    .tnav.open>select{margin:14px 0 0!important;font-size:16px!important}}
    @media print{.tnav{display:none!important}}`;
  document.head.appendChild(css);
  const nav = document.createElement("nav");
  nav.className = "tnav";
  nav.innerHTML = '<a class="logo" href="./">Санжол</a><a class="pan" href="./#/teacher">Панель</a>' + groups.map(([g, l]) => `<div class="gr"><button type="button" class="gb${l.some((x) => x[0] === here) ? " on" : ""}" aria-expanded="false">${g}</button><div class="gl">${l.map(([h, n]) => `<a href="${h}"${h === here ? ' class="on" aria-current="page"' : ""}>${n}</a>`).join("")}</div></div>`).join("") + `<span class="now">${cur ? cur[1].split(":")[0] : ""}</span>`;
  const shut = (but) => nav.querySelectorAll(".gr").forEach((g) => { if (g !== but) { g.classList.remove("op"); g.firstChild.setAttribute("aria-expanded", "false"); } });
  nav.querySelectorAll(".gb").forEach((b) => (b.onclick = () => { const g = b.parentElement, on = !g.classList.contains("op"); shut(g); g.classList.toggle("op", on); b.setAttribute("aria-expanded", on); }));
  document.addEventListener("click", (e) => { if (!e.target.closest(".gr")) shut(); }); document.addEventListener("keydown", (e) => { if (e.key === "Escape") shut(); });
  if (window.SZ && SZ.live().length > 1) { const sel = document.createElement("select"); sel.title = "Пән"; sel.style.cssText = "margin-left:auto;font:inherit;font-weight:700;padding:5px 8px;border-radius:9px;border:2px solid #dde5ee"; sel.innerHTML = SZ.live().map((s) => `<option value="${s.id}"${s.id === SZ.cur() ? " selected" : ""}>${s.icon} ${s.title}</option>`).join(""); sel.onchange = () => { SZ.set(sel.value); location.reload(); }; nav.appendChild(sel); }
  // "⬇ Excel": every table on the page goes into one real .xlsx (one sheet per table, colours kept)
  const xb = document.createElement("a"); xb.href = "#"; xb.textContent = "⬇ Excel"; xb.style.cssText = "display:none;margin-left:6px;background:#e6f5ec;color:#1d6b3a;cursor:pointer"; nav.appendChild(xb);
  const tabs = () => [...document.querySelectorAll("table")].filter((t) => !t.closest(".tnav") && t.rows.length);
  const sync = () => { xb.style.display = tabs().length ? "" : "none"; };
  new MutationObserver(sync).observe(document.body, { childList: true, subtree: true }); sync();
  xb.onclick = (e) => { e.preventDefault(); const go = () => { const sheets = SZX.fromTables(document.body); if (sheets.length) SZX.download("sanzhol-" + here.replace(".html", "") + "-" + new Date().toISOString().slice(0, 10), sheets); };
    if (window.SZX) return go(); const s = document.createElement("script"); s.src = "xlsx.js"; s.onload = go; document.head.appendChild(s); };
  const mb = document.createElement("button"); mb.type = "button"; mb.className = "mb"; mb.setAttribute("aria-expanded", "false"); mb.textContent = "☰ Мәзір"; nav.appendChild(mb);
  const menu = (on) => { nav.classList.toggle("open", on); mb.textContent = on ? "✕ Жабу" : "☰ Мәзір"; mb.setAttribute("aria-expanded", on); if (!on) nav.scrollTop = 0; };
  mb.onclick = () => menu(!nav.classList.contains("open"));
  document.addEventListener("click", (e) => { if (nav.classList.contains("open") && !nav.contains(e.target)) menu(false); });
  addEventListener("pageshow", () => menu(false));
  const ph = document.createElement("script"); ph.src = "phone.js"; document.head.appendChild(ph);
  const old = document.querySelector("header.top");
  if (old) old.replaceWith(nav); else document.body.prepend(nav);
})();
