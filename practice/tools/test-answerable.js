#!/usr/bin/env node
// Can every kind of question really be answered on the practice page? Opens skills with pictures (and a sample of the others), types or taps the RIGHT answer and expects "right".
//   (cd practice && python3 -m http.server 8199 &) ; NODE_PATH=$(npm root -g) node practice/tools/test-answerable.js [http://localhost:8199] [part k/n, e.g. 1/4]
const { chromium } = require("playwright"), fs = require("fs"), path = require("path"), P = path.join(__dirname, ".."), BASE = process.argv[2] || "http://localhost:8199", [K, N] = (process.argv[3] || "1/1").split("/").map(Number);
(async () => {
  const ids = [], rest = []; for (const g of JSON.parse(fs.readFileSync(P + "/content/index.json")).grades) for (const t of g.topics) for (const s of t.skills) (fs.readFileSync(P + "/content/" + s.file, "utf8").includes('"figure"') ? ids : rest).push(s.id);
  const all = ids.concat(rest.filter((_, i) => i % 40 === 7)), L = all.filter((_, i) => i % N === K - 1), b = await chromium.launch(), bad = []; let n = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    const p = await (await b.newContext({ serviceWorkers: "block" })).newPage(); p.setDefaultTimeout(6000); let err = ""; p.on("pageerror", (e) => (err = e.message)); await p.addInitScript(() => localStorage.setItem("sanzhol.tour", "1")); await p.goto(BASE + "/#/");
    await p.waitForFunction(() => window.SanzholEngine && document.querySelector("#app a")); await p.evaluate(() => { const m = SanzholEngine.makeQuestion; SanzholEngine.makeQuestion = (s) => { let q; for (let i = 0; i < 12; i++) { q = m(s); if (q.type === "number") break; } return (window.__q = q); }; });
    for (let id; (id = L.pop()); ) { err = ""; n++;
      try { await p.evaluate((h) => { window.__q = null; document.getElementById("app").innerHTML = ""; location.hash = h; }, "#/skill/" + id); await p.waitForFunction(() => window.__q && document.querySelector("#app .opt, #app input.num"));
        await p.evaluate(() => { const q = window.__q, A = document.getElementById("app"), E = SanzholEngine; if (q.type === "number") { const I = [...A.querySelectorAll("input.num")]; if (I.length !== q.fields.length) throw new Error(I.length + " boxes for " + q.fields.length + " answers"); q.fields.forEach((f, i) => (I[i].value = String(f.answer).replace(".", ","))); document.getElementById("go").click(); } else { const o = [...A.querySelectorAll(".opt")], k = q.options.findIndex((x) => E.check(q, x)); if (o.length !== q.options.length || k < 0) throw new Error("options"); o[k].click(); } });
        await p.waitForSelector("#next", { timeout: 2500 }); if (!(await p.$(".fb.good, .good"))) throw new Error("the right answer is not accepted"); } catch (e) { bad.push(id + ": " + (err || e.message.split("\n")[0])); } }
  }));
  await b.close(); console.log(`${n} skills answered, ${bad.length} failed`); bad.slice(0, 40).forEach((x) => console.log("  " + x)); process.exit(bad.length ? 1 : 0);
})();
