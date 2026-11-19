// Question gallery (review preview only): every registered exercise set, every question drawn
// exactly as a student sees it (through js/question-view.js), with the correct answer, the
// worked explanation and, for sets with recovery, the full list of numbers a fresh question
// can use. It lists whatever the registry lists, so new sets appear with no code change.
// Read-only: nothing here changes a review status. Approvals are made in chat.
window.SanzholGallery = (() => {
  const config = window.SANZHOL_CONFIG;
  const DEV = config.mode === "review" || config.mode === "development";
  const view = window.SanzholQuestionView;
  const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

  const SET_STATUS = {
    approved: { text: "Жаттығулар бекітілді", cls: "approved" },
    pending_review: { text: "Жаттығулар тексерілуде", cls: "draft" },
    demo: { text: "Демо сабақ", cls: "" },
  };

  const available = () => DEV;

  function setBack() {
    try { history.replaceState(null, "", "#questions"); } catch { location.hash = "questions"; }
  }
  function clearHash() {
    try { history.replaceState(null, "", location.pathname + location.search); } catch { location.hash = ""; }
  }

  // Reads the content layers only (never fetches or saves anything itself).
  async function collect() {
    const path = await window.SanzholContent.load(config);
    const skills = {};
    for (const g of path.grades) for (const t of g.topics) for (const s of t.sections) for (const k of s.skills) skills[k.skill_id] = k;
    const groups = new Map(); // skill_id (or "") -> { skill, sets: [{ set, questions | error }] }
    for (const set of window.SanzholRegistry.allSets()) {
      const key = set.skill_ids[0] || "";
      if (!groups.has(key)) groups.set(key, { skill: skills[key] || null, sets: [] });
      try {
        groups.get(key).sets.push({ set, questions: await window.SanzholRegistry.loadQuestions(set) });
      } catch (err) {
        console.error(err);
        groups.get(key).sets.push({ set, error: err.message });
      }
    }
    // linked skills first (in the order the registry lists them), unlinked sets last
    return [...groups.entries()].sort(([a], [b]) => (a === "") - (b === "")).map(([, g]) => g);
  }

  function explanationHTML(q, set) {
    const method = window.SanzholMethods.get(set.recovery && set.recovery.worked_steps);
    const answer = view.correctChoice(q);
    const given = Array.isArray(answer) ? answer.join(", ") : answer;
    if (!method || q.a === undefined) return `<p><b>Дұрыс жауап:</b> ${esc(given)}</p>`;
    return `<p><b>Дұрыс жауап:</b> ${esc(given)}</p>
      <p><b>Былай шығарамыз:</b></p>
      <ol class="worked">${method.steps(q).map((s) => `<li>${esc(s)}</li>`).join("")}</ol>
      <p class="summary-line">${esc(method.summary(q))}</p>`;
  }

  function cardHTML(q, i, set, key) {
    const st = { choice: view.MULTI_BLANKS[q.type] ? view.MULTI_BLANKS[q.type].map(() => null) : null, active: -1 };
    return `<article class="qcard" data-key="${esc(key)}">
      <header class="qcard-head">
        <span class="qcard-n">${i + 1}</span>
        <span class="qcard-type">${esc(view.TYPE_NAMES[q.type] || q.type)}</span>
        <code class="qcard-id" title="Жаттығу ID">${esc(q.id || "ID жоқ (кірістірілген)")}</code>
      </header>
      <div class="question qcard-body">
        <h3 class="q-prompt">${q.prompt}</h3>
        <div class="qcard-view">${view.bodyHTML(q, st)}${view.answersHTML(q, st, false)}</div>
      </div>
      <div class="qcard-explain" hidden>${explanationHTML(q, set)}</div>
      <div class="qcard-actions">
        <button class="btn small ghost-outline" data-reveal>Жауабын көрсету</button>
        <button class="btn small" data-try>Ойнап көру</button>
      </div>
    </article>`;
  }

  function poolHTML(set) {
    const method = window.SanzholMethods.get(set.recovery && set.recovery.fresh_variant);
    if (!method || !method.pool) return "";
    const pool = method.pool();
    const as = pool.map(([a]) => a), sums = pool.map(([a, b]) => a + b);
    return `<details class="pool">
      <summary>Қате жауаптан кейінгі жаңа мысалдар: ${pool.length} сан жұбы</summary>
      <p>Бірінші қосылғыш ${Math.min(...as)}–${Math.max(...as)}, қосынды ${Math.min(...sums)}–${Math.max(...sums)}.
      Қате жіберген оқушыға осы жұптардың бірі кездейсоқ беріледі. Сөздері бекітілген жаттығудан өзгермейді,
      ал сандар жұбы бөлек тексерілмейді.</p>
      <p class="chips">${pool.map(([a, b]) => `<span class="chip">${a} + ${b}</span>`).join("")}</p>
    </details>`;
  }

  function setHTML(entry, gi, si) {
    const { set } = entry;
    const status = SET_STATUS[set.status] || { text: set.status, cls: "draft" };
    const head = `<div class="set-head">
      <h3>${esc(set.title)}</h3>
      <div class="set-meta">
        <span class="badge ${status.cls}">${esc(status.text)}</span>
        <span>${set.question_count} сұрақ</span>
        <code>${esc(set.set_id)}</code>
      </div>
    </div>`;
    if (entry.error) return `<section class="gset">${head}<div class="notice error">Сұрақтар жүктелмеді: ${esc(entry.error)}</div></section>`;
    return `<section class="gset">${head}
      ${entry.questions.map((q, i) => cardHTML(q, i, set, `${gi}.${si}.${i}`)).join("")}
      ${poolHTML(set)}
    </section>`;
  }

  async function show(opts = {}) {
    if (!DEV) return window.SanzholPath.showHome();
    setBack();
    app.innerHTML = `${topbar()}<main class="home"><p class="loading">Жүктелуде…</p></main>`;
    let groups;
    try {
      groups = await collect();
    } catch (err) {
      console.error(err);
      app.innerHTML = `${topbar()}<main class="home"><div class="notice error">Сұрақтар жүктелмеді. Бетті қайта жүктеп көр.</div></main>`;
      return;
    }
    const total = groups.reduce((n, g) => n + g.sets.reduce((m, s) => m + (s.questions ? s.questions.length : 0), 0), 0);
    const setCount = groups.reduce((n, g) => n + g.sets.length, 0);
    const P = window.SanzholPath;

    app.innerHTML = `${topbar()}
      <main class="home gallery">
        <div class="screen-head">
          <button class="icon-btn" id="back" aria-label="Артқа">${ICON.back}</button>
          <div><h1>Сұрақтар галереясы</h1><p>${setCount} жиын · ${total} сұрақ</p></div>
        </div>
        <div class="notice dev" role="note"><span>Тек көру үшін. Мұнда ештеңе бекітілмейді. «Ойнап көру» XP мен прогресті сақтамайды.
          Жаңа жаттығулар тізілімге қосылғанда осында өздігінен шығады.</span></div>
        ${groups.map((g, gi) => `<section class="gskill">
          <div class="gskill-head">
            ${g.skill
              ? `<div class="sheet-eyebrow">Атомдық дағды ${P.statusBadge(g.skill)}</div><h2>${esc(g.skill.title)}</h2>
                 <p class="gskill-src">${esc(P.sourceText(g.skill.source))} · <code>${esc(g.skill.skill_id)}</code></p>`
              : `<div class="sheet-eyebrow">Дағдыға байланыстырылмаған</div><h2>Демо жаттығулар</h2>`}
          </div>
          ${g.sets.map((entry, si) => setHTML(entry, gi, si)).join("")}
        </section>`).join("")}
      </main>`;

    document.getElementById("back").addEventListener("click", () => {
      clearHash();
      window.SanzholPath.showHome();
    });

    app.querySelectorAll(".qcard").forEach((card) => {
      const [gi, si, qi] = card.dataset.key.split(".").map(Number);
      const entry = groups[gi].sets[si];
      const q = entry.questions[qi];
      const viewEl = card.querySelector(".qcard-view");
      const reveal = card.querySelector("[data-reveal]");
      const explain = card.querySelector(".qcard-explain");
      reveal.addEventListener("click", () => {
        const showing = explain.hidden;
        explain.hidden = !showing;
        const choice = showing ? view.correctChoice(q) : (view.MULTI_BLANKS[q.type] ? view.MULTI_BLANKS[q.type].map(() => null) : null);
        viewEl.innerHTML = view.bodyHTML(q, { choice, active: -1 }) + view.answersHTML(q, { choice, active: -1, reveal: showing }, false);
        reveal.textContent = showing ? "Жауабын жасыру" : "Жауабын көрсету";
      });
      card.querySelector("[data-try]").addEventListener("click", () => {
        window.SanzholEngine.startLesson([q], {
          setId: entry.set.set_id,
          skillIds: entry.set.skill_ids,
          recovery: entry.set.recovery || null,
          preview: true, // plays without saving XP or progress
          onExit: () => show({ focus: card.dataset.key }),
        });
      });
    });

    const target = opts.focus && app.querySelector(`.qcard[data-key="${opts.focus}"]`);
    if (target) requestAnimationFrame(() => target.scrollIntoView({ block: "center" }));
    else window.scrollTo(0, 0);
  }

  window.addEventListener("hashchange", () => {
    if (location.hash === "#questions" && DEV) show();
  });

  return { show, available };
})();
