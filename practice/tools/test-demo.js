// Playwright check for practice/demo.html. Run: NODE_PATH=$(npm root -g) node practice/tools/test-demo.js http://localhost:8202
const { chromium } = require("playwright");
const base = process.argv[2] || "http://localhost:8202";
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext(), p = await ctx.newPage(), errs = [];
  p.on("pageerror", (e) => errs.push("demo: " + e.message)); p.on("dialog", (d) => d.accept());
  await p.goto(base + "/demo.html");
  const real = { key: "real-1", name: "Нақты Оқушы", group: "Z", date: "2026-01-01", st: 0, a30: 1, r: 1, q: 2, m: 0, rv: 0, xp: 1, mn: 1, rw: [], hw: {}, pl: {}, s: [["as01-1", 50, 0, "2026-01-01"]] };
  await p.evaluate((r) => localStorage.setItem("sanzhol.practice", JSON.stringify([r])), real);
  await p.reload(); await p.click("#mk"); await p.waitForFunction(() => +document.getElementById("cd").textContent > 0);
  const stat = await p.evaluate(() => ({ d: +cd.textContent, r: +cr.textContent, s: +cs.textContent, msg: msg.textContent }));
  console.log("created", stat);
  const rows = await p.evaluate(() => JSON.parse(localStorage.getItem("sanzhol.practice")));
  console.log("rows", rows.length, "demo", rows.filter((x) => x.demo).length, "real", rows.filter((x) => !x.demo).length);
  const bad = rows.filter((x) => x.demo && (x.s.some((y) => y[2] !== (y[1] >= 100 ? 1 : 0)))).length; console.log("mastered/score mismatches", bad);
  const pages = ["forecast", "benchmark", "effect", "workbook", "early-warning", "class-heatmap", "growth", "mastery-map", "intervention", "class-report", "results", "student-report", "skill-report", "group-trends", "class-goal", "levels", "teams", "school-report", "lesson-plan", "analytics", "digest", "graph", "school-map", "school-monthly"];
  for (const h of pages) {
    const q = await ctx.newPage(), pe = []; q.on("pageerror", (e) => pe.push(e.message));
    await q.goto(`${base}/${h}.html`); await q.waitForTimeout(2500);
    const txt = await q.evaluate(() => document.body.innerText), nums = (txt.match(/\d+/g) || []).length, hasName = /[А-Я][а-яәіңғүұқөһ]+ [А-Я][а-яәіңғүұқөһ]+(ов|ев|ай|ин|ин|бек)/.test(txt);
    console.log(h.padEnd(16), "len", txt.length, "nums", nums, "errors", pe.length, pe[0] || "", /Деректер жоқ|есеп жоқ|Әзірге|жоқ\./.test(txt) ? "[empty-note?]" : "");
    await q.close();
  }
  await p.click("#rm"); await p.waitForTimeout(200);
  const after = await p.evaluate(() => JSON.parse(localStorage.getItem("sanzhol.practice")));
  console.log("after delete", after.length, after[0] && after[0].key, JSON.stringify(after[0]) === JSON.stringify(real));
  // determinism
  const a = await p.evaluate(async () => JSON.stringify(SanzholDemo.build(await SanzholDemo.loadPools(), 5, "2026-12-30"))), c = await p.evaluate(async () => JSON.stringify(SanzholDemo.build(await SanzholDemo.loadPools(), 5, "2026-12-30")));
  console.log("deterministic", a === c);
  console.log("demo page errors", errs); await b.close();
})();
