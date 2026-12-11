const app = document.getElementById("app");
const best = JSON.parse(localStorage.getItem("sanzhol.best") || "{}");
let round = null;

function home() {
  app.innerHTML = `<h1>Санжол</h1><p class="sub">Тақырыпты таңда да, 10 сұраққа жауап бер.</p>` +
    TOPICS.map((t, i) => `<button class="card" data-i="${i}">
      ${best[t.id] != null ? `<em>★ ${best[t.id]}/${QUESTIONS_PER_ROUND}</em>` : ""}
      <b>${t.title}</b><span>${t.about}</span></button>`).join("");
  app.querySelectorAll(".card").forEach((b) => (b.onclick = () => start(TOPICS[b.dataset.i])));
}

function start(topic) {
  const qs = [], seen = new Set();
  let guard = 0;
  while (qs.length < QUESTIONS_PER_ROUND && guard++ < 200) {
    const q = topic.make();
    if (!seen.has(q.text)) { seen.add(q.text); qs.push(q); }
  }
  round = { topic, qs, i: 0, score: 0, wrong: [] };
  show();
}

function show() {
  const { topic, qs, i } = round;
  if (i >= qs.length) return finish();
  const q = qs[i];
  app.innerHTML = `<a class="back" id="back">← Артқа</a>
    <div class="bar"><i style="width:${(i / qs.length) * 100}%"></i></div>
    <p class="q">${q.text}</p>
    ${q.options
      ? `<div class="opts">${q.options.map((o) => `<button class="opt" data-v="${o}">${o}</button>`).join("")}</div>`
      : `<input id="ans" type="number" inputmode="numeric" autofocus><button class="btn" id="go">Жауап беру</button>`}
    <div class="msg" id="msg"></div>`;
  document.getElementById("back").onclick = home;
  if (q.options) app.querySelectorAll(".opt").forEach((b) => (b.onclick = () => answer(Number(b.dataset.v), b)));
  else {
    const inp = document.getElementById("ans");
    const go = () => inp.value !== "" && answer(Number(inp.value), inp);
    document.getElementById("go").onclick = go;
    inp.onkeydown = (e) => e.key === "Enter" && go();
    inp.focus();
  }
}

function answer(v, el) {
  const q = round.qs[round.i];
  const right = v === q.answer;
  app.querySelectorAll(".opt,#go,#ans").forEach((x) => (x.disabled = true));
  el.classList.add(right ? "ok" : "bad");
  if (right) round.score++;
  else {
    round.wrong.push(`${q.text} → дұрыс жауап: ${q.answer}`);
    app.querySelectorAll(".opt").forEach((b) => Number(b.dataset.v) === q.answer && b.classList.add("ok"));
  }
  document.getElementById("msg").textContent = right ? "✅ Дұрыс! Жарайсың!" : `❌ Дұрыс жауап: ${q.answer}`;
  app.insertAdjacentHTML("beforeend", `<button class="btn" id="next">Әрі қарай</button>`);
  const next = document.getElementById("next");
  next.onclick = () => { round.i++; show(); };
  next.focus();
}

function finish() {
  const { topic, score, qs, wrong } = round;
  const total = qs.length;
  if ((best[topic.id] ?? -1) < score) { best[topic.id] = score; localStorage.setItem("sanzhol.best", JSON.stringify(best)); }
  const report = `Санжол | ${topic.title} | ${score}/${total}\nҚателер:\n${wrong.join("\n") || "жоқ"}`;
  app.innerHTML = `<div class="big">${score >= total * 0.8 ? "🏆" : score >= total * 0.5 ? "👍" : "💪"}</div>
    <div class="score">${score} / ${total}</div>
    <p class="sub" style="text-align:center">${topic.title}</p>
    ${wrong.length ? `<p><b>Қайталау керек:</b></p>${wrong.map((w) => `<div class="wrong">${w}</div>`).join("")}` : `<p style="text-align:center">Қате жоқ!</p>`}
    <button class="btn" id="again">Қайта ойнау</button>
    <button class="btn alt" id="menu">Тақырыптар</button>
    <p class="sub" style="margin-top:22px">Нәтижені мұғалімге жіберу үшін көшіріп ал:</p>
    <textarea readonly>${report}</textarea>`;
  document.getElementById("again").onclick = () => start(topic);
  document.getElementById("menu").onclick = home;
}

home();
