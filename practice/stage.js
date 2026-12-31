// Санжол: questions on the projector, one at a time (used by warmup.html and exit.html): timer, answer, explanation, sounds, a presenter remote.
// Needs mathtext.js, figure.js and sound.js before it; engine.js is loaded here when it is needed.
//   SZStage.engine()                     loads the engine beforehand, so that the first click is quick
//   SZStage.run({ ids, n, file, sec, icon, extra, onEnd })
//     ids = skill ids, n = how many questions, file(id) = its path, sec = seconds for one question (0 = no timer)
//     extra(i, box, q) draws something under the answer; onEnd(questions, finished) is called when the screen is closed
//     throws "net" when a file did not load and "none" when the skills give no question for a screen
window.SZStage = (() => {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const V = window.SANZHOL_V || "", rich = window.SZMath.rich, LET = "ABCDEFGH", SK = {}, css = document.createElement("style"), S = document.createElement("div"), at$ = (q) => S.querySelector(q);
  css.textContent = `#stage{position:fixed;inset:0;background:#fff;z-index:60;display:flex;flex-direction:column;padding:2.2vh 3vw;box-sizing:border-box;color:#14202c}#stage[hidden]{display:none}
  #stage .hd{display:flex;align-items:center;gap:12px;font-weight:700;font-size:clamp(15px,2vw,24px)}#stage .tm{margin-left:auto;font-size:clamp(24px,4vw,54px);font-variant-numeric:tabular-nums}#stage .tm.end{color:#b3261e}
  #stage .qq{flex:1;overflow:auto;display:flex;flex-direction:column;justify-content:safe center;gap:2.2vh;font-size:clamp(20px,3.3vw,46px);line-height:1.4;overflow-wrap:anywhere}#stage .qq svg{max-height:38vh;max-width:90vw}#stage .o{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,22vw),1fr));gap:1.4vh 2vw}#stage .o span{border:3px solid #cfe0f5;border-radius:16px;padding:.35em .7em}#stage .o span.ok{background:#dff5e5;border-color:#2a8a4c}
  #stage .an{background:#dff5e5;border-radius:16px;padding:.4em .8em}#stage .an small{display:block;font-size:.62em;margin-top:.2em}#stage .bt{display:flex;gap:10px;flex-wrap:wrap;padding-top:10px}
  #stage .bt button{font:inherit;font-size:15px;font-weight:700;min-height:44px;padding:8px 16px;border:1.5px solid #2f7de1;border-radius:12px;background:#fff;color:#1f5fb8;cursor:pointer}#stage .bt .solid{background:#2f7de1;color:#fff}#stage .bt button:disabled{opacity:.5}`;
  document.head.appendChild(css); S.id = "stage"; S.hidden = true; document.body.appendChild(S);
  let E, O, Q = [], at = 0, shown = false, tick = 0, left = 0, wait = null;
  const engine = () => (wait ||= new Promise((ok, no) => { const s = document.createElement("script"); s.src = "engine.js?v=" + V; s.onload = ok; s.onerror = no; document.body.appendChild(s); }).then(() => { E = window.SanzholEngine; }).catch((e) => { wait = null; throw e; }));
  async function run(o) {
    try { await engine(); await Promise.all(o.ids.filter((i) => !SK[i]).map(async (i) => { const r = await fetch("content/" + o.file(i) + "?v=" + V); if (!r.ok) throw 0; SK[i] = await r.json(); })); } catch (e) { throw new Error("net"); }
    const L = [], seen = new Set(); // with fewer skills than questions some skills give two different ones
    for (let i = 0; i < o.n; i++) { const id = o.ids[i % o.ids.length]; let q; for (let k = 0; k < 25; k++) { q = E.makeQuestion(SK[id]); if (q.type !== "order" && !seen.has(q.text)) break; } if (q.type === "order") continue; seen.add(q.text); L.push(Object.assign(q, { sid: id })); }
    if (!L.length) throw new Error("none");
    O = o; Q = L; at = 0; S.hidden = false; document.documentElement.style.overflow = "hidden"; try { document.documentElement.requestFullscreen && (await document.documentElement.requestFullscreen()); } catch (e) {} show();
  }
  const time = () => { const t = at$(".tm"); if (t) { t.textContent = left > 0 ? Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0") : "⏰"; t.classList.toggle("end", left <= 5); } };
  function show() {
    clearInterval(tick); shown = false; const q = Q[at], opt = q.type === "choice" ? q.options.map((o) => esc(E.fmt(o)) + (q.unit ? " " + esc(q.unit) : "")) : q.type === "text" ? q.options.map(rich) : null;
    S.innerHTML = `<div class="hd"><span>${O.icon} ${at + 1} / ${Q.length}</span><span class="tm" role="timer"></span></div><div class="qq"><div>${rich(q.text)}</div>${window.SanzholFigure.svg(q.figure) || ""}${opt ? `<div class="o">${opt.map((o, i) => `<span data-o="${i}"><b>${LET[i]})</b> ${o}</span>`).join("")}</div>` : ""}<div id="an"></div></div>
      <div class="bt"><button id="pv"${at ? "" : " disabled"}>←</button><button class="solid" id="sh">✔ Жауабын көрсету</button><button class="solid" id="nx">${at < Q.length - 1 ? "Келесі →" : "Аяқтау"}</button><button id="snd" style="margin-left:auto"></button><button id="cl">✕ Жабу</button></div>`;
    if (O.sec) { left = O.sec; time(); tick = setInterval(() => { left--; time(); if (left > 0) { if (left <= 5) SZSound.hall("tick"); } else { clearInterval(tick); SZSound.hall("bell"); } }, 1000); }
    at$("#pv").onclick = prev; at$("#sh").onclick = answer; at$("#nx").onclick = next; at$("#cl").onclick = () => close(false); SZSound.bind(at$("#snd"), true);
  }
  function answer() {
    if (shown) return; shown = true; clearInterval(tick); const q = Q[at], i = q.type === "choice" ? q.options.findIndex((x) => Math.abs(x - q.answer) < 1e-9) : q.type === "text" ? q.options.indexOf(q.answer) : -1, o = at$(`[data-o="${i}"]`);
    if (o) o.classList.add("ok"); at$("#an").innerHTML = `<div class="an">✔ <b>${rich(q.type === "text" ? q.answer : E.correctText(q))}</b>${q.explain ? `<small>💡 ${rich(q.explain)}</small>` : ""}</div>${O.extra ? '<div id="ex"></div>' : ""}`; at$("#sh").disabled = true;
    if (O.extra) O.extra(at, at$("#ex"), q); at$("#an").scrollIntoView({ block: "end" });
  }
  const prev = () => { if (at) { at--; show(); } };
  const next = () => { if (O.extra && !shown) return answer(); if (at < Q.length - 1) { at++; show(); } else close(true); }; // where answers are counted, no question is passed over by accident
  function close(done) { clearInterval(tick); S.hidden = true; S.innerHTML = ""; document.documentElement.style.overflow = ""; if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); if (O.onEnd) O.onEnd(Q, done); }
  addEventListener("keydown", (e) => { // a presenter remote: first the answer, then the next question
    if (S.hidden || /INPUT/.test(e.target.tagName)) return;
    if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); shown ? next() : answer(); } else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); prev(); } else if (e.key === "Escape") close(false);
  });
  return { run, engine };
})();
