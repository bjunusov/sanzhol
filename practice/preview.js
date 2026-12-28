// Hover preview: pointing at a skill shows one sample question, without opening the skill.
// Works on the practice pages (links to #/skill/<id>) and in the test generator (rows with data-sid).
(function () {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const frac = (n, d) => `<span class="fr"><span>${n}</span><span>${d}</span></span>`;
  const rich = (t) => esc(t)
    .replace(/(\d+) ?\((\d+)\/(\d+)\)/g, (m, w, n, d) => `<span style="white-space:nowrap"><span class="mx">${w}</span>${frac(n, d)}</span>`)
    .replace(/\((\d+)\/(\d+)\)/g, (m, n, d) => frac(n, d))
    .replace(/(?<![\d\/])(\d+) (\d+)\/(\d+)(?![\d\/])/g, (m, w, n, d) => `<span style="white-space:nowrap"><span class="mx">${w}</span>${frac(n, d)}</span>`)
    .replace(/(?<![\d\/])(\d+)\/(\d+)(?![\d\/])/g, (m, n, d) => frac(n, d));
  const E = window.SanzholEngine;
  const tip = document.createElement("div");
  tip.className = "qprev"; tip.hidden = true; document.body.appendChild(tip);
  const cache = {}; let timer = null, cur = null;

  async function html(id) {
    if (cache[id]) return cache[id];
    const r = await fetch("content/skills/" + id + ".json?v=" + (window.SANZHOL_V || ""));
    if (!r.ok) throw new Error(id);
    const q = E.makeQuestion(await r.json());
    let h = `<div class="qp-q">${rich(q.text)}</div>${window.SanzholFigure.svg(q.figure)}`;
    if (q.type === "choice") h += `<div class="qp-o">${q.options.map((o) => `<span>${esc(String(E.fmt(o)))}${q.unit ? " " + esc(q.unit) : ""}</span>`).join("")}</div>`;
    else if (q.type === "text") h += `<div class="qp-o">${q.options.map((o) => `<span>${rich(o)}</span>`).join("")}</div>`;
    else if (q.type === "number") h += `<div class="qp-n">${q.fields.map((f) => `${f.label ? rich(f.label) + " " : ""}<i>____</i> ${esc(f.unit || "")}`).join("<br>")}</div>`;
    else if (q.type === "order") h += `<div class="qp-o">${q.steps.length ? "Қадамдарды ретімен қою" : ""}</div>`;
    return (cache[id] = h);
  }
  function idOf(el) {
    const a = el.closest('a[href^="#/skill/"]');
    if (a) return { id: a.getAttribute("href").slice(8), el: a };
    const l = el.closest("label.sk");
    if (l) { const i = l.querySelector("[data-sid]"); if (i) return { id: i.dataset.sid, el: l }; }
    return null;
  }
  function place(el) {
    const r = el.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    let x = Math.min(Math.max(8, r.left + 16), innerWidth - w - 8);
    let y = r.bottom + 6; if (y + h > innerHeight - 8) y = Math.max(8, r.top - h - 6);
    tip.style.left = x + "px"; tip.style.top = y + "px";
  }
  function hide() { clearTimeout(timer); timer = null; cur = null; tip.hidden = true; }
  document.addEventListener("mouseover", (e) => {
    if (!window.matchMedia("(hover:hover)").matches) return;
    const t = idOf(e.target); if (!t) return;
    if (cur === t.el) return;
    hide(); cur = t.el;
    timer = setTimeout(async () => {
      try { const h = await html(t.id); if (cur !== t.el) return; tip.innerHTML = h; tip.hidden = false; place(t.el); } catch { /* no preview */ }
    }, 250);
  });
  document.addEventListener("mouseout", (e) => { const t = idOf(e.target); if (t && !(e.relatedTarget && t.el.contains(e.relatedTarget))) hide(); });
  document.addEventListener("click", hide); window.addEventListener("scroll", hide, true); window.addEventListener("hashchange", hide);
})();
