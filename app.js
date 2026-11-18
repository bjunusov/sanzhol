// Санжол — exercise engine (lesson screen, hearts, XP, mascot).
// Everything a student sees is in Kazakh. Progress is saved only in this browser (no accounts, no database).
// The grade / topic / skill path lives in js/path.js; which exercises belong to which skill
// lives in data/exercise-registry.json (see docs/ARCHITECTURE.md).

// ---------- Demo lesson content ----------
// Registered in data/exercise-registry.json as set DEMO-ADDITION-01 (format "builtin").
// It is not linked to any Atomic Skill. New exercises go into exercise files, not here.
// Each question has a type that controls how it is shown.
const QUESTIONS = [
  { type: "choice", prompt: "Жауапты таңда", a: 2, b: 3, options: [4, 5, 6, 3], answer: 5 },
  { type: "visual", prompt: "Барлығы неше алма?", a: 3, b: 4, item: "🍎", options: [6, 7, 8, 5], answer: 7 },
  { type: "input", prompt: "Жауапты жаз", a: 7, b: 5, answer: 12 },
  { type: "missing", prompt: "Бос орынды толтыр", a: 4, total: 9, options: [3, 4, 5, 6], answer: 5 },
  {
    type: "story",
    prompt: "Есепті шығар",
    text: "Айгүлде 6 бауырсақ бар. Әжесі тағы 3 бауырсақ берді. Айгүлде барлығы неше бауырсақ болды?",
    options: [8, 9, 10, 7],
    answer: 9,
  },
];

const MAX_HEARTS = 5;
const XP_PER_ANSWER = 10;
const PERFECT_BONUS = 10;

// ---------- Saving progress in the browser ----------
const store = {
  get(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v === null ? fallback : JSON.parse(v);
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* storage blocked: the app still works, it just won't remember */
    }
  },
};

const profile = {
  xp: store.get("sanzhol.xp", 0),
  lessonsDone: store.get("sanzhol.lessonsDone", 0),
};

// ---------- Small pictures (SVG) ----------
const ICON = {
  heart: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 21s-7.5-4.6-9.6-9.2C.9 8.5 2.8 4.5 6.6 4.5c2.2 0 3.6 1.3 5.4 3.2 1.8-1.9 3.2-3.2 5.4-3.2 3.8 0 5.7 4 4.2 7.3C19.5 16.4 12 21 12 21z"/></svg>`,
  xp: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="var(--sun)" d="M12 2l2.9 6.2 6.8.8-5 4.7 1.3 6.7L12 17.1 6 20.4l1.3-6.7-5-4.7 6.8-.8z"/></svg>`,
  close: `<svg viewBox="0 0 24 24" aria-hidden="true"><path stroke="currentColor" stroke-width="3" stroke-linecap="round" d="M6 6l12 12M18 6L6 18"/></svg>`,
  check: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" d="M5 12.5l4.5 4.5L19 7.5"/></svg>`,
  cross: `<svg viewBox="0 0 24 24" aria-hidden="true"><path stroke="currentColor" stroke-width="3.5" stroke-linecap="round" d="M7 7l10 10M17 7L7 17"/></svg>`,
  star: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.5l2.8 6 6.6.7-4.9 4.5 1.4 6.5L12 17l-5.9 3.2 1.4-6.5L2.6 9.2l6.6-.7z"/></svg>`,
  lock: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 10V8a5 5 0 0110 0v2h1a1 1 0 011 1v9a1 1 0 01-1 1H6a1 1 0 01-1-1v-9a1 1 0 011-1zm2 0h6V8a3 3 0 00-6 0z"/></svg>`,
  chest: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4 9a5 5 0 015-5h6a5 5 0 015 5v1H4zm0 3h16v7a1 1 0 01-1 1H5a1 1 0 01-1-1zm6 1v3h4v-3z"/></svg>`,
  back: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M14 5l-7 7 7 7M8 12h12"/></svg>`,
};

// Барыс — our snow leopard mascot (the snow leopard is a symbol of Kazakhstan).
function mascot(mood = "happy") {
  const mouth =
    mood === "sad"
      ? `<path d="M52 88q8-6 16 0" stroke="#3a3f46" stroke-width="3" fill="none" stroke-linecap="round"/>`
      : `<path d="M50 84q5 6 10 0q5 6 10 0" stroke="#3a3f46" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  return `<svg class="mascot" viewBox="0 0 120 120" role="img" aria-label="Барыс">
    <circle cx="28" cy="30" r="15" fill="var(--fur)" stroke="var(--spot)" stroke-width="2"/>
    <circle cx="92" cy="30" r="15" fill="var(--fur)" stroke="var(--spot)" stroke-width="2"/>
    <circle cx="28" cy="31" r="7" fill="#f4b7c0"/><circle cx="92" cy="31" r="7" fill="#f4b7c0"/>
    <ellipse cx="60" cy="66" rx="46" ry="42" fill="var(--fur)" stroke="var(--spot)" stroke-width="2"/>
    <g fill="var(--spot)">
      <circle cx="40" cy="38" r="4"/><circle cx="52" cy="31" r="3.4"/><circle cx="68" cy="31" r="3.4"/><circle cx="80" cy="38" r="4"/>
      <circle cx="22" cy="62" r="3.6"/><circle cx="98" cy="62" r="3.6"/><circle cx="26" cy="78" r="3"/><circle cx="94" cy="78" r="3"/>
      <circle cx="60" cy="40" r="3"/>
    </g>
    <ellipse cx="60" cy="82" rx="22" ry="15" fill="#ffffff"/>
    <circle cx="43" cy="60" r="8" fill="#2c3138"/><circle cx="77" cy="60" r="8" fill="#2c3138"/>
    <circle cx="46" cy="57" r="2.8" fill="#fff"/><circle cx="80" cy="57" r="2.8" fill="#fff"/>
    <ellipse cx="32" cy="76" rx="6" ry="4" fill="#f4b7c0" opacity="0.7"/><ellipse cx="88" cy="76" rx="6" ry="4" fill="#f4b7c0" opacity="0.7"/>
    <path d="M54 73h12l-6 6z" fill="#e88a9a"/>
    ${mouth}
  </svg>`;
}

// ---------- Helpers ----------
const app = document.getElementById("app");
const toastEl = document.getElementById("toast");
let toastTimer;

function toast(text) {
  toastEl.textContent = text;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (toastEl.hidden = true), 2200);
}

function topbar() {
  return `<header class="topbar">
    <div class="brand">${ICON.star}Санжол</div>
    <div class="stats">
      <span class="stat hearts" title="Жүрек">${ICON.heart}${MAX_HEARTS}</span>
      <span class="stat xp" title="XP ұпай">${ICON.xp}${profile.xp} XP</span>
    </div>
  </header>`;
}

// ---------- Home screen ----------
// The home screen is the grade / topic / skill path (js/path.js).
function showHome() {
  lesson = null;
  window.SanzholPath.showHome();
}

// ---------- Lesson ----------
let lesson = null;

// Question types answered by filling several blanks in order: the exercise fields they check.
const MULTI_BLANKS = {
  make_ten_steps: ["complement", "rest", "answer"],
  ten_frame: ["fill", "left"],
};

// questions: an array of question objects (the shapes renderQuestion knows).
// meta: { setId, skillIds, recovery } - who these questions belong to (for progress tracking)
//       and, optionally, how to help after a wrong answer (see js/methods.js).
function startLesson(questions = QUESTIONS, meta = { setId: "DEMO-ADDITION-01", skillIds: [] }) {
  lesson = {
    questions: questions.slice(), // grows when a fresh question is added after a mistake
    original: questions,
    total: questions.length,
    meta,
    usedPairs: new Set(questions.filter((q) => q.b !== undefined).map((q) => `${q.a}+${q.b}`)),
    queue: questions.map((_, i) => i), // questions still to solve; a wrong one goes back to the end
    solved: 0,
    hearts: MAX_HEARTS,
    mistakes: 0,
    xp: 0,
    seen: new Set(),
    current: null,
    choice: null, // the answer the student picked or typed (an array for MULTI_BLANKS types)
    active: 0, // which blank the keypad types into, for MULTI_BLANKS types
    freshComing: false,
    checked: false,
  };
  nextQuestion();
}

function nextQuestion() {
  if (lesson.hearts <= 0) return showOutOfHearts();
  if (lesson.queue.length === 0) return showResult();
  lesson.current = lesson.queue.shift();
  const blanks = MULTI_BLANKS[lesson.questions[lesson.current].type];
  lesson.choice = blanks ? blanks.map(() => null) : null;
  lesson.active = 0;
  lesson.freshComing = false;
  lesson.checked = false;
  renderQuestion();
}

function equationHTML(q) {
  const blank = (val) => `<span class="blank ${val !== null ? "filled" : ""}" id="blank">${val ?? "?"}</span>`;
  if (q.type === "missing") {
    return `<div class="equation">${q.a}<span class="op">+</span>${blank(lesson.choice)}<span class="op">=</span>${q.total}</div>`;
  }
  return `<div class="equation">${q.a}<span class="op">+</span>${q.b}<span class="op">=</span>${blank(lesson.choice)}</div>`;
}

function blankButton(i) {
  const v = lesson.choice[i];
  return `<button class="blank ${v !== null ? "filled" : ""} ${i === lesson.active ? "active" : ""}" data-blank="${i}"
    aria-label="Бос орын ${i + 1}">${v ?? "?"}</button>`;
}

function tenFrameHTML(q) {
  const cells = Array.from({ length: 10 }, (_, i) =>
    `<span class="cell ${i < q.a ? "full" : ""}">${i < q.a ? q.item : ""}</span>`).join("");
  return `<div class="tenframe-wrap" aria-label="Он ұяшықта ${q.a}, бөлек ${q.b}">
    <div class="tenframe">${cells}</div><span class="group-plus">+</span><div class="group">${q.item.repeat(q.b)}</div>
  </div>`;
}

function renderQuestion() {
  const q = lesson.questions[lesson.current];
  const isReview = lesson.seen.has(lesson.current);
  const isFresh = Boolean(q.variantOf);
  lesson.seen.add(lesson.current);
  const pct = Math.round((lesson.solved / lesson.total) * 100);

  let body = "";
  if (q.type === "visual") {
    body = `<div class="groups" aria-label="${q.a} алма және ${q.b} алма">
      <div class="group">${q.item.repeat(q.a)}</div><span class="group-plus">+</span><div class="group">${q.item.repeat(q.b)}</div>
    </div>`;
  } else if (q.type === "story") {
    body = `<div class="story">${mascot()}<div class="bubble">${q.text}</div></div>`;
  } else if (q.type === "make_ten_steps") {
    body = `<div class="equation compact">${q.a}<span class="op">+</span>${q.b}<span class="op">=</span><span class="op">?</span></div>
      <div class="steps">
        <div class="step-row"><span class="step-n">1</span>${q.a}<span class="op">+</span>${blankButton(0)}<span class="op">=</span>10</div>
        <div class="step-row"><span class="step-n">2</span>10<span class="op">+</span>${blankButton(1)}<span class="op">=</span>${blankButton(2)}</div>
      </div>`;
  } else if (q.type === "ten_frame") {
    body = `${tenFrameHTML(q)}
      <div class="equation compact">${q.a}<span class="op">+</span>${q.b}<span class="op">=</span><span class="op">?</span></div>
      <div class="frame-questions">
        <div class="frame-q"><span>${q.fill_prompt}</span>${blankButton(0)}</div>
        <div class="frame-q"><span>${q.left_prompt}</span>${blankButton(1)}</div>
      </div>`;
  } else {
    body = equationHTML(q);
  }

  let answers = "";
  if (q.type === "input" || MULTI_BLANKS[q.type]) {
    const keys = [1, 2, 3, 4, 5, 6, 7, 8, 9, "", 0, "del"];
    answers = `<div class="keypad">${keys
      .map((k) =>
        k === ""
          ? `<span></span>`
          : k === "del"
          ? `<button data-key="del" aria-label="Өшіру">${ICON.back}</button>`
          : `<button data-key="${k}">${k}</button>`
      )
      .join("")}</div>`;
  } else {
    answers = `<div class="options">${q.options
      .map((o, i) => `<button class="option" data-value="${o}"><span class="key">${i + 1}</span>${o}</button>`)
      .join("")}</div>`;
  }

  app.innerHTML = `<div class="lesson">
    <div class="lesson-top">
      <button class="icon-btn" id="quit" aria-label="Сабақтан шығу">${ICON.close}</button>
      <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="Сабақ барысы">
        <div class="progress-fill" id="progress" style="width:${pct}%"></div>
      </div>
      <span class="stat hearts" id="hearts">${ICON.heart}${lesson.hearts}</span>
    </div>
    <main class="question">
      <p class="q-kind ${isReview || isFresh ? "review" : ""}">${isFresh ? "Жаңа мысал" : isReview ? "Қайталау" : "Жаңа сұрақ"}</p>
      <h2 class="q-prompt">${q.prompt}</h2>
      ${body}
      ${q.type === "visual" ? `<div class="equation" style="font-size:2.2rem">${q.a}<span class="op">+</span>${q.b}<span class="op">=</span><span class="blank" id="blank">?</span></div>` : ""}
      ${answers}
    </main>
    <footer class="action-bar" id="bar"><div class="action-inner" id="bar-inner"></div></footer>
  </div>`;

  document.getElementById("quit").addEventListener("click", showHome);
  app.querySelectorAll(".option").forEach((btn) => btn.addEventListener("click", () => pick(Number(btn.dataset.value))));
  app.querySelectorAll(".keypad button").forEach((btn) => btn.addEventListener("click", () => typeKey(btn.dataset.key)));
  app.querySelectorAll("[data-blank]").forEach((btn) =>
    btn.addEventListener("click", () => {
      if (lesson.checked) return;
      lesson.active = Number(btn.dataset.blank);
      updateBlank();
    })
  );
  renderBar();
  window.scrollTo(0, 0);
}

function pick(value) {
  if (lesson.checked) return;
  lesson.choice = value;
  app.querySelectorAll(".option").forEach((b) => b.classList.toggle("selected", Number(b.dataset.value) === value));
  updateBlank();
  renderBar();
}

function typeKey(key) {
  if (lesson.checked) return;
  const q = lesson.questions[lesson.current];
  const blanks = MULTI_BLANKS[q.type];
  if (blanks) {
    let i = lesson.active;
    if (key === "del" && lesson.choice[i] === null && i > 0) i = lesson.active = i - 1;
    let text = lesson.choice[i] === null ? "" : String(lesson.choice[i]);
    if (key === "del") text = text.slice(0, -1);
    else if (text.length < 2) text += key;
    lesson.choice[i] = text === "" ? null : Number(text);
    // move on once the blank has as many digits as its answer
    if (key !== "del" && text.length >= String(q[blanks[i]]).length && i < blanks.length - 1) lesson.active = i + 1;
    updateBlank();
    renderBar();
    return;
  }
  let text = lesson.choice === null ? "" : String(lesson.choice);
  if (key === "del") text = text.slice(0, -1);
  else if (text.length < 3) text += key;
  lesson.choice = text === "" ? null : Number(text);
  updateBlank();
  renderBar();
}

function updateBlank() {
  if (Array.isArray(lesson.choice)) {
    app.querySelectorAll("[data-blank]").forEach((btn) => {
      const i = Number(btn.dataset.blank);
      btn.textContent = lesson.choice[i] ?? "?";
      btn.classList.toggle("filled", lesson.choice[i] !== null);
      btn.classList.toggle("active", i === lesson.active && !lesson.checked);
    });
    return;
  }
  const blank = document.getElementById("blank");
  if (!blank) return;
  blank.textContent = lesson.choice ?? "?";
  blank.classList.toggle("filled", lesson.choice !== null);
}

function answered() {
  return Array.isArray(lesson.choice) ? lesson.choice.every((v) => v !== null) : lesson.choice !== null;
}

function isRight(q) {
  const blanks = MULTI_BLANKS[q.type];
  return blanks ? blanks.every((k, i) => lesson.choice[i] === q[k]) : lesson.choice === q.answer;
}

function renderBar() {
  const bar = document.getElementById("bar");
  const inner = document.getElementById("bar-inner");
  const q = lesson.questions[lesson.current];
  const method = window.SanzholMethods?.get(lesson.meta.recovery?.worked_steps);
  bar.className = "action-bar";

  if (!lesson.checked) {
    inner.innerHTML = `<button class="btn good" id="check" ${answered() ? "" : "disabled"}>Тексеру</button>`;
    document.getElementById("check").addEventListener("click", check);
    return;
  }

  const right = isRight(q);
  bar.classList.add(right ? "good" : "bad");
  const praise = ["Дұрыс! Жарайсың!", "Керемет!", "Тамаша!", "Өте жақсы!"];
  inner.innerHTML = `
    <div class="feedback">
      <span class="badge">${right ? ICON.check : ICON.cross}</span>
      <div>
        <strong>${right ? praise[lesson.solved % praise.length] : "Қате"}</strong>
        ${feedbackText(q, right, method)}
      </div>
      ${right ? `<span class="xp-pop">+${XP_PER_ANSWER} XP</span>` : ""}
    </div>
    <button class="btn ${right ? "good" : "bad"}" id="next">Жалғастыру</button>`;
  document.getElementById("next").addEventListener("click", nextQuestion);
  document.getElementById("next").focus();
}

function feedbackText(q, right, method) {
  if (right) {
    if (method) return `<span>${method.summary(q)}</span>`;
    if (q.type === "missing") return `<span>${q.a} + ${q.answer} = ${q.total}</span>`;
    return `<span>${q.a !== undefined ? `${q.a} + ${q.b} = ` : "Жауабы: "}${q.answer}</span>`;
  }
  if (!method) return `<span>Дұрыс жауап: ${q.answer}</span>`;
  return `<span>Былай шығарамыз:</span>
    <ol class="worked">${method.steps(q).map((s) => `<li>${s}</li>`).join("")}</ol>
    ${lesson.freshComing ? `<em class="fresh-note">Енді осы әдіспен жаңа мысалды шеш.</em>` : ""}`;
}

// After a mistake: a fresh question with new numbers (if the set has a method for it),
// otherwise the same question again at the end of the lesson.
function queueRecovery(q) {
  const method = window.SanzholMethods?.get(lesson.meta.recovery?.fresh_variant);
  const fresh = method && method.variant(q, lesson.usedPairs);
  if (!fresh) {
    lesson.queue.push(lesson.current);
    return;
  }
  lesson.usedPairs.add(`${fresh.a}+${fresh.b}`);
  lesson.questions.push(fresh);
  lesson.queue.unshift(lesson.questions.length - 1);
  lesson.freshComing = true;
}

function check() {
  if (!answered() || lesson.checked) return;
  const q = lesson.questions[lesson.current];
  const right = isRight(q);
  lesson.checked = true;
  const blanks = MULTI_BLANKS[q.type];
  if (blanks) {
    app.querySelectorAll("[data-blank]").forEach((btn) => {
      const i = Number(btn.dataset.blank);
      btn.disabled = true;
      btn.classList.remove("active");
      btn.classList.add(lesson.choice[i] === q[blanks[i]] ? "right" : "wrong");
    });
  }

  app.querySelectorAll(".option").forEach((b) => {
    const v = Number(b.dataset.value);
    b.disabled = true;
    b.classList.remove("selected");
    if (v === q.answer) b.classList.add("right");
    else if (v === lesson.choice) b.classList.add("wrong");
  });
  app.querySelectorAll(".keypad button").forEach((b) => (b.disabled = true));

  if (right) {
    lesson.solved += 1;
    lesson.xp += XP_PER_ANSWER;
    const pct = Math.round((lesson.solved / lesson.total) * 100);
    document.getElementById("progress").style.width = pct + "%";
  } else {
    lesson.hearts -= 1;
    lesson.mistakes += 1;
    queueRecovery(q);
    const hearts = document.getElementById("hearts");
    hearts.innerHTML = `${ICON.heart}${lesson.hearts}`;
    hearts.classList.add("hit");
  }
  renderBar();
}

// ---------- End screens ----------
function confetti() {
  const colors = ["var(--sky)", "var(--sun)", "var(--good)", "var(--heart)"];
  let html = "";
  for (let i = 0; i < 36; i++) {
    html += `<i style="left:${Math.random() * 100}%;background:${colors[i % 4]};animation-delay:${Math.random() * 0.6}s;animation-duration:${1.8 + Math.random() * 1.4}s"></i>`;
  }
  return `<div class="confetti" aria-hidden="true">${html}</div>`;
}

function showResult() {
  const perfect = lesson.mistakes === 0;
  const earned = lesson.xp + (perfect ? PERFECT_BONUS : 0);
  const accuracy = Math.round((lesson.total / (lesson.total + lesson.mistakes)) * 100);
  profile.xp += earned;
  profile.lessonsDone += 1;
  store.set("sanzhol.xp", profile.xp);
  store.set("sanzhol.lessonsDone", profile.lessonsDone);
  window.SanzholProgress?.recordSet(lesson.meta, { accuracy, mistakes: lesson.mistakes, xp: earned });

  app.innerHTML = `<main class="finish">
    ${confetti()}
    ${mascot()}
    <h1>Сабақ аяқталды!</h1>
    <p>${perfect ? `Бірде-бір қате жоқ! Сыйлық: +${PERFECT_BONUS} XP.` : "Жарайсың! Қателерден үйрену — ең жақсы жол."}</p>
    <div class="tiles">
      <div class="tile xp"><b>XP</b><span>+${earned}</span></div>
      <div class="tile acc"><b>Дәлдік</b><span>${accuracy}%</span></div>
      <div class="tile hp"><b>Жүрек</b><span>${lesson.hearts}/${MAX_HEARTS}</span></div>
    </div>
    <div class="finish-actions">
      <button class="btn" id="home">Жалғастыру</button>
    </div>
  </main>`;
  document.getElementById("home").addEventListener("click", showHome);
  document.getElementById("home").focus();
}

function showOutOfHearts() {
  app.innerHTML = `<main class="finish sad">
    ${mascot("sad")}
    <h1>Жүрегің таусылды</h1>
    <p>Уайымдама! Әр қате — жаңа сабақ. Қайтадан байқап көр.</p>
    <div class="finish-actions">
      <button class="btn" id="retry">Қайта бастау</button>
      <button class="btn ghost" id="home">Басты бетке оралу</button>
    </div>
  </main>`;
  document.getElementById("retry").addEventListener("click", () => startLesson(lesson.original, lesson.meta));
  document.getElementById("home").addEventListener("click", showHome);
}

// ---------- Keyboard shortcuts (for computers) ----------
document.addEventListener("keydown", (e) => {
  if (!lesson || lesson.current === null || !document.getElementById("bar")) return;
  const q = lesson.questions[lesson.current];
  if (e.key === "Enter") {
    if (e.target.closest("button")) return; // the focused button handles Enter itself
    e.preventDefault();
    if (lesson.checked) nextQuestion();
    else check();
  } else if (q.type === "input" || MULTI_BLANKS[q.type]) {
    if (/^[0-9]$/.test(e.key)) typeKey(e.key);
    else if (e.key === "Backspace") typeKey("del");
  } else if (/^[1-4]$/.test(e.key)) {
    pick(q.options[Number(e.key) - 1]);
  }
});

// Other modules start lessons through this, never by touching the variables above.
window.SanzholEngine = {
  startLesson,
  builtinSets: { QUESTIONS },
  questionTypes: ["choice", "visual", "input", "missing", "story", ...Object.keys(MULTI_BLANKS)],
};

showHome();
