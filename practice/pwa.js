// Санжол: register the service worker and offer "install on the phone" (once, politely).
(() => {
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) navigator.serviceWorker.register("sw.js").catch(() => {});
  const KEY = "sanzhol.pwa", get = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }, set = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} };
  const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  if (standalone) return;
  const s = get(); s.visits = (s.visits || 0) + 1; set(s);
  let ev = null; window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); ev = e; show(); });
  window.addEventListener("appinstalled", () => { const o = get(); o.done = 1; set(o); const b = document.getElementById("pwa-b"); if (b) b.remove(); });
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !/crios|fxios/i.test(navigator.userAgent); // iOS: only Safari can add to the home screen
  function show() {
    const o = get(); if (o.done || (o.hide && Date.now() < o.hide) || (o.visits || 0) < 2 || document.getElementById("pwa-b")) return;
    if (!ev && !ios) return;
    const b = document.createElement("div"); b.id = "pwa-b";
    b.style.cssText = "position:fixed;left:10px;right:10px;bottom:10px;z-index:99;background:#fff;border:2px solid #2f7de1;border-radius:14px;padding:10px 12px;box-shadow:0 6px 24px rgba(0,0,0,.18);font:inherit;font-size:14px;display:flex;gap:10px;align-items:center";
    b.innerHTML = `<img src="icons/icon-192.png" width="44" height="44" alt="" style="border-radius:10px"><div style="flex:1"><b>📲 Санжолды телефонға орнату</b><div style="color:#5b6b7c;font-size:13px">${ev ? "Басты экранда белгіше болады, толық экранда ашылады." : "Safari-де «Бөлісу» ⬆️ → «Басты экранға қосу» батырмасын басыңыз."}</div></div>${ev ? '<button id="pwa-i" style="font:inherit;font-weight:700;border:0;background:#2f7de1;color:#fff;border-radius:10px;padding:8px 12px;min-height:44px">Орнату</button>' : ""}<button id="pwa-x" aria-label="Жабу" style="font:inherit;font-size:18px;min-width:44px;min-height:44px;border:0;background:none;color:#5b6b7c">✕</button>`;
    document.body.appendChild(b);
    document.getElementById("pwa-x").onclick = () => { const o2 = get(); o2.hide = Date.now() + 14 * 864e5; set(o2); b.remove(); };
    const i = document.getElementById("pwa-i"); if (i) i.onclick = async () => { try { ev.prompt(); await ev.userChoice; } catch (e) {} ev = null; b.remove(); };
  }
  window.addEventListener("load", () => setTimeout(show, 2500));
})();
