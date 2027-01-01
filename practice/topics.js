// Санжол: choosing topics (sections of the curriculum that have exercises). Used by calendar.html, group-ready.html and pairs.html. Needs weak.js, mistake-kinds.js and parent-insights.js before it.
window.SZTopics = (() => {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  let CUR; const curriculum = () => (CUR ||= Promise.all(["curriculum", "curriculum-map"].map((f) => fetch(`content/${f}.json?v=__V__`).then((r) => r.json()))).then(([cur, { map }]) => { // only sections with exercises: the others could not show any readiness
    const { SK } = SZParent.sections(cur, map); return { SK, grades: cur.grades.map((g) => ({ ...g, chapters: g.chapters.map((c) => ({ ...c, sections: c.sections.filter((x) => (SK[x[0]] || []).length) })).filter((c) => c.sections.length) })).filter((g) => g.chapters.length) }; }));
  let TT = null; const titles = async () => (TT ||= Object.fromEntries((await curriculum()).grades.flatMap((g) => g.chapters.flatMap((c) => c.sections.map((x) => [x[0], x[1]])))));
  async function picker(box, on) { // on = Set of chosen section ids, changed in place
    box.innerHTML = '<p class="sub">Жүктелуде…</p>'; let cur; try { cur = await curriculum(); } catch (e) { CUR = null; box.innerHTML = '<p class="err">Тараулар тізімі жүктелмеді. Интернетті тексеріңіз.</p>'; return; }
    let gr = +localStorage.getItem("sanzhol.cal.grade") || 6; const f = cur.grades.find((g) => g.chapters.some((c) => c.sections.some((x) => on.has(x[0])))); if (f) gr = f.grade; if (!cur.grades.some((g) => g.grade === gr)) gr = cur.grades[0].grade;
    box.innerHTML = `<label>Сынып: <select data-gr>${cur.grades.map((g) => `<option value="${g.grade}"${g.grade === gr ? " selected" : ""}>${g.grade}-сынып</option>`).join("")}</select></label> <span class="sub" data-n></span><div data-l></div>`;
    const n = () => (box.querySelector("[data-n]").textContent = on.size ? `Таңдалды: ${on.size}` : ""), list = () => { const g = cur.grades.find((x) => x.grade === gr); box.querySelector("[data-l]").innerHTML = g.chapters.map((c) => `<details${c.sections.some((x) => on.has(x[0])) ? " open" : ""}><summary>${esc(c.title)}</summary>${c.sections.map((x) => `<label class="t"><input type="checkbox" value="${esc(x[0])}"${on.has(x[0]) ? " checked" : ""}> ${esc(x[1])}</label>`).join("")}</details>`).join(""); };
    box.querySelector("[data-gr]").onchange = (e) => { gr = +e.target.value; localStorage.setItem("sanzhol.cal.grade", gr); list(); };
    box.querySelector("[data-l]").onchange = (e) => { if (e.target.checked && on.size >= 20) { e.target.checked = false; return alert("Бір тестке 20 тақырыптан артық қоспаңыз."); } e.target.checked ? on.add(e.target.value) : on.delete(e.target.value); n(); };
    list(); n();
  }
  return { load: curriculum, titles, picker };
})();
