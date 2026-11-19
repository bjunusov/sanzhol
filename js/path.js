// Learning path: grade → topic → visual path of Atomic Skills → skill card.
// Reads data/learning-path.json (generated from math-catalog/ by tools/build_learning_path.py)
// and asks js/registry.js which exercises each skill has. It never edits catalog data and
// identifies skills only by skill_id.
// Uses the shared helpers from app.js at runtime: app, topbar(), mascot(), ICON, toast().
window.SanzholPath = (() => {
  const config = window.SANZHOL_CONFIG;
  // "review" (formerly "development"): the private preview for the product owner.
  const DEV = config.mode === "review" || config.mode === "development";
  const GRADES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  const DEMO_SET = "DEMO-ADDITION-01";
  const ZIGZAG = [0, -52, -78, -52, 0, 52, 78, 52]; // node offsets in px, repeating
  const TOPIC_COLORS = ["sky", "good", "violet", "heart"]; // theme tokens: --sky / --sky-deep, ...

  const KIND = {
    conceptual: "Ұғымдық",
    procedural: "Процедуралық",
    representational: "Бейнелеу",
    modelling: "Модельдеу",
    reasoning: "Пайымдау",
  };
  const TASK = {
    compute: "Есептеу", model: "Модель құру", classify: "Жіктеу", count: "Санау", read: "Оқу",
    solve: "Шешу", represent: "Бейнелеу", decompose: "Құрамға жіктеу", compare: "Салыстыру",
    construct: "Құрастыру", order: "Ретпен орналастыру", find_missing: "Белгісізді табу",
    restore: "Қалпына келтіру", convert: "Түрлендіру", compose: "Құрау", name: "Атау",
    substitute: "Мәнін қою", apply: "Қолдану",
  };

  let data = null;
  let loadError = null;
  let view = { screen: "grades" }; // { screen: "grades" | "topics" | "path", grade, topicId }
  let lastSkillId = null; // the skill whose lesson was last started, to scroll back to it

  // ---------- Data ----------
  async function ensureData() {
    if (data || loadError) return;
    try {
      // structuredClone: filtering for student mode must not change the loaded copy
      data = filterForMode(structuredClone(await window.SanzholContent.load(config)));
    } catch (err) {
      loadError = err;
      console.error(err);
    }
  }

  // Student mode shows a skill only once it has a permanent SNJ-M ID (it was promoted)
  // AND at least one approved exercise set. Drafts and approved-but-unpromoted skills never
  // reach students.
  function filterForMode(raw) {
    if (DEV) return raw;
    const ok = (skill) => isPromoted(skill) && playableSets(skill).length > 0;
    raw.grades.forEach((g) => {
      g.topics = g.topics
        .map((t) => ({
          ...t,
          sections: t.sections
            .map((s) => ({ ...s, skills: s.skills.filter(ok) }))
            .filter((s) => s.skills.length),
        }))
        .filter((t) => t.sections.length);
      g.topics.forEach((t) => (t.skill_count = t.sections.reduce((n, s) => n + s.skills.length, 0)));
      g.skill_count = g.topics.reduce((n, t) => n + t.skill_count, 0);
    });
    return raw;
  }

  const isPromoted = (skill) => String(skill.skill_id).startsWith("SNJ-M-");
  const isDraft = (skill) => !isPromoted(skill) && skill.status !== "approved";
  const gradeData = (n) => data && data.grades.find((g) => g.grade === n && g.skill_count > 0);
  const topicData = (g, id) => g.topics.find((t) => t.topic_id === id);

  // Review labels: «Жоба» = still under review; «Бекітілді» = approved, awaiting a permanent ID.
  // Promoted skills (permanent SNJ-M ID) need no label.
  function statusBadge(skills) {
    const list = Array.isArray(skills) ? skills : [skills];
    if (!DEV || !list.length) return "";
    if (list.some(isDraft)) return `<span class="badge draft" title="Тексерілуде">Жоба</span>`;
    if (list.some((k) => !isPromoted(k))) return `<span class="badge approved" title="Бекітілді, тұрақты ID күтуде">Бекітілді</span>`;
    return "";
  }
  const skillsOf = (topicOrSection) =>
    topicOrSection.sections ? topicOrSection.sections.flatMap((s) => s.skills) : topicOrSection.skills;

  // Exercise sets a viewer may play: approved ones for students; in the review preview,
  // sets still awaiting review as well (labelled as such on the skill card).
  function playableSets(skill) {
    return window.SanzholRegistry.setsForSkill(skill.skill_id)
      .filter((s) => s.status === "approved" || (DEV && s.status === "pending_review"));
  }

  function esc(text) {
    return String(text ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  }

  function skillState(skill) {
    const sets = playableSets(skill);
    const progress = window.SanzholProgress.skill(skill.skill_id);
    if (progress.mastery >= window.SanzholProgress.MAX_MASTERY) return { state: "mastered", sets, progress };
    if (progress.completions > 0) return { state: "started", sets, progress };
    if (sets.length) return { state: "ready", sets, progress };
    return { state: "empty", sets, progress };
  }

  function topicProgress(topic) {
    const skills = topic.sections.flatMap((s) => s.skills);
    const mastered = skills.filter((s) => skillState(s).state === "mastered").length;
    return { mastered, total: skills.length };
  }

  // ---------- Screens ----------
  // Returns to the screen the student was on (grade list on first open).
  function showHome() {
    render();
  }

  async function render() {
    if (!data && !loadError) {
      app.innerHTML = `${topbar()}<main class="home"><p class="loading">Жүктелуде…</p></main>`;
      await ensureData();
    }
    if (loadError) {
      app.innerHTML = `${topbar()}<main class="home"><div class="notice error">
        Сабақ деректері жүктелмеді. Бетті қайта жүктеп көр.</div></main>`;
      return;
    }
    if (view.screen === "topics") renderTopics();
    else if (view.screen === "path") renderPath();
    else renderGrades();
    if (view.screen !== "path") window.scrollTo(0, 0); // renderPath handles its own scrolling
  }

  function devBanner() {
    if (!DEV) return "";
    return `<div class="notice dev" role="note">
      <span>Шолу нұсқасы (тек сізге). <span class="badge draft">Жоба</span> тексерілуде ·
      <span class="badge approved">Бекітілді</span> тұрақты ID күтуде. Оқушылар дағдыны тұрақты ID және бекітілген
      жаттығулар болғанда ғана көреді.</span>
    </div>`;
  }

  function header(title, sub) {
    return `<div class="screen-head">
      <button class="icon-btn" id="back" aria-label="Артқа">${ICON.back}</button>
      <div><h1>${esc(title)}</h1>${sub ? `<p>${sub}</p>` : ""}</div>
    </div>`;
  }

  function renderGrades() {
    const demo = window.SanzholRegistry.getSet(DEMO_SET);
    const demoDone = window.SanzholProgress.set(DEMO_SET).completions > 0;
    const cards = GRADES.map((n) => {
      const g = gradeData(n);
      if (!g) {
        return `<button class="grade-card locked" data-grade="${n}" aria-label="${n}-сынып, жақында">
          <span class="grade-num">${n}</span><span class="grade-word">сынып</span>
          <span class="grade-meta">${ICON.lock} Жақында</span></button>`;
      }
      return `<button class="grade-card open" data-grade="${n}">
        <span class="grade-num">${n}</span><span class="grade-word">сынып</span>
        <span class="grade-meta">${g.topics.length} тақырып · ${g.skill_count} дағды</span>
        ${statusBadge(g.topics.flatMap(skillsOf))}</button>`;
    }).join("");

    app.innerHTML = `${topbar()}
      <main class="home">
        <div class="greeting">${mascot()}<div class="bubble">Сәлем! Мен Барыспын.<small>Сыныбыңды таңда да, оқуды баста.</small></div></div>
        ${devBanner()}
        <section class="block">
          <h2 class="block-title">Сыныпты таңда</h2>
          <div class="grade-grid">${cards}</div>
        </section>
        ${DEV ? `<section class="block">
          <h2 class="block-title">Сұрақтар галереясы</h2>
          <div class="demo-card">
            <div class="demo-icon gallery-icon">${ICON.star}</div>
            <div class="demo-text">
              <strong>Барлық сұрақтарды қарау</strong>
              <span>Оқушы көретін күйінде, жауабымен және түсіндірмесімен</span>
            </div>
            <button class="btn small" id="gallery-open">Ашу</button>
          </div>
        </section>` : ""}
        ${demo ? `<section class="block">
          <h2 class="block-title">Демо сабақ</h2>
          <div class="demo-card">
            <div class="demo-icon">${demoDone ? ICON.check : ICON.star}</div>
            <div class="demo-text">
              <strong>${esc(demo.title)}</strong>
              <span>${demo.question_count} сұрақ · ${demo.question_count * XP_PER_ANSWER + PERFECT_BONUS} XP дейін</span>
              ${DEV ? `<small>Атомдық дағдыға әлі байланыстырылмаған</small>` : ""}
            </div>
            <button class="btn small" id="demo">${demoDone ? "Қайталау" : "Бастау"}</button>
          </div>
        </section>` : ""}
      </main>`;

    app.querySelectorAll(".grade-card").forEach((btn) =>
      btn.addEventListener("click", () => {
        const n = Number(btn.dataset.grade);
        if (!gradeData(n)) return toast(`${n}-сынып жақында ашылады`);
        view = { screen: "topics", grade: n };
        render();
      })
    );
    document.getElementById("demo")?.addEventListener("click", () => startSet(demo));
    document.getElementById("gallery-open")?.addEventListener("click", () => window.SanzholGallery.show());
  }

  function renderTopics() {
    const g = gradeData(view.grade);
    const cards = g.topics.map((t, i) => {
      const p = topicProgress(t);
      const pct = p.total ? Math.round((p.mastered / p.total) * 100) : 0;
      return `<button class="topic-card" data-topic="${esc(t.topic_id)}" style="--c: var(--${TOPIC_COLORS[i % TOPIC_COLORS.length]}); --cd: var(--${TOPIC_COLORS[i % TOPIC_COLORS.length]}-deep)">
        <span class="topic-num">${i + 1}</span>
        <span class="topic-body">
          <span class="topic-title">${esc(t.title)}</span>
          <span class="topic-meta">${t.skill_count} дағды · ${t.sections.length} бөлім ${statusBadge(skillsOf(t))}</span>
          <span class="mini-bar" aria-label="${p.mastered} / ${p.total} дағды меңгерілді"><span style="width:${pct}%"></span></span>
        </span>
      </button>`;
    }).join("");

    app.innerHTML = `${topbar()}
      <main class="home">
        ${header(g.title, `${g.topics.length} тақырып · ${g.skill_count} атомдық дағды`)}
        ${devBanner()}
        <div class="topic-list">${cards}</div>
      </main>`;

    document.getElementById("back").addEventListener("click", () => {
      view = { screen: "grades" };
      render();
    });
    app.querySelectorAll(".topic-card").forEach((btn) =>
      btn.addEventListener("click", () => {
        view = { screen: "path", grade: view.grade, topicId: btn.dataset.topic };
        render();
      })
    );
  }

  function renderPath() {
    const g = gradeData(view.grade);
    const topic = topicData(g, view.topicId);
    let n = 0;
    const sections = topic.sections.map((sec, si) => {
      const nodes = sec.skills.map((skill) => {
        const { state, progress } = skillState(skill);
        const x = ZIGZAG[n % ZIGZAG.length];
        n += 1;
        const icon = state === "mastered" ? ICON.check : state === "empty" ? `<span class="node-num">${n}</span>` : ICON.star;
        const stars = state === "started" || state === "mastered" ? masteryStars(progress.mastery) : "";
        return `<li style="--x:${x}px">
          ${state === "ready" ? `<span class="start-tag">Бастау</span>` : ""}
          <div class="stone-wrap ${state === "ready" ? "current" : ""}">
            <button class="stone ${state}${isDraft(skill) ? " is-draft" : ""}" data-skill="${esc(skill.skill_id)}"
              aria-label="${n}. ${esc(skill.title)}${isDraft(skill) ? " (жоба)" : ""}${progress.completions ? `, меңгеру ${progress.mastery} / ${window.SanzholProgress.MAX_MASTERY}` : ""}">${icon}</button>
          </div>
          ${stars}
          <span class="stone-label">${esc(skill.title)}</span>
        </li>`;
      }).join("");
      return `<section class="path-section">
        <div class="unit" style="--u: var(--${TOPIC_COLORS[si % TOPIC_COLORS.length]}); --ud: var(--${TOPIC_COLORS[si % TOPIC_COLORS.length]}-deep)">
          <div class="eyebrow">${si + 1}-бөлім · ${sec.skills.length} дағды</div>
          <h2>${esc(sec.title)}</h2>
          ${statusBadge(sec.skills) ? `<p>${statusBadge(sec.skills).replace('class="badge', 'class="badge on-color')}</p>` : ""}
        </div>
        <ol class="path">${nodes}</ol>
      </section>`;
    }).join("");

    app.innerHTML = `${topbar()}
      <main class="home">
        ${header(topic.title, `${g.title} · ${topic.skill_count} дағды`)}
        ${devBanner()}
        ${sections}
      </main>`;

    document.getElementById("back").addEventListener("click", () => {
      view = { screen: "topics", grade: view.grade };
      render();
    });
    app.querySelectorAll(".stone").forEach((btn) =>
      btn.addEventListener("click", () => openSkill(findSkill(topic, btn.dataset.skill), btn))
    );
    // Coming back from a lesson: show that skill's step (and its new progress) on screen.
    const back = lastSkillId && app.querySelector(`.stone[data-skill="${CSS.escape(lastSkillId)}"]`);
    lastSkillId = null;
    if (back) requestAnimationFrame(() => back.scrollIntoView({ block: "center" }));
    else window.scrollTo(0, 0);
  }

  function masteryStars(level) {
    const max = window.SanzholProgress.MAX_MASTERY;
    const stars = Array.from({ length: max }, (_, i) => `<span class="${i < level ? "on" : ""}">${ICON.star}</span>`).join("");
    return `<span class="mastery" aria-hidden="true">${stars}</span>`;
  }

  function findSkill(topic, id) {
    for (const s of topic.sections) for (const k of s.skills) if (k.skill_id === id) return k;
    return null;
  }

  // ---------- Skill card (bottom sheet) ----------
  function sourceText(src) {
    if (!src || src.page == null) return "Оқулықта нақты беті көрсетілмеген (алғышарт дағды)";
    const num = src.number ? `, №${src.number}${src.item ? " " + src.item : ""}` : "";
    return `${src.page}-бет${num}`;
  }

  function openSkill(skill, opener) {
    if (!skill) return;
    const { sets, progress } = skillState(skill);
    const concepts = skill.concepts.map((c) => `<span class="chip">${esc(c)}</span>`).join("");
    const exercises = sets.length
      ? sets.map((s) => `<div class="set-row">
          <div class="set-info"><strong>${esc(s.title)}</strong>
            <span>${s.question_count} сұрақ</span>
            ${s.status !== "approved" ? `<span><span class="badge draft">Жаттығулар тексерілуде</span></span>` : ""}</div>
          <button class="btn good" data-set="${esc(s.set_id)}" ${window.SanzholRegistry.canLoad(s) ? "" : "disabled"}>Бастау</button>
        </div>`).join("")
      : `<button class="btn" disabled>Жаттығулар дайындалуда</button>`;

    const sheet = document.createElement("div");
    sheet.className = "sheet-backdrop";
    sheet.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
      <div class="sheet-grip" aria-hidden="true"></div>
      <div class="sheet-eyebrow">Атомдық дағды ${statusBadge(skill)}</div>
      <h2 id="sheet-title">${esc(skill.title)}</h2>
      <p class="sheet-def">${esc(skill.definition)}</p>
      ${skill.language === "ru" ? `<p class="notice warn">Бұл дағды тек орысша басылымда бар. Қазақша мәтіні әлі жоқ.</p>` : ""}
      <dl class="facts">
        <div><dt>Дағды түрі</dt><dd>${esc(KIND[skill.skill_kind] || skill.skill_kind)}</dd></div>
        <div><dt>Тапсырма түрі</dt><dd>${esc(TASK[skill.task_type] || skill.task_type)}</dd></div>
        ${skill.method ? `<div class="wide"><dt>Әдіс</dt><dd>${esc(skill.method)}</dd></div>` : ""}
        ${concepts ? `<div class="wide"><dt>Ұғымдар</dt><dd class="chips">${concepts}</dd></div>` : ""}
        <div class="wide"><dt>Дереккөз</dt><dd>${esc(skill.source.textbook || skill.source.textbook_id)}<br>${esc(sourceText(skill.source))}</dd></div>
        <div><dt>Меңгеру</dt><dd class="mastery-dd">${masteryStars(progress.mastery)} ${progress.mastery} / ${window.SanzholProgress.MAX_MASTERY}</dd></div>
        <div><dt>Жаттығулар</dt><dd>${sets.length}</dd></div>
      </dl>
      ${DEV ? `<details class="dev-details">
        <summary>Мұғалім / әзірлеуші үшін</summary>
        <p><b>ID:</b> <code>${esc(skill.skill_id)}</code></p>
        <p><b>Мәртебе:</b> ${esc(skill.status)} · <b>Сенімділік:</b> ${Math.round((skill.confidence ?? 0) * 100)}%</p>
        ${skill.uncertainty_note ? `<p><b>Ескерту:</b> ${esc(skill.uncertainty_note)}</p>` : ""}
      </details>` : ""}
      <div class="sheet-actions">${exercises}<button class="btn ghost" id="sheet-close">Жабу</button></div>
    </div>`;
    document.body.appendChild(sheet);
    document.body.classList.add("sheet-open");

    const close = () => {
      sheet.remove();
      document.body.classList.remove("sheet-open");
      document.removeEventListener("keydown", onKey);
      opener?.focus();
    };
    const onKey = (e) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    sheet.addEventListener("click", (e) => e.target === sheet && close());
    sheet.querySelector("#sheet-close").addEventListener("click", close);
    sheet.querySelectorAll("[data-set]").forEach((b) =>
      b.addEventListener("click", () => {
        close();
        lastSkillId = skill.skill_id;
        startSet(window.SanzholRegistry.getSet(b.dataset.set));
      })
    );
    sheet.querySelector("#sheet-close").focus();
  }

  async function startSet(set) {
    try {
      const questions = await window.SanzholRegistry.loadQuestions(set);
      window.SanzholEngine.startLesson(questions, {
        setId: set.set_id,
        skillIds: set.skill_ids,
        recovery: set.recovery || null,
      });
    } catch (err) {
      console.error(err);
      toast("Жаттығуды ашу мүмкін болмады");
    }
  }

  return { showHome, statusBadge, sourceText };
})();
