#!/usr/bin/env node
// Does every question fit on a small phone (320 px)? Opens the practice screen of the skills and lists questions, options, pictures or hints that run off the screen or are cut.
//   (cd practice && python3 -m http.server 8199 &) ; NODE_PATH=$(npm root -g) node practice/tools/phone-questions.js [http://localhost:8199] [part k/n] [width] [skill ids]
const { chromium } = require("playwright"), fs = require("fs"), path = require("path"), P = path.join(__dirname, ".."), BASE = process.argv[2] || "http://localhost:8199", [K, N] = (process.argv[3] || "1/1").split("/").map(Number), W = +process.argv[4] || 320, ONLY = (process.argv[5] || "").split(",").filter(Boolean);
(async () => {
  const sets = [["", "content"], ["physics", "content/physics"], ["kazakh", "content/kazakh"]].map(([sub, d]) => [sub, fs.readdirSync(P + "/" + d + "/skills").filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)), d]);
  const IDX = new Set(sets.flatMap(([, , d]) => JSON.parse(fs.readFileSync(P + "/" + d + "/index.json")).grades.flatMap((g) => g.topics.flatMap((t) => t.skills.map((s) => s.id))))); // only skills pupils can open
  const L = sets.flatMap(([sub, a]) => a.map((id) => [sub, id])).filter((x) => IDX.has(x[1])).filter((x, i) => (ONLY.length ? ONLY.includes(x[1]) : i % N === K - 1)), b = await chromium.launch(), bad = []; let n = 0, slow = 0;
  const shut = [];
  await Promise.all(["math", "physics", "kazakh", "math"].map(async (subj) => { const mine = L.filter((x) => (x[0] || "math") === subj);
    const p = await (await b.newContext({ serviceWorkers: "block", viewport: { width: W, height: 600 }, isMobile: true, hasTouch: true })).newPage(); p.setDefaultTimeout(6000); await p.addInitScript((sj) => { localStorage.setItem("sanzhol.subject", sj); localStorage.setItem("sanzhol.tour", "1"); localStorage.setItem("sanzhol.sound", "off"); }, subj); await p.goto(BASE + "/#/");
    await p.waitForFunction(() => window.SanzholEngine && document.querySelector("#app a"));
    for (let x; (x = mine.find((y) => !y.done)); ) { x.done = 1; n++;
      try { const r = await p.evaluate(async ([id, W, sub]) => {
          const A = document.getElementById("app"), wait = async (f) => { for (let i = 0; i < 150; i++) { if (f()) return true; await new Promise((k) => setTimeout(k, 20)); } return false; }, out = {};
          for (let round = 0; round < 3; round++) { A.innerHTML = ""; location.hash = "#/"; location.hash = "#/skill/" + id; dispatchEvent(new HashChangeEvent("hashchange")); if (!(await wait(() => A.querySelector(".opt, input.num, .q")))) return { none: 1 };
            const look = (when) => { if (document.documentElement.scrollWidth > W + 1) out[when + " wide"] = document.documentElement.scrollWidth;
              for (const e of A.querySelectorAll("*")) { const r = e.getBoundingClientRect(); if (!r.width || e.closest("svg") && e.tagName !== "svg") continue; let inScroll = false; for (let q = e.parentElement; q && q !== document.body; q = q.parentElement) if (/auto|scroll/.test(getComputedStyle(q).overflowX) && q.scrollWidth > q.clientWidth) { inScroll = true; break; }
                if (r.right > W + 1 && !inScroll) out[when + " off"] = (e.className && e.className.baseVal === undefined ? "." + e.className : e.tagName) + " " + (e.innerText || "").slice(0, 40).replace(/\n/g, " ") + " " + Math.round(r.right);
                if (e.scrollWidth > e.clientWidth + 3 && e.clientWidth && !e.closest("svg") && getComputedStyle(e).display !== "inline") { const o = getComputedStyle(e).overflowX; if (/auto|scroll/.test(o)) out[when + " scroll"] = e.scrollWidth + ">" + e.clientWidth; else if (e.matches(".opt,.q,.btn,.fb")) out[when + " spill"] = (e.innerText || "").slice(0, 40) + " " + e.scrollWidth + ">" + e.clientWidth; } } };
            look("question"); const o = A.querySelector(".opt"); if (o) { o.click(); await wait(() => A.querySelector("#next, .fb")); } else { A.querySelectorAll("input.num").forEach((i) => (i.value = "7")); const g = document.getElementById("go"); if (g) { g.click(); await wait(() => A.querySelector("#next, .fb")); } } look("answer"); }
          return out; }, [x[1], W, x[0]]);
        if (r.none) { slow++; shut.push(x[1]); } else if (Object.keys(r).length) bad.push(x[1] + ": " + Object.entries(r).map((e) => e.join(" = ")).join(" | ")); } catch (e) { bad.push(x[1] + ": ERROR " + e.message.split("\n")[0]); } }
  }));
  await b.close(); console.log(`${n} skills at ${W}px, ${bad.length} do not fit, ${slow} did not open`); if (shut.length) console.log("  did not open: " + shut.join(" ")); bad.sort().forEach((x) => console.log("  " + x)); process.exit(0);
})();
