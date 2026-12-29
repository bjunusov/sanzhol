// Shared header for all teacher pages: back to the teacher panel + the same tool links everywhere.
(() => {
  const here = location.pathname.split("/").pop() || "index.html";
  const items = [["account.html", "🔑 Кабинет"], ["homework.html", "📚 Үй тапсырмасы"], ["worksheet.html", "📝 Жұмыс парағы"], ["quiz.html", "🎯 Викторина"], ["board.html", "📽 Тақта ойыны"], ["game-hub.html", "🎮 Ойындар"], ["jeopardy.html", "🔲 Тор"], ["diag.html", "✅ Тест"], ["analytics.html", "📊 Аналитика"], ["results.html", "📈 Нәтижелер"], ["class-report.html", "🏫 Есеп"], ["scan.html", "📷 Сканер"], ["teams.html", "👥 Командалар"], ["class-goal.html", "🌡 Мақсат"], ["trophies.html", "🏆 Кубоктар"], ["class-settings.html", "🎮 Баптаулар"], ["certificate.html", "🏆 Сертификат"]];
  const css = document.createElement("style");
  css.textContent = ".tnav{position:sticky;top:0;z-index:30;background:#fff;border-bottom:1px solid #dde5ee;padding:8px 12px;display:flex;align-items:center;gap:6px;overflow-x:auto;white-space:nowrap}" +
    ".tnav a{font:inherit;font-size:14px;font-weight:700;text-decoration:none;color:#3a4a5c;padding:7px 11px;border-radius:9px;border:2px solid transparent}" +
    ".tnav a.logo{color:#2f7de1;font-size:18px;padding-left:0}.tnav a.pan{background:#eef5ff;color:#1f5fb8}.tnav a.on{background:#2f7de1;color:#fff}" +
    "@media print{.tnav{display:none!important}}";
  document.head.appendChild(css);
  const nav = document.createElement("nav");
  nav.className = "tnav";
  nav.innerHTML = '<a class="logo" href="./">Санжол</a><a class="pan" href="./#/teacher">👩‍🏫 Панель</a>' + items.map(([h, t]) => `<a href="${h}"${h === here ? ' class="on"' : ""}>${t}</a>`).join("");
  if (window.SZ && SZ.live().length > 1) { const sel = document.createElement("select"); sel.title = "Пән"; sel.style.cssText = "margin-left:auto;font:inherit;font-weight:700;padding:5px 8px;border-radius:9px;border:2px solid #dde5ee"; sel.innerHTML = SZ.live().map((s) => `<option value="${s.id}"${s.id === SZ.cur() ? " selected" : ""}>${s.icon} ${s.title}</option>`).join(""); sel.onchange = () => { SZ.set(sel.value); location.reload(); }; nav.appendChild(sel); }
  const old = document.querySelector("header.top");
  if (old) old.replaceWith(nav); else document.body.prepend(nav);
})();
