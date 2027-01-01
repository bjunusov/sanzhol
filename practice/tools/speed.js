#!/usr/bin/env node
// How fast do the pages open on a weak phone with slow internet? (360 px screen, processor 6 times slower, 400 ms delay before every answer, first and second visit)
//   NODE_PATH=$(npm root -g) node practice/tools/speed.js                    all pages at 1.5 Mbit/s (about 3 minutes; k/n = a part)
//   ... speed.js k/n            only part k of n, e.g. 2/3          ... speed.js home topic     only pages whose name starts with these words
//   SPEED_KBIT=400              a very slow network                 SPEED_RUNS=3                middle value of 3 runs
//   SPEED_ROOT=<folder>         measure another copy of practice/ (e.g. the old version, to compare)
//   SPEED_STAMP=1               as published by publish-site.yml: the version id is written into the pages (default: "__V__" stays, as with "Deploy from a branch")
//   SPEED_LATER=1               the second visit is 2 hours later (default: at once): the browser has to ask again whether each file has changed
//   SPEED_JOBS=1                pages at a time (default 2; 1 = the calmest numbers)     SPEED_PORT=8213   first port      SPEED_JSON=<file>   also save the numbers
// The delay and the speed limit are made by the small server itself, so they also hold for the service worker (the browser's own limiter skips it). It zips files and sends max-age=600 like GitHub Pages.
// The database is answered with the made-up data of smoke-pages.js. Nothing leaves the computer.
// Columns: "content" = the useful part is on the screen; "react" = after that the page answers a tap; "done" = the last file has arrived; "frozen" = the longest time the page could not answer.
const http = require("http"), fs = require("fs"), path = require("path"), zlib = require("zlib"), vm = require("vm");
let chromium; try { ({ chromium } = require("playwright")); } catch (e) { console.error("Playwright not found. Run with NODE_PATH=$(npm root -g)"); process.exit(2); }
const HERE = path.join(__dirname, ".."), ROOT = path.resolve(process.env.SPEED_ROOT || HERE), KBIT = +process.env.SPEED_KBIT || 1500, LAT = +process.env.SPEED_LATENCY || 400, CPU = +process.env.SPEED_CPU || 6, RUNS = +process.env.SPEED_RUNS || 1, JOBS = +process.env.SPEED_JOBS || 2, PORT = +process.env.SPEED_PORT || 8213;
const LATER = !!process.env.SPEED_LATER, AGE = LATER ? "max-age=1" : "max-age=600";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webmanifest": "application/manifest+json" };

// ---------- made-up answers of the database: the MOCK part of smoke-pages.js + what only this script needs
const src = fs.readFileSync(path.join(__dirname, "smoke-pages.js"), "utf8"), a = src.indexOf("// ---------- mock data"), b = src.indexOf("// ---------- local server");
if (a < 0 || b < a) { console.error("smoke-pages.js: the mock data part was not found"); process.exit(2); }
const M = vm.runInNewContext("(() => {" + src.slice(a, b) + "; return { rpcMock, skills, reports, day }; })()", { fs, path, ROOT: HERE, Date, console });
for (const r of M.reports) r.p.mk = M.skills.map((id, i) => [id, 12, 3 + (i % 5), [["белгіні шатастыру", 2]]]);
const SUBS = [1, 2, 3, 4].map((n) => ({ id: "st1" + n, num: n, group: "1А", answers: M.skills.map((_, i) => "ABCD"[(i * n) % 4]), score: 5 }));
const EXTRA = {
  acct_test_list: () => [3, 20].map((d, i) => ({ code: "T" + (i + 1), title: "Тест " + (i + 1), created: M.day(d), n: M.skills.length, subs: SUBS.length })),
  acct_test_results: () => ({ title: "Тест", key: M.skills.map((_, i) => "ABCD"[i % 4]), skills: M.skills, subs: SUBS }),
  test_get: () => ({ i: "T1", n: "Тест", q: M.skills.slice(0, 10).map((id, i) => ["(3/4) + " + i + " = ?", ["1", "2", "3", "4"], null, id]) }),
  parent_view: () => ({ reports: [0, 8].map((n) => ({ d: M.day(8 - n), p: { a30: 9, mn: 25, r: 40 + n, m: 3, st: 2, s: M.reports[0].p.s } })) }),
};

// ---------- pages: name, address, who opens it, what counts as "useful content"
const SESS = (role) => ({ "sanzhol.sess": JSON.stringify({ access: role, refresh: "y", exp: Date.now() + 36e6, email: "t@t" }), "sanzhol.tour": "1" });
const PROG = JSON.stringify(Object.fromEntries(M.skills.map((id, i) => [id, { score: [100, 85, 40, 20][i % 4], mastered: i % 4 === 0, last: Date.now() - (1 + i) * 864e5, box: i % 4 === 0 ? 2 : 0 }])));
const LOCAL = { "sanzhol.practice": JSON.stringify(M.reports.map((r) => ({ key: "L" + r.id, name: r.name, group: r.group, date: r.d, st: 1, r: 40, q: 60, m: 3, rv: 0, mn: 20, ...r.p }))) }; // reports loaded in this browser
const PAGES = [
  ["home", "index.html", null, "#app .tiles a"],
  ["home-old-student", "index.html", null, "#app .tiles a", { "sanzhol.progress": PROG, "sanzhol.tour": "1" }],
  ["grade", "index.html#/cgrade/6", null, "#app .card"],
  ["topic", "index.html#/topic/joint-work", null, "#app .card"],
  ["skill", "index.html#/skill/as01-1", null, "#app button, #app input"],
  ["test", "test.html#c=T1", "student", ".ops label"],
  ["live", "live.html", null, "#go"],
  ["homework", "homework.html", "teacher", "#tree details"],
  ["today", "today.html", "teacher", "#out .tc, #out .ok"],
  ["parent", "parent.html#t=abcdefghijklmnopqrstuvwx&n=A", null, ".hero"],
  ["analytics", "analytics.html", "teacher", ".kpi"],
  ["class-report", "class-report.html", "teacher", "#out .kpi"],
  ["class-heatmap", "class-heatmap.html", "teacher", "#out td.c"],
  ["mistakes-insight", "mistakes-insight.html", "teacher", "#out .kpi"],
  ["graph", "graph.html", "teacher", "#list details"],
  ["district", "district.html", "admin", "#out .kpi"],
  ["owner", "owner.html", "admin", "#out .kpi"],
  ["student-report", "student-report.html", "teacher", "#out .kpi"],
  ["mastery-map", "mastery-map.html", "teacher", "#out table"],
  ["lesson-plan", "lesson-plan.html", "teacher", "#grp"],
  ["meeting-sheet", "meeting-sheet.html", "teacher", "#stu .one", LOCAL],
  ["workbook", "workbook.html", "teacher", "#stu .stu", LOCAL],
  ["results", "results.html", "teacher", "#pout table", LOCAL],
  ["diag", "diag.html", "teacher", "#tree details"],
  ["exam", "exam.html", null, "#go"],
  ["early-warning", "early-warning.html", "teacher", "#out .kpi"],
  ["effect", "effect.html", "teacher", "#out .kpi", LOCAL],
  ["growth", "growth.html", "teacher", "#out .kpi"],
  ["cloud-tests", "cloud-tests.html", "teacher", ".card2"],
  ["intervention", "intervention.html", "teacher", "#plans .card"],
  ["parent-week", "parent-week.html", "teacher", ".pc"],
  ["question-reports", "question-reports.html", "admin", "#out .card"],
  ["school-live", "school-live.html", "admin", "#out .kpi"],
  ["school-monthly", "school-monthly.html", "admin", "#out .kpi"],
  ["school-report", "school-report.html", "admin", "#out .kpi"],
  ["skill-report", "skill-report.html", "teacher", "#out table"],
  ["teacher-dev", "teacher-dev.html", "admin", "#out .card, #out .note"],
  ["resources", "resources.html", "admin", "#out .kpi"],
  ["digest", "digest.html", "admin", "#out .kpi"],
  ["school-map", "school-map.html", "admin", "#out table"],
  ["levels", "levels.html", "teacher", "#chs details"],
];

// ---------- the slow server
const zipped = new Map();
function serve(port) {
  const st = { kb: 0, n: 0, last: 0, open: 0, urls: [] }, live = [], perTick = (KBIT * 1000) / 8 / 50;
  setInterval(() => { let left = perTick; while (left > 0 && live.length) { const share = Math.max(200, Math.ceil(left / live.length)); for (const x of [...live]) { if (left <= 0) break; if (x.res.destroyed) { live.splice(live.indexOf(x), 1); continue; } const n = Math.min(share, left, x.b.length - x.i); if (n > 0) x.res.write(x.b.subarray(x.i, x.i + n)); x.i += n; left -= n; if (x.i >= x.b.length) { x.res.end(); live.splice(live.indexOf(x), 1); st.last = Date.now(); } } live.push(live.shift()); if (!live[0]) live.length = 0; } }, 20).unref();
  const send = (res, code, head, body) => setTimeout(() => { res.writeHead(code, head); if (!body || !body.length) { res.end(); st.last = Date.now(); return; } st.kb += body.length / 1024; live.push({ res, b: body, i: 0 }); }, LAT);
  const srv = http.createServer((req, res) => {
    const p = decodeURIComponent(req.url.split("?")[0]); st.n++; st.open++; res.on("close", () => st.open--); st.urls.push(req.url);
    if (p.startsWith("/_sb/")) { let q = ""; req.on("data", (d) => (q += d)); return req.on("end", () => { const fn = p.split("/").pop(), role = (req.headers.authorization || "").slice(7), v = EXTRA[fn] ? EXTRA[fn]() : M.rpcMock(fn, role); send(res, 200, { "Content-Type": "application/json", "Content-Encoding": "gzip" }, zlib.gzipSync(JSON.stringify(v))); }); }
    if (p === "/cloud-config.js") return send(res, 200, { "Content-Type": TYPES[".js"], "Cache-Control": AGE }, Buffer.from('window.SANZHOL_CLOUD={url:location.origin+"/_sb",key:"anon"};'));
    const f = path.normalize(path.join(ROOT, p.endsWith("/") ? p + "index.html" : p)), ext = path.extname(f);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return send(res, 404, {}, null);
    if (!zipped.has(f)) { let c = fs.readFileSync(f); if (process.env.SPEED_STAMP && ext === ".html") c = Buffer.from(String(c).replace(/__V__/g, "abcdef1")); zipped.set(f, ext === ".png" ? c : zlib.gzipSync(c)); }
    const body = zipped.get(f), tag = '"' + body.length + '"', head = { "Content-Type": TYPES[ext] || "application/octet-stream", "Cache-Control": AGE, ETag: tag, ...(ext === ".png" ? {} : { "Content-Encoding": "gzip" }) };
    if (req.headers["if-none-match"] === tag) return send(res, 304, head, null);
    send(res, 200, head, body);
  });
  return new Promise((ok, bad) => { srv.once("error", bad); srv.listen(port, "127.0.0.1", () => ok({ st, base: "http://localhost:" + port, close: () => srv.closeAllConnections && (srv.close(), srv.closeAllConnections()) })); });
}

// runs in the page before everything else: notes when the useful part appears and every long freeze
function watch(sel) {
  const W = (window.__sp = { t: 0, long: [] });
  new PerformanceObserver((l) => l.getEntries().forEach((e) => W.long.push([e.startTime, e.duration]))).observe({ type: "longtask", buffered: true });
  const ok = () => [...document.querySelectorAll(sel)].some((e) => e.getClientRects().length);
  const mo = new MutationObserver(() => { if (!W.t && ok()) { W.t = -1; mo.disconnect(); requestAnimationFrame(() => setTimeout(() => (W.t = performance.now()), 0)); } });
  mo.observe(document, { childList: true, subtree: true, attributes: true });
}
async function visit(ctx, S, url, sel, later) {
  Object.assign(S.st, { kb: 0, n: 0, last: 0, urls: [] }); const pg = await ctx.newPage(), cdp = await ctx.newCDPSession(pg), errs = []; pg.on("pageerror", (e) => errs.push(e.message));
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: CPU }); await pg.addInitScript(watch, sel); if (later) await pg.addInitScript(() => { const now = Date.now; Date.now = () => now() + 72e5; });
  const t0 = Date.now(); await pg.goto(S.base + "/" + url, { waitUntil: "commit", timeout: 60000 });
  await pg.waitForFunction(() => window.__sp && window.__sp.t > 0, null, { timeout: 60000, polling: 100 });
  for (let n = -1; ;) { await pg.waitForTimeout(LAT + 500); if (!S.st.open && S.st.n === n && Date.now() - S.st.last > LAT + 300) break; n = S.st.n; } // until no file is on its way
  const r = await pg.evaluate(() => { const W = window.__sp, dcl = performance.getEntriesByType("navigation")[0].domContentLoadedEventEnd; let t = Math.max(W.t, dcl); for (const [s, d] of W.long.sort((x, y) => x[0] - y[0])) if (s <= t && s + d > t) t = s + d; return { content: W.t, react: t, frozen: Math.max(0, ...W.long.map((x) => x[1])) }; });
  if (process.env.SPEED_URLS) console.error(url, S.st.urls.join("\n   ")); const out = { ...r, done: S.st.last ? S.st.last - t0 : 0, kb: S.st.kb, req: S.st.n, err: errs[0] }; await pg.close(); return out;
}
const mid = (L) => [...L].sort((x, y) => x - y)[Math.floor(L.length / 2)];
(async () => {
  const args = process.argv.slice(2), part = (args.find((x) => /^\d+\/\d+$/.test(x)) || "1/1").split("/").map(Number), words = args.filter((x) => !/^\d+\/\d+$/.test(x));
  const list = PAGES.filter((p) => !words.length || words.some((w) => (w.endsWith("$") ? p[0] === w.slice(0, -1) : p[0].startsWith(w)))).filter((_, i) => i % part[1] === part[0] - 1), res = {}, browser = await chromium.launch(); let i = 0;
  const work = async (j) => { const S = await serve(PORT + j);
    while (i < list.length) { const [name, url, role, sel, ls] = list[i++], runs = [[], []];
      for (let k = 0; k < RUNS; k++) { const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
        await ctx.addInitScript((o) => { for (const x in o) if (localStorage.getItem(x) === null) localStorage.setItem(x, o[x]); }, { ...(role ? SESS(role) : {}), ...(ls || {}) });
        try { for (const v of [0, 1]) runs[v].push(await visit(ctx, S, url, sel, v && LATER)); } catch (e) { console.error(name + ": " + String(e.message).split("\n")[0]); process.exitCode = 1; } await ctx.close(); }
      res[name] = runs.map((L) => (L.length ? Object.fromEntries(["content", "react", "done", "frozen", "kb", "req"].map((k) => [k, Math.round(mid(L.map((x) => x[k])))])) : null)); const er = runs.flat().find((x) => x.err); if (er) { console.error(name + ": error on the page: " + er.err); process.exitCode = 1; } }
    S.close(); };
  await Promise.all(Array.from({ length: Math.min(JOBS, list.length) }, (_, j) => work(j))); await browser.close();
  const s = (ms) => (ms / 1000).toFixed(1).padStart(6), row = (r) => (r ? s(r.content) + s(r.react) + s(r.done) + String(r.frozen).padStart(8) + String(r.kb).padStart(6) + String(r.req).padStart(5) : "  failed".padEnd(37));
  console.log(`${KBIT} kbit/s, ${LAT} ms delay, processor ${CPU}x slower, ${RUNS} run(s); times in seconds, frozen in ms\n${"".padEnd(18)}| first visit${"".padEnd(26)}| second visit\n${"page".padEnd(18)}|` + ("content react  done  frozen   kB  req".padEnd(37) + " |").repeat(2));
  for (const [n] of list) console.log(n.padEnd(18) + "|" + row(res[n][0]) + "  |" + row(res[n][1]));
  if (process.env.SPEED_JSON) fs.writeFileSync(process.env.SPEED_JSON, JSON.stringify(res));
  process.exit();
})();
