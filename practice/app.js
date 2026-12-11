// Санжол platform. Content lives in content/*.json — no code changes needed to add topics.
const app = document.getElementById("app");
const store = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
const best = store.get("sanzhol.best", {});
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const cache = {};
async function load(path) {
  if (!cache[path]) {
    const r = await fetch(path);
    if (!r.ok) throw new Error(path + " (" + r.status + ")");
    cache[path] = await r.json();
  }
  return cache[path];
}

async function route() {
  const [, page, a] = location.hash.split("/");
  try {
    const index = await load("content/index.json");
    if (page === "grade") return gradePage(index, a);
    if (page === "topic") return topicPage(index, a);
    return homePage(index);
  } catch (e) {
    app.innerHTML = `<p class="sub">Қате: контент жүктелмеді.<br><small>${esc(e.message)}</small></p><a class="back" href="#/">← Басты бет</a>`;
  }
}

function homePage(index) {
  app.innerHTML = `<h1>Математика</h1><p class="sub">Сыныбыңды таңда</p>` +
    index.grades.map((g) => `<a class="card" href="#/grade/${g.grade}"><b>${g.grade}-сынып</b><span>${g.topics.length} тақырып</span></a>`).join("");
}

function gradePage(index, grade) {
  const g = index.grades.find((x) => String(x.grade) === grade);
  if (!g) return homePage(index);
  app.innerHTML = `<a class="back" href="#/">← Сыныптар</a><h1>${g.grade}-сынып</h1><p class="sub">Тақырыпты таңда</p>` +
    g.topics.map((t) => `<a class="card" href="#/topic/${t.id}">
      ${best[t.id] ? `<em>★ ${best[t.id]}</em>` : ""}<b>${esc(t.title)}${t.sample ? `<span class="tag">үлгі</span>` : ""}</b>
      ${t.about ? `<span>${esc(t.about)}</span>` : ""}</a>`).join("");
}

async function topicPage(index, id) {
  let meta;
  for (const g of index.grades) { const t = g.topics.find((x) => x.id === id); if (t) meta = { ...t, grade: g.grade }; }
  if (!meta) return homePage(index);
  const data = await load("content/" + meta.file);
  const qs = [...data.questions].sort(() => Math.random() - 0.5).slice(0, data.perRound || 10);
  run({ meta, qs, i: 0, score: 0, wrong: [] });
}

const norm = (s) => String(s).trim().toLowerCase().replace(",", ".").replace(/\s+/g, "");

function run(r) {
  if (r.i >= r.qs.length) return finish(r);
  const q = r.qs[r.i];
  const opts = q.options ? [...q.options].sort(() => Math.random() - 0.5) : null;
  app.innerHTML = `<a class="back" href="#/grade/${r.meta.grade}">← ${esc(r.meta.title)}</a>
    <div class="bar"><i style="width:${(r.i / r.qs.length) * 100}%"></i></div>
    <p class="q">${esc(q.text)}</p>
    ${opts ? `<div class="opts">${opts.map((o) => `<button class="opt" data-v="${esc(o)}">${esc(o)}</button>`).join("")}</div>`
           : `<input id="ans" type="text" inputmode="decimal" autocomplete="off"><button class="btn" id="go">Жауап беру</button>`}
    <div class="msg" id="msg"></div>`;
  const check = (v, el) => {
    const accepted = [].concat(q.answer).map(norm);
    const right = accepted.includes(norm(v));
    app.querySelectorAll(".opt,#go,#ans").forEach((x) => (x.disabled = true));
    el.classList.add(right ? "ok" : "bad");
    const shown = [].concat(q.answer)[0];
    if (right) r.score++; else {
      r.wrong.push(`${q.text} → дұрыс жауап: ${shown}`);
      app.querySelectorAll(".opt").forEach((b) => accepted.includes(norm(b.dataset.v)) && b.classList.add("ok"));
    }
    document.getElementById("msg").innerHTML = (right ? "✅ Дұрыс!" : `❌ Дұрыс жауап: ${esc(shown)}`) +
      (q.explanation ? `<div class="note">${esc(q.explanation)}</div>` : "");
    app.insertAdjacentHTML("beforeend", `<button class="btn" id="next">Әрі қарай</button>`);
    const n = document.getElementById("next");
    n.onclick = () => { r.i++; run(r); };
    n.focus();
  };
  if (opts) app.querySelectorAll(".opt").forEach((b) => (b.onclick = () => check(b.dataset.v, b)));
  else {
    const inp = document.getElementById("ans");
    const go = () => inp.value.trim() && check(inp.value, inp);
    document.getElementById("go").onclick = go;
    inp.onkeydown = (e) => e.key === "Enter" && go();
    inp.focus();
  }
}

function finish(r) {
  const total = r.qs.length;
  if ((best[r.meta.id] ? parseInt(best[r.meta.id]) : -1) < r.score) {
    best[r.meta.id] = `${r.score}/${total}`; store.set("sanzhol.best", best);
  }
  const report = `Санжол | ${r.meta.grade}-сынып | ${r.meta.title} | ${r.score}/${total}\nҚателер:\n${r.wrong.join("\n") || "жоқ"}`;
  app.innerHTML = `<div class="big">${r.score >= total * 0.8 ? "🏆" : r.score >= total * 0.5 ? "👍" : "💪"}</div>
    <div class="score">${r.score} / ${total}</div><p class="sub" style="text-align:center">${esc(r.meta.title)}</p>
    ${r.wrong.length ? `<p><b>Қайталау керек:</b></p>${r.wrong.map((w) => `<div class="wrong">${esc(w)}</div>`).join("")}` : `<p style="text-align:center">Қате жоқ!</p>`}
    <button class="btn" id="again">Қайта ойнау</button>
    <a class="btn alt" style="display:block;text-align:center;text-decoration:none" href="#/grade/${r.meta.grade}">Тақырыптар</a>
    <p class="sub" style="margin-top:22px">Нәтижені мұғалімге жіберу үшін көшіріп ал:</p>
    <textarea readonly>${esc(report)}</textarea>`;
  document.getElementById("again").onclick = () => route();
}

window.addEventListener("hashchange", route);
route();
