// Shared header for all teacher pages: back to the teacher panel + the same tool links everywhere.
(() => {
  const here = location.pathname.split("/").pop() || "index.html";
  const items = [["account.html", "🔑 Кабинет"], ["homework.html", "📚 Үй тапсырмасы"], ["lesson-plan.html", "🧩 Сабақ жоспары"], ["warmup.html", "☀️ Қыздыру"], ["pairs.html", "🤝 Жұптар"], ["group-ready.html", "📊 Дайындық"], ["worksheet.html", "📝 Жұмыс парағы"], ["quiz.html", "🎯 Викторина"], ["board.html", "📽 Тақта ойыны"], ["game-hub.html", "🎮 Ойындар"], ["jeopardy.html", "🔲 Тор"], ["diag.html", "✅ Тест"], ["analytics.html", "📊 Аналитика"], ["results.html", "📈 Нәтижелер"], ["class-report.html", "🏫 Есеп"], ["scan.html", "📷 Сканер"], ["teams.html", "👥 Командалар"], ["class-goal.html", "🌡 Мақсат"], ["trophies.html", "🏆 Кубоктар"], ["class-settings.html", "🎮 Баптаулар"], ["certificate.html", "🏆 Сертификат"], ["guide-teacher.html", "📄 Қысқа нұсқаулық"], ["help-teacher.html", "❓ Нұсқаулық"]];
  const css = document.createElement("style");
  css.textContent = ".tnav{position:sticky;top:0;z-index:30;background:#fff;border-bottom:1px solid #dde5ee;padding:8px 12px;display:flex;align-items:center;gap:6px;overflow-x:auto;white-space:nowrap}" +
    ".tnav a{font:inherit;font-size:14px;font-weight:700;text-decoration:none;color:#3a4a5c;padding:7px 11px;border-radius:9px;border:2px solid transparent}" +
    ".tnav a.logo{color:#2f7de1;font-size:18px;padding-left:0}.tnav a.pan{background:#eef5ff;color:#1f5fb8}.tnav a.on{background:#2f7de1;color:#fff}" +
    // phone: one row with the page you are on and a button that opens the whole menu
    ".tnav .mb{display:none}@media screen and (max-width:700px){.tnav .mb{display:block;order:1;margin-left:auto;font:inherit;font-size:15px;font-weight:700;padding:7px 12px;min-height:38px;border-radius:9px;border:2px solid #cfe0f5;background:#fff;color:#1f5fb8}" +
    ".tnav:not(.open)>*{display:none!important}.tnav:not(.open)>.logo,.tnav:not(.open)>.mb,.tnav:not(.open)>.on,.tnav:not(.open):not(:has(.on))>.pan{display:block!important}.tnav:not(.open)>.on{overflow:hidden;text-overflow:ellipsis;padding:7px 8px}.tnav:not(.open)>.logo{padding-right:2px}" +
    ".tnav.open{display:grid;grid-template-columns:1fr 1fr;max-height:100vh;overflow:auto;white-space:normal}.tnav.open>a{background:#f4f8fd;padding:11px;font-size:15px}.tnav.open>a.logo{background:none;font-size:18px}.tnav.open>.mb{order:0;grid-column:2;grid-row:1}.tnav.open>a.on{background:#2f7de1}.tnav.open>a.pan{background:#eef5ff}.tnav.open>select{margin-left:0!important;font-size:16px!important}}" +
    "@media print{.tnav{display:none!important}}";
  document.head.appendChild(css);
  const nav = document.createElement("nav");
  nav.className = "tnav";
  nav.innerHTML = '<a class="logo" href="./">Санжол</a><a class="pan" href="./#/teacher">👩‍🏫 Панель</a>' + items.map(([h, t]) => `<a href="${h}"${h === here ? ' class="on"' : ""}>${t}</a>`).join("");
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
