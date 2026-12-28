// Санжол Content Studio — edit skill generators in the browser and publish them to the repository.
// Drafts live only in this browser (localStorage). "Publish" saves the files to GitHub (branch main),
// and the student site republishes itself about 2 minutes later.
(function () {
  const REPO = "bjunusov/sanzhol", BRANCH = "main";
  const E = window.SanzholEngine;
  const root = document.getElementById("studio");
  const esc = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const codeOf = (id) => id.replace("-", ".").toUpperCase();
  const LS = {
    get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } },
    set(k, v) { localStorage.setItem(k, JSON.stringify(v)); },
  };
  let token = localStorage.getItem("studio.token") || "";
  const S = { index: null, cur: null, id: null, meta: null, orig: null, sha: null, isNew: false, topicId: null, tab: "form", focus: null, fromDraft: false };

  // ---------- GitHub ----------
  async function gh(path, opt) {
    opt = opt || {};
    const r = await fetch("https://api.github.com/repos/" + REPO + path, {
      cache: "no-store", ...opt,
      headers: { Accept: "application/vnd.github+json", Authorization: "Bearer " + token, "X-GitHub-Api-Version": "2022-11-28", ...(opt.headers || {}) },
    });
    if (!r.ok) {
      let m = ""; try { m = (await r.json()).message; } catch (e) {}
      const err = new Error(m || r.statusText); err.status = r.status; throw err;
    }
    return r.json();
  }
  const dec = (b64) => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, "")), (c) => c.charCodeAt(0)));
  const enc = (s) => { const b = new TextEncoder().encode(s); let bin = ""; for (let i = 0; i < b.length; i += 8192) bin += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(bin); };
  async function getFile(p) { const j = await gh("/contents/practice/" + p + "?ref=" + BRANCH + "&_=" + Date.now()); return { text: dec(j.content), sha: j.sha }; }
  function putFile(p, text, sha, msg) {
    return gh("/contents/practice/" + p, { method: "PUT", body: JSON.stringify({ message: msg, content: enc(text), branch: BRANCH, ...(sha ? { sha } : {}) }) });
  }

  // ---------- JSON formatting (keeps files readable: short objects stay on one line) ----------
  function inline(v) {
    if (Array.isArray(v)) return v.length ? "[" + v.map(inline).join(", ") + "]" : "[]";
    if (v && typeof v === "object") { const k = Object.keys(v); return k.length ? "{ " + k.map((x) => JSON.stringify(x) + ": " + inline(v[x])).join(", ") + " }" : "{}"; }
    return JSON.stringify(v);
  }
  function pretty(v, ind, depth, pre) {
    ind = ind || ""; depth = depth || 0; pre = pre || 0;
    const bigTop = depth === 1 && v && typeof v === "object" && (Array.isArray(v) ? v.length > 3 : Object.values(v).some((x) => x && typeof x === "object"));
    if (depth > 0 && !bigTop) { const one = inline(v); if (one.length + ind.length + pre <= 100) return one; }
    // word groups in "pick" lists stay on one line, however long
    if (depth >= 3 && v && typeof v === "object" && !Array.isArray(v) && Object.values(v).every((x) => x === null || typeof x !== "object")) return inline(v);
    if (v && typeof v === "object" && !Array.isArray(v) && Object.keys(v).length === 1 && Array.isArray(v.pick)) return "{ \"pick\": " + pretty(v.pick, ind, depth + 1) + " }";
    if (Array.isArray(v)) return v.length ? "[\n" + v.map((x) => ind + "  " + pretty(x, ind + "  ", depth + 1, 2)).join(",\n") + "\n" + ind + "]" : "[]";
    if (v && typeof v === "object") {
      const k = Object.keys(v);
      return k.length ? "{\n" + k.map((x) => ind + "  " + JSON.stringify(x) + ": " + pretty(v[x], ind + "  ", depth + 1, JSON.stringify(x).length + 2)).join(",\n") + "\n" + ind + "}" : "{}";
    }
    return JSON.stringify(v);
  }
  function cleaned(skill) {
    const s = clone(skill);
    (s.variants || []).forEach((v) => {
      if (!v.explain) delete v.explain;
      if (v.type === "choice" && !v.unit) delete v.unit;
      if (v.type === "text" && v.shuffle !== false) delete v.shuffle;
      (v.fields || []).forEach((f) => { if (!f.label) delete f.label; if (!f.unit) delete f.unit; });
    });
    return s;
  }

  // ---------- checking a skill (same rules as tools/check-skills.js) ----------
  function validate(skill, n) {
    const out = { errors: [], types: {}, distinct: 0 };
    if (!skill.id || !skill.title) out.errors.push("The skill needs an id and a title.");
    if (!Array.isArray(skill.variants) || !skill.variants.length) { out.errors.push("Add at least one variant (question form)."); return out; }
    for (let k = 0; k < skill.variants.length; k++) {
      try { for (let i = 0; i < 40; i++) E.makeQuestion({ ...skill, variants: [skill.variants[k]] }); }
      catch (e) { out.errors.push("Variant " + (k + 1) + " cannot make a valid question: " + e.message + " (e.g. a choice needs 3+ different wrong options; check formulas and rules)"); }
    }
    if (out.errors.length) return out;
    const seen = new Set();
    try {
      for (let i = 0; i < (n || 300); i++) {
        const q = E.makeQuestion(skill);
        seen.add(q.text); out.types[q.type] = (out.types[q.type] || 0) + 1;
        if (/[{}]|NaN|undefined|Infinity/.test(q.text + q.explain + (q.unit || "") + E.correctText(q))) throw new Error("A question shows a leftover { } or a broken number:\n" + q.text);
        if (q.type === "choice" && (new Set(q.options).size !== 4 || !q.options.includes(q.answer))) throw new Error("Choice options are not 4 different numbers including the right one:\n" + q.text);
        if (q.type === "text" && (new Set(q.options).size !== q.options.length || !q.options.includes(q.answer))) throw new Error("Text options must be different and include the right one:\n" + q.text);
        if (q.type === "number") {
          q.fields.forEach((f) => { if (!Number.isFinite(f.answer) || f.answer <= 0) throw new Error("An answer is not a positive number:\n" + q.text); });
          if (!E.check(q, q.fields.map((f) => E.fmt(f.answer)))) throw new Error("The typed answer is not accepted (too many decimals?):\n" + q.text);
        }
        if (q.type === "order" && q.steps.some((x) => /[{}]/.test(x))) throw new Error("A step has a leftover { }.");
      }
    } catch (e) { out.errors.push(e.message); }
    out.distinct = seen.size;
    return out;
  }

  // ---------- helpers ----------
  const getP = (o, path) => path.split(".").reduce((a, k) => (a == null ? a : a[k]), o);
  function setP(o, path, val) { const ks = path.split("."); const last = ks.pop(); const t = ks.reduce((a, k) => a[k], o); t[last] = val; }
  const lines = (s) => s.split("\n").map((x) => x.trim()).filter(Boolean);
  const valToLine = (v) => (typeof v === "string" ? (isJson(v) ? JSON.stringify(v) : v) : inline(v));
  function isJson(s) { try { JSON.parse(s); return true; } catch (e) { return false; } }
  const lineToVal = (l) => { try { return JSON.parse(l); } catch (e) { return l; } };
  const isDirty = () => JSON.stringify(cleaned(S.cur)) !== JSON.stringify(cleaned(S.orig));
  const drafts = () => LS.get("studio.drafts", {});
  function saveDraft() {
    const d = drafts();
    if (isDirty() || S.isNew) d[S.id] = { data: S.cur, isNew: S.isNew, topicId: S.topicId }; else delete d[S.id];
    LS.set("studio.drafts", d);
  }
  const allSkills = () => S.index.grades.flatMap((g) => g.topics.flatMap((t) => t.skills.map((s) => ({ ...s, topicId: t.id, topicTitle: t.title, grade: g.grade }))));

  function varNames(skill) {
    const names = [];
    Object.entries(skill.params || {}).forEach(([k, spec]) => {
      const first = spec.pick && spec.pick[0];
      if (first && typeof first === "object" && !Array.isArray(first)) Object.keys(first).forEach((f) => names.push(k + "." + f));
      else names.push(k);
    });
    Object.keys(skill.derive || {}).forEach((k) => names.push(k));
    return names;
  }

  // ---------- screens ----------
  function screenConnect(msg) {
    root.innerHTML = `
      <div class="panel" style="max-width:640px">
        <h3>Connect the studio to the repository (one time)</h3>
        <p class="help">The studio saves your edits into the GitHub repository <code>${REPO}</code> using an access key that only you hold. The key is kept in this browser only. Create it once:</p>
        <ol class="help steps">
          <li>On GitHub open <b>Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token</b>.</li>
          <li>Name: <code>sanzhol studio</code>. Expiration: 90 days (or longer).</li>
          <li><b>Repository access → Only select repositories → sanzhol</b>.</li>
          <li><b>Permissions → Repository permissions → Contents: Read and write</b>. Nothing else.</li>
          <li>Press <b>Generate token</b>, copy it and paste it below.</li>
        </ol>
        <input class="studio-in" id="tok" type="password" placeholder="github_pat_…" autocomplete="off">
        ${msg ? `<div class="err">${esc(msg)}</div>` : ""}
        <button class="btn" id="connect">Connect</button>
      </div>`;
    document.getElementById("connect").onclick = async () => {
      token = document.getElementById("tok").value.trim();
      if (!token) return;
      try {
        const r = await gh("");
        if (!r.permissions || !r.permissions.push) throw new Error("This key can read but not write. Set Contents to “Read and write”.");
        localStorage.setItem("studio.token", token);
        start();
      } catch (e) { token = ""; screenConnect("Could not connect: " + e.message); }
    };
  }

  async function start() {
    root.innerHTML = '<p class="sub">Loading the skill list…</p>';
    try {
      const f = await getFile("content/index.json");
      S.index = JSON.parse(f.text);
    } catch (e) {
      if (e.status === 401 || e.status === 403) { localStorage.removeItem("studio.token"); return screenConnect("The key was not accepted (" + e.message + "). Create a new one."); }
      root.innerHTML = '<div class="err">Could not load: ' + esc(e.message) + "</div>"; return;
    }
    screenList();
  }

  function screenList(note) {
    S.cur = null;
    const dr = drafts();
    let html = `<h1>Skills</h1><p class="sub">Pick a skill to edit. Changes stay as a draft in this browser until you press <b>Publish</b>.</p>`;
    if (note) html += `<div class="okbox">${esc(note)}</div>`;
    html += `<div class="row" style="margin-bottom:12px;gap:8px"><button class="sm" id="newskill">+ New skill</button><button class="sm" id="disc">Disconnect</button></div><div id="newbox"></div>`;
    S.index.grades.forEach((g) => g.topics.forEach((t) => {
      html += `<h2>Grade ${g.grade} · ${esc(t.title)}</h2><div class="slist">`;
      [...t.skills].sort((a, b) => a.id.localeCompare(b.id, "en", { numeric: true })).forEach((s) => {
        html += `<button data-open="${esc(s.id)}"><span class="code">${codeOf(s.id)}</span><span class="t">${esc(s.title)}</span>${dr[s.id] ? '<span class="pill">draft</span>' : ""}</button>`;
      });
      html += "</div>";
    }));
    const newDrafts = Object.keys(dr).filter((id) => dr[id].isNew && !allSkills().some((s) => s.id === id));
    if (newDrafts.length) html += `<h2>New skills (not published yet)</h2><div class="slist">${newDrafts.map((id) => `<button data-open="${esc(id)}"><span class="code">${codeOf(id)}</span><span class="t">${esc(dr[id].data.title)}</span><span class="pill">new draft</span></button>`).join("")}</div>`;
    root.innerHTML = html;
    root.querySelectorAll("[data-open]").forEach((b) => (b.onclick = () => openSkill(b.dataset.open)));
    document.getElementById("disc").onclick = () => { localStorage.removeItem("studio.token"); token = ""; screenConnect(); };
    document.getElementById("newskill").onclick = newSkillForm;
  }

  function newSkillForm() {
    const topics = S.index.grades.flatMap((g) => g.topics.map((t) => ({ id: t.id, label: "Grade " + g.grade + " · " + t.title })));
    document.getElementById("newbox").innerHTML = `<div class="panel">
      <h3>New skill</h3>
      <label class="lab">Code (letters, digits and a dash, e.g. as30-1)</label><input class="studio-in" id="nid" placeholder="as30-1">
      <label class="lab">Title (shown to students)</label><input class="studio-in" id="ntitle">
      <label class="lab">Topic</label><select class="studio-sel" id="ntopic">${topics.map((t) => `<option value="${esc(t.id)}">${esc(t.label)}</option>`).join("")}</select>
      <div id="nerr"></div><button class="btn" id="ncreate">Create and edit</button></div>`;
    document.getElementById("ncreate").onclick = () => {
      const id = document.getElementById("nid").value.trim().toLowerCase(), title = document.getElementById("ntitle").value.trim();
      const err = (m) => (document.getElementById("nerr").innerHTML = '<div class="err">' + m + "</div>");
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) return err("The code may contain only letters, digits and dashes.");
      if (allSkills().some((s) => s.id === id) || drafts()[id]) return err("A skill with this code already exists.");
      if (!title) return err("Write a title.");
      const skill = {
        id, title, source: "",
        params: { a: { int: [2, 9] }, b: { int: [2, 9] } }, where: [], derive: { p: "a*b" },
        variants: [{ type: "number", text: "{a} × {b} = ?", fields: [{ answer: "p" }], explain: "{a} · {b} = {p}" }],
      };
      S.cur = skill; S.orig = {}; S.id = id; S.meta = { id, title, file: "skills/" + id + ".json" }; S.sha = null; S.isNew = true; S.topicId = document.getElementById("ntopic").value; S.tab = "form"; S.fromDraft = false;
      saveDraft(); renderEditor();
    };
  }

  async function openSkill(id) {
    const dr = drafts()[id];
    if (dr && dr.isNew) {
      S.cur = dr.data; S.orig = {}; S.id = id; S.meta = { id, title: dr.data.title, file: "skills/" + id + ".json" }; S.sha = null; S.isNew = true; S.topicId = dr.topicId; S.tab = "form"; S.fromDraft = true;
      return renderEditor();
    }
    const meta = allSkills().find((s) => s.id === id);
    root.innerHTML = '<p class="sub">Loading…</p>';
    try {
      const f = await getFile("content/" + meta.file);
      S.orig = JSON.parse(f.text); S.sha = f.sha;
    } catch (e) { root.innerHTML = '<div class="err">Could not load: ' + esc(e.message) + '</div><button class="sm" id="b">Back</button>'; document.getElementById("b").onclick = () => screenList(); return; }
    S.meta = meta; S.id = id; S.isNew = false; S.topicId = meta.topicId; S.tab = "form";
    S.fromDraft = !!dr;
    S.cur = dr ? dr.data : clone(S.orig);
    renderEditor();
  }

  // ---------- editor ----------
  function renderEditor() {
    const sk = S.cur;
    const chips = varNames(sk).map((n) => `<span class="chip" data-ins="{${esc(n)}}">{${esc(n)}}</span>`).join("");
    let h = `<a href="#" class="back" id="back">← all skills</a>
      <h1><span class="code">${codeOf(S.id)}</span> ${esc(sk.title)}</h1>
      ${S.fromDraft ? '<div class="okbox" style="background:#fff3cd;color:#8a6500">You are continuing an unpublished draft saved in this browser.</div>' : ""}
      <div class="tabs"><button data-tab="form" class="${S.tab === "form" ? "on" : ""}">Edit with forms</button><button data-tab="raw" class="${S.tab === "raw" ? "on" : ""}">Advanced (raw text)</button></div>`;
    if (S.tab === "raw") {
      h += `<div class="panel"><p class="help">The whole skill as text. Edit it and press “Apply” — the forms will then show your changes. Only for people who like code.</p>
        <textarea class="studio-ta raw" id="rawta">${esc(pretty(cleaned(sk)))}</textarea>
        <div id="rawerr"></div><button class="sm" id="rawapply">Apply</button></div>`;
    } else {
      h += `<div class="layout"><div>`;
      h += `<div class="panel"><h3>Title</h3><input class="studio-in" data-bind="title" value="${esc(sk.title)}">
        <label class="lab">Source (where the original questions came from, for your own notes)</label><input class="studio-in" data-bind="source" value="${esc(sk.source || "")}"></div>`;

      h += `<div class="panel"><h3>1. Random numbers and words</h3>
        <p class="help">Each question draws new values for these. Use them in the text as <code>{name}</code>.</p>`;
      Object.entries(sk.params || {}).forEach(([name, spec]) => {
        const kind = spec.pick ? "pick" : "int";
        h += `<div class="pcard"><div class="row"><b>${esc(name)}</b>
          <select class="studio-sel" data-pkind="${esc(name)}"><option value="pick" ${kind === "pick" ? "selected" : ""}>one of a list</option><option value="int" ${kind === "int" ? "selected" : ""}>whole number in a range</option></select>
          <span style="flex:1"></span><button class="sm danger" data-act="delparam" data-name="${esc(name)}">Remove</button></div>`;
        if (kind === "pick") h += `<textarea class="studio-ta" data-pick="${esc(name)}" rows="${Math.min(8, Math.max(3, spec.pick.length))}">${esc(spec.pick.map(valToLine).join("\n"))}</textarea><p class="help">One value per line: a number, a word, or a group like <code>{ "who": "Атасы", "verb": "істеді" }</code>. Use it as <code>{${esc(name)}.who}</code>.</p>`;
        else h += `<div class="int3"><label>from<input class="studio-in" type="number" data-int="${esc(name)}:0" value="${spec.int[0]}"></label><label>to<input class="studio-in" type="number" data-int="${esc(name)}:1" value="${spec.int[1]}"></label><label>step<input class="studio-in" type="number" data-int="${esc(name)}:2" value="${spec.step || 1}"></label></div>`;
        h += "</div>";
      });
      h += `<div class="row"><input class="studio-in" id="newparam" placeholder="new name, e.g. speed" style="max-width:240px"><button class="sm" data-act="addparam">+ Add</button></div></div>`;

      h += `<div class="panel"><h3>2. Rules and calculated values</h3>
        <label class="lab">Rules (one per line) — a random draw is thrown away unless every rule is true</label>
        <textarea class="studio-ta" data-lines="where" placeholder="a<b">${esc((sk.where || []).join("\n"))}</textarea>
        <label class="lab">Calculated values (one per line, as <code>name = formula</code>)</label>
        <textarea class="studio-ta" data-derive="1" placeholder="total = a*b">${esc(Object.entries(sk.derive || {}).map(([k, v]) => k + " = " + v).join("\n"))}</textarea>
        <p class="help">Formulas use + − * / and Math.round(x), Math.max(a,b)… Answers are always calculated, never typed by hand.</p></div>`;

      h += `<div class="panel"><h3>3. Question forms (variants)</h3>
        <p class="help">Each question uses one of these at random. Click a name to insert it into the field you last used:</p><div class="chips">${chips || '<span class="help">(add random values first)</span>'}</div>`;
      (sk.variants || []).forEach((v, i) => { h += variantHtml(v, i); });
      h += `<div class="row" style="gap:6px;flex-wrap:wrap"><span class="help" style="margin:0">Add:</span>
        <button class="sm" data-act="addvar" data-type="number">Typed number(s)</button><button class="sm" data-act="addvar" data-type="choice">Pick a number (4 options)</button>
        <button class="sm" data-act="addvar" data-type="text">Pick a text option</button><button class="sm" data-act="addvar" data-type="order">Put steps in order</button></div></div>`;
      h += `</div><div class="sticky"><div class="panel"><h3>Live preview</h3><div id="status"></div><div id="preview"></div><button class="sm" id="more">↻ New questions</button></div></div></div>`;
    }
    h += `<div class="bar2"><span class="state" id="state"></span><button class="sm" id="discard">Discard changes</button><button class="sm" id="check">Check 300 questions</button><button class="btn" id="publish">Publish</button></div>`;
    root.innerHTML = h;
    bindEditor();
    grow();
    refreshState();
    if (S.tab === "form") renderPreview();
  }

  function variantHtml(v, i) {
    const P = "variants." + i + ".";
    const types = { number: "Typed number(s)", choice: "Pick a number", text: "Pick a text option", order: "Put steps in order" };
    let h = `<div class="vcard"><div class="vhead"><b>Variant ${i + 1}</b>
      <select class="studio-sel" data-vtype="${i}">${Object.entries(types).map(([k, l]) => `<option value="${k}" ${v.type === k ? "selected" : ""}>${l}</option>`).join("")}</select>
      <button class="sm" data-act="dupvar" data-i="${i}">Duplicate</button><button class="sm danger" data-act="delvar" data-i="${i}">Delete</button></div>
      <label class="lab">Question text</label><textarea class="studio-ta" rows="3" data-bind="${P}text">${esc(v.text)}</textarea>`;
    if (v.figure) h += `<p class="help">🖼 This variant has a picture (${esc(v.figure.type)}). The preview shows it; to change it use “Advanced (raw text)”.</p>`;
    if (v.type === "number") {
      h += `<label class="lab">Answer boxes (the student types a number in each)</label>
        <div class="help" style="margin:0 0 4px">label before the box · unit after it · answer formula</div>`;
      (v.fields || []).forEach((f, j) => {
        h += `<div class="frow"><input class="studio-in" placeholder="label" data-bind="${P}fields.${j}.label" value="${esc(f.label || "")}"><input class="studio-in" placeholder="unit" data-bind="${P}fields.${j}.unit" value="${esc(f.unit || "")}"><input class="studio-in" placeholder="formula" data-bind="${P}fields.${j}.answer" value="${esc(f.answer)}"><button class="sm danger" data-act="delfield" data-i="${i}" data-j="${j}">×</button></div>`;
      });
      h += `<button class="sm" data-act="addfield" data-i="${i}">+ answer box</button>`;
    } else if (v.type === "choice") {
      h += `<label class="lab">Right answer (formula)</label><input class="studio-in" data-bind="${P}answer" value="${esc(v.answer)}">
        <label class="lab">Wrong options — typical mistakes, one formula per line (3 or more different ones)</label><textarea class="studio-ta" data-lines="${P}distractors">${esc((v.distractors || []).join("\n"))}</textarea>
        <label class="lab">Unit after the options (optional)</label><input class="studio-in" data-bind="${P}unit" value="${esc(v.unit || "")}">`;
    } else if (v.type === "text") {
      h += `<label class="lab">Options (one per line; may use {name})</label><textarea class="studio-ta" data-lines="${P}options">${esc((v.options || []).join("\n"))}</textarea>
        <label class="lab">Which option is right? (formula giving its number, first line = 0)</label><input class="studio-in" data-bind="${P}answerIndex" value="${esc(v.answerIndex)}">
        <label class="lab" style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-bool="${P}shuffle" ${v.shuffle === false ? "" : "checked"}> Shuffle the options for every student</label>`;
    } else if (v.type === "order") {
      h += `<label class="lab">Solution steps — write them in the CORRECT order, one per line (the student sees them mixed up)</label><textarea class="studio-ta" rows="6" data-lines="${P}steps">${esc((v.steps || []).join("\n"))}</textarea>`;
    }
    h += `<label class="lab">Explanation shown after the answer (optional)</label><textarea class="studio-ta" rows="3" data-bind="${P}explain">${esc(v.explain || "")}</textarea></div>`;
    return h;
  }

  const TEMPLATES = {
    number: { fields: [{ answer: "" }] }, choice: { answer: "", distractors: [] }, text: { options: [], answerIndex: "0" }, order: { steps: [] },
  };

  const grow = () => root.querySelectorAll("textarea.studio-ta:not(.raw)").forEach((t) => { t.style.height = "auto"; t.style.height = Math.min(400, t.scrollHeight + 4) + "px"; });
  let prevTimer = null, saveTimer = null;
  function changed() {
    clearTimeout(saveTimer); saveTimer = setTimeout(() => { saveDraft(); refreshState(); }, 300);
    clearTimeout(prevTimer); prevTimer = setTimeout(renderPreview, 400);
    refreshState();
  }
  function refreshState() {
    const el = document.getElementById("state"); if (!el) return;
    const d = isDirty() || S.isNew;
    el.textContent = S.isNew ? "New skill — not published yet" : d ? "Unpublished changes (saved as a draft in this browser)" : "No changes";
    el.style.color = d ? "#8a6500" : "#1d7a43";
    document.getElementById("discard").style.display = d ? "" : "none";
    document.getElementById("publish").disabled = !d;
  }

  function renderPreview() {
    const box = document.getElementById("preview"); if (!box) return;
    let html = "";
    try {
      const sk = cleaned(S.cur);
      for (let i = 0; i < 5; i++) {
        const q = E.makeQuestion(sk);
        html += `<div class="pq"><div class="tp">${q.type}</div><div class="qt">${esc(q.text)}</div>${window.SanzholFigure.svg(q.figure)}`;
        if (q.type === "number") html += q.fields.map((f) => `<div class="ans">${esc(f.label ? f.label + " " : "")}<b>${esc(E.fmt(f.answer))}</b> ${esc(f.unit)}</div>`).join("");
        else if (q.type === "choice") html += q.options.map((o) => `<span class="opt2 ${o === q.answer ? "right" : ""}">${esc(E.fmt(o))}${q.unit ? " " + esc(q.unit) : ""}</span>`).join("");
        else if (q.type === "text") html += q.options.map((o) => `<span class="opt2 ${o === q.answer ? "right" : ""}">${esc(o)}</span>`).join("");
        else html += `<ol class="steps" style="margin:6px 0 0 18px;padding:0">${q.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>`;
        if (q.explain) html += `<div class="ex">💡 ${esc(q.explain)}</div>`;
        html += "</div>";
      }
    } catch (e) { html = `<div class="err">Cannot make questions yet:\n${esc(e.message)}</div>`; }
    box.innerHTML = html;
  }

  function bindEditor() {
    document.getElementById("back").onclick = (e) => { e.preventDefault(); screenList(); };
    root.querySelectorAll("[data-tab]").forEach((b) => (b.onclick = () => { S.tab = b.dataset.tab; renderEditor(); }));
    document.getElementById("discard").onclick = () => {
      if (!confirm("Throw away your unpublished changes to this skill?")) return;
      const d = drafts(); delete d[S.id]; LS.set("studio.drafts", d);
      if (S.isNew) return screenList();
      S.cur = clone(S.orig); S.fromDraft = false; renderEditor();
    };
    document.getElementById("check").onclick = () => showCheck();
    document.getElementById("publish").onclick = publish;
    const ra = document.getElementById("rawapply");
    if (ra) ra.onclick = () => {
      try { const o = JSON.parse(document.getElementById("rawta").value); if (o.id !== S.id) o.id = S.id; S.cur = o; saveDraft(); S.tab = "form"; renderEditor(); }
      catch (e) { document.getElementById("rawerr").innerHTML = '<div class="err">Not valid text: ' + esc(e.message) + "</div>"; }
    };
    const more = document.getElementById("more"); if (more) more.onclick = renderPreview;
  }

  // delegated events (set once)
  root.addEventListener("focusin", (e) => { if (e.target.matches("textarea,input")) S.focus = e.target; });
  root.addEventListener("input", (e) => {
    const t = e.target, d = t.dataset;
    if (!S.cur) return;
    if (d.bind) { setP(S.cur, d.bind, t.value); if (d.bind === "title") S.cur.title = t.value; }
    else if (d.lines) setP(S.cur, d.lines, lines(t.value));
    else if (d.pick) S.cur.params[d.pick] = { pick: lines(t.value).map(lineToVal) };
    else if (d.derive) {
      const o = {}; lines(t.value).forEach((l) => { const m = l.match(/^(\w+)\s*=\s*(.+)$/); if (m) o[m[1]] = m[2]; }); S.cur.derive = o;
    } else if (d.int) {
      const [name, k] = d.int.split(":"); const sp = S.cur.params[name]; const n = Number(t.value);
      if (k === "2") { if (n > 1) sp.step = n; else delete sp.step; } else sp.int[Number(k)] = n;
    } else return;
    if (t.tagName === "TEXTAREA") { t.style.height = "auto"; t.style.height = Math.min(400, t.scrollHeight + 4) + "px"; }
    changed();
  });
  root.addEventListener("change", (e) => {
    const t = e.target, d = t.dataset;
    if (!S.cur) return;
    if (d.bool) { if (t.checked) delete getP(S.cur, d.bool.replace(/\.shuffle$/, "")).shuffle; else setP(S.cur, d.bool, false); changed(); }
    else if (d.pkind) {
      S.cur.params[d.pkind] = t.value === "int" ? { int: [1, 10] } : { pick: [1, 2, 3] }; changed(); renderEditor();
    } else if (d.vtype != null) {
      const v = S.cur.variants[d.vtype]; const keep = { text: v.text, explain: v.explain, ...(v.figure ? { figure: v.figure } : {}) };
      Object.keys(v).forEach((k) => delete v[k]); Object.assign(v, { type: t.value }, keep, clone(TEMPLATES[t.value])); changed(); renderEditor();
    }
  });
  root.addEventListener("click", (e) => {
    const t = e.target.closest("[data-act],[data-ins]"); if (!t || !S.cur) return;
    if (t.dataset.ins) {
      const f = S.focus; if (!f || !document.body.contains(f)) return;
      const s = f.selectionStart == null ? f.value.length : f.selectionStart;
      f.value = f.value.slice(0, s) + t.dataset.ins + f.value.slice(f.selectionEnd == null ? s : f.selectionEnd);
      f.focus(); f.selectionStart = f.selectionEnd = s + t.dataset.ins.length;
      f.dispatchEvent(new Event("input", { bubbles: true })); return;
    }
    const a = t.dataset.act, i = Number(t.dataset.i), j = Number(t.dataset.j), vs = S.cur.variants;
    if (a === "addparam") {
      const name = document.getElementById("newparam").value.trim();
      if (!/^[A-Za-z_]\w*$/.test(name)) return alert("Use letters/digits only, starting with a letter (e.g. speed).");
      if (S.cur.params[name] || (S.cur.derive || {})[name]) return alert("That name is already used.");
      S.cur.params[name] = { int: [1, 10] };
    } else if (a === "delparam") { delete S.cur.params[t.dataset.name]; }
    else if (a === "addvar") vs.push({ type: t.dataset.type, text: "", explain: "", ...clone(TEMPLATES[t.dataset.type]) });
    else if (a === "dupvar") vs.splice(i + 1, 0, clone(vs[i]));
    else if (a === "delvar") { if (vs.length < 2) return alert("A skill needs at least one variant."); vs.splice(i, 1); }
    else if (a === "addfield") vs[i].fields.push({ answer: "" });
    else if (a === "delfield") { if (vs[i].fields.length < 2) return alert("At least one answer box is needed."); vs[i].fields.splice(j, 1); }
    changed(); renderEditor();
  });

  function showCheck() {
    const r = validate(cleaned(S.cur), 300), el = document.getElementById("status");
    if (!el) { alert(r.errors.length ? r.errors.join("\n") : "All good: 300 questions generated without problems."); return r; }
    el.innerHTML = r.errors.length ? `<div class="err">${r.errors.map(esc).join("\n")}</div>` : `<div class="okbox">All good: 300 questions checked, ${r.distinct} different. ${esc(JSON.stringify(r.types))}</div>`;
    el.scrollIntoView({ block: "nearest" });
    return r;
  }

  async function publish() {
    const btn = document.getElementById("publish");
    const r = showCheck();
    if (r.errors.length) return;
    btn.disabled = true; btn.textContent = "Publishing…";
    try {
      const skill = cleaned(S.cur);
      const res = await putFile("content/skills/" + S.id + ".json", pretty(skill) + "\n", S.sha, "Studio: " + (S.isNew ? "add " : "update ") + S.id);
      S.sha = res.content.sha;
      // keep the title in the skill list in step
      const f = await getFile("content/index.json"); const idx = JSON.parse(f.text);
      let touched = false;
      idx.grades.forEach((g) => g.topics.forEach((t) => {
        const m = t.skills.find((s) => s.id === S.id);
        if (m && m.title !== skill.title) { m.title = skill.title; touched = true; }
        if (!m && S.isNew && t.id === S.topicId) { t.skills.push({ id: S.id, title: skill.title, file: "skills/" + S.id + ".json" }); touched = true; }
      }));
      if (touched) { await putFile("content/index.json", pretty(idx) + "\n", f.sha, "Studio: update skill list (" + S.id + ")"); S.index = idx; }
      S.orig = clone(skill); S.cur = clone(skill); S.isNew = false; S.fromDraft = false;
      const d = drafts(); delete d[S.id]; LS.set("studio.drafts", d);
      renderEditor();
      document.getElementById("status").innerHTML = '<div class="okbox">Published ✔ The student site shows it in about 2 minutes.</div>';
    } catch (e) {
      btn.disabled = false; btn.textContent = "Publish";
      const msg = e.status === 409 || e.status === 422 ? "This file was changed somewhere else meanwhile. Copy your text from “Advanced”, go back, reopen the skill and apply your changes again. (" + e.message + ")" : e.message;
      const el = document.getElementById("status"); if (el) el.innerHTML = '<div class="err">Could not publish: ' + esc(msg) + "</div>";
    }
  }

  // test hook
  window.__studio = { pretty, validate, cleaned };
  if (token) start(); else screenConnect();
})();
