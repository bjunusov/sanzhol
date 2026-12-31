// Санжол subjects. Math is the default and loads exactly the same files as before.
// Every other subject keeps its three structure files in content/<id>/ (index.json, curriculum.json, curriculum-map.json).
// Skill generator paths inside index.json are always relative to content/ (e.g. "physics/skills/ph01-1.json").
// A subject appears for students and teachers only when "live" is true (flip it when the first skills are ready).
// The version id written after subjects.js?v= (publish-site.yml) is the version of the lesson files too: all pages then ask for the same address, so a big file is downloaded once, not once per page.
if (window.SANZHOL_V === undefined) window.SANZHOL_V = ((((document.currentScript || {}).src || "").match(/[?&]v=(\w+)/)) || [])[1] || "";
window.SZ = (() => {
  const LIST = [
    { id: "math", title: "Математика", icon: "➗", live: true },
    { id: "physics", title: "Физика", icon: "⚛️", live: true },
    { id: "kazakh", title: "Қазақ тілі", icon: "📖", live: true },
  ];
  const KEY = "sanzhol.subject";
  const live = () => LIST.filter((s) => s.live);
  const cur = () => { let id = "math"; try { id = localStorage.getItem(KEY) || "math"; } catch (e) {} return (live().find((s) => s.id === id) || LIST[0]).id; };
  return {
    list: LIST, live, cur,
    // generator file of any skill id, whatever subject is picked (physics ids start "ph", Kazakh "kz")
    file: (id) => "content/" + (/^ph\d/.test(id) ? "physics/" : /^kz\d/.test(id) ? "kazakh/" : "") + "skills/" + id + ".json",
    // a structure file of EVERY live subject merged into one (teacher pages that look up titles of skills of any subject). name: "index.json" | "curriculum.json" | "curriculum-map.json"; the subjects are asked for at the same time
    all: async (name) => {
      const got = (await Promise.all(live().map(async (s) => { try { const r = await fetch("content/" + (s.id === "math" ? "" : s.id + "/") + name + "?v=" + window.SANZHOL_V); return r.ok && [s, await r.json()]; } catch (e) { return null; } }))).filter(Boolean);
      if (!got.length) throw new Error("no " + name);
      if (name === "curriculum-map.json") return { map: Object.assign({}, ...got.map((x) => x[1].map || {})) };
      const out = got[0][1];
      for (const [s, j] of got.slice(1)) { if (name === "curriculum.json") for (const g of j.grades) for (const c of g.chapters) c.title = s.icon + " " + c.title; out.grades = out.grades.concat(j.grades); }
      return out;
    },
    info: () => LIST.find((s) => s.id === cur()),
    set: (id) => { try { localStorage.setItem(KEY, id); } catch (e) {} },
    // path of a structure file for the current subject: p("index.json") -> "content/index.json" (math) or "content/physics/index.json"
    p: (name) => "content/" + (cur() === "math" ? "" : cur() + "/") + name,
    picker: () => live().length < 2 ? "" : `<div class="subjpick">${live().map((s) => `<button type="button" class="${s.id === cur() ? "on" : ""}" data-subj="${s.id}">${s.icon} ${s.title}</button>`).join("")}</div>`,
    bindPicker: (root) => (root || document).querySelectorAll("[data-subj]").forEach((b) => (b.onclick = () => { window.SZ.set(b.dataset.subj); location.hash = "#/"; location.reload(); })),
  };
})();
