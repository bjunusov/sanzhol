#!/usr/bin/env node
// Smoke test: opens every practice/*.html in several profiles with a mocked backend and reports page errors.
// Run:  NODE_PATH=$(npm root -g) node practice/tools/smoke-pages.js [page-substring ...]
// See README-smoke.md. Never talks to the network: supabase is mocked, everything else outside the local server is blocked.
const http = require("http"), fs = require("fs"), path = require("path");
let chromium, devices;
try { ({ chromium, devices } = require("playwright")); } catch (e) { console.error("Playwright not found. Run with NODE_PATH=$(npm root -g)"); process.exit(2); }

const ROOT = path.join(__dirname, "..");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".ico": "image/x-icon", ".webmanifest": "application/manifest+json", ".xlsx": "application/octet-stream" };

// ---------- mock data (made-up, no real names) ----------
const idx = JSON.parse(fs.readFileSync(path.join(ROOT, "content/index.json"), "utf8"));
const SK = []; for (const g of idx.grades) for (const t of g.topics) for (const s of t.skills) SK.push(s.id);
const skills = SK.slice(0, 12);
const today = new Date(), day = (n) => new Date(today - n * 864e5).toISOString().slice(0, 10);
const sRows = (k) => skills.map((id, i) => [id, Math.max(0, Math.min(100, 30 + ((i * 17 + k * 11) % 70))), (i + k) % 4 === 0 ? 1 : 0, day(i % 9)]);
const students = (g) => [1, 2, 3, 4, 5].map((n) => ({ id: "st" + g + n, num: n, username: "s" + g + n, activation: "ABC" + n, claimed: n % 2 === 0, name: "Оқушы " + n }));
const groups = [1, 2].map((g) => ({ id: "g" + g, name: g + "А", teacher: "Мұғалім", students: students(g) }));
const reports = []; for (const g of groups) for (const st of g.students) for (const k of [0, 1, 2]) reports.push({ id: st.id, num: st.num, username: st.username, group: g.name, name: st.name, d: day(k * 7), p: { a30: 10 + k * 3, a7: 4, s: sRows(st.num + k) } });
const test = { title: "Тест", key: "k1", skills: skills.slice(0, 3), subs: students(1).map((s) => ({ id: s.id, num: s.num, group: "1А", answers: [1, 0, 1], score: 66, d: day(1) })) };
const sch = (i) => ({ id: "sc" + i, name: "Мектеп " + i, since: day(30), created: day(60), district: "Аудан", students: 40, registered: 20, a7: 10, a30: 18, groups: 3, staff: 4, parents: 5, skills: [{ k: skills[0], p: 55, n: 20 }] });
const MOCK = {
  acct_me: (role) => ({ role, name: "Тест", school: "Мектеп 1", school_id: "sc1" }),
  acct_overview: (role) => ({ me: { role, name: "Тест", school: "Мектеп 1", school_id: "sc1" }, groups, teachers: [{ id: "t1", name: "Мұғалім 1", groups: 2 }, { id: "t2", name: "Мұғалім 2", groups: 1 }] }),
  acct_reports: () => reports,
  acct_test_list: () => [{ code: "T1", title: "Тест", created: day(3), n: 5, subs: 5 }],
  acct_test_results: () => test,
  acct_archived: () => [{ id: "ga", name: "5Б", year: "2025-2026", archived: day(100), students: 20 }],
  acct_ann_list: () => [{ id: "a1", title: "Хабарландыру", body: "Мәтін", group: "1А", created: day(1), expires: new Date(Date.now() + 864e5).toISOString(), mine: true, active: true }],
  acct_cal_list: () => [{ id: "e1", title: "Емтихан", note: "", kind: "exam", start: day(-3), end: day(-3), group: "1А", mine: true }],
  acct_kudos_list: () => [{ id: "k1", student: "st11", num: 1, group: "1А", kind: "star", note: "Жарайсың", created: day(1), mine: true }],
  acct_parent_links: () => [{ student: "st11", num: 1, group: "1А", token: "tok1", parents: 1 }],
  acct_head_people: () => ({ heads: [{ id: "h1", name: "Меңгеруші", teachers: ["t1"] }], teachers: [{ id: "t1", name: "Мұғалім 1", groups: 2 }] }),
  acct_district_status: () => null,
  acct_my_data: () => ({ profile: {} }),
  stu_me: () => ({ num: 1, username: "s11", name: "Оқушы 1", group: "1А", school: "Мектеп 1" }),
  stu_ann: () => [], stu_cal: () => [], stu_kudos: () => [],
  parent_children: () => [{ id: "st11", num: 1, group: "1А", reports: [{ d: day(2), p: { a30: 12, s: sRows(1) } }] }],
  parent_ann: () => [], parent_cal: () => [], parent_kudos: () => [],
  owner_me: () => ({ owner: true }),
  owner_overview: () => ({ schools: [sch(1), sch(2)], districts: [{ id: "d1", name: "Аудан", schools: 2 }], totals: { schools: 2, students: 80 } }),
  owner_question_reports: () => [{ id: "q1", skill: skills[0], note: "қате", created: day(1), n: 2, resolved: false }],
  district_me: () => ({ name: "Аудан", code: "D1", schools: 2 }),
  district_overview: () => ({ schools: [sch(1), sch(2)] }),
  live_read: () => ({ state: "lobby", players: [], scores: {} }), live_check: () => ({ ok: true }),
};
function rpcMock(fn, role) {
  const f = MOCK[fn];
  if (f) return f(role);
  if (/_(list|links|people)$/.test(fn)) return [];
  return {};
}

// ---------- local server ----------
function serve() {
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split("?")[0].split("#")[0]); if (p.endsWith("/")) p += "index.html";
    const f = path.normalize(path.join(ROOT, p));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end("not found"); }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res);
  });
  return new Promise((ok, bad) => { let port = 8201; const go = () => { srv.once("error", (e) => (e.code === "EADDRINUSE" ? (port++, go()) : bad(e))); srv.listen(port, "127.0.0.1", () => ok({ srv, port })); }; go(); });
}

// ---------- profiles ----------
const sess = JSON.stringify({ access: "x", refresh: "y", exp: Date.now() + 36e5, email: "t@t" });
const localPractice = JSON.stringify([1, 2].flatMap((g) => students(g).map((s) => ({ key: "L" + g + s.num, name: s.name, group: g + "А", date: day(s.num), st: 1, a30: 12, r: 1, q: 20, m: 3, rv: 0, s: sRows(s.num) }))));
const PROFILES = [
  { name: "anon", role: null, ls: {} },
  { name: "admin", role: "admin", ls: { "sanzhol.sess": sess, "sanzhol.tour": "1" } },
  { name: "teacher", role: "teacher", ls: { "sanzhol.sess": sess, "sanzhol.tour": "1", "sanzhol.practice": localPractice } },
  { name: "student", role: null, ls: { "sanzhol.tour": "1", "sanzhol.practice": localPractice } },
];

async function runPage(browser, base, page, prof) {
  const ctx = await browser.newContext({ ...devices["iPhone 13"], serviceWorkers: "block" });
  await ctx.addInitScript((ls) => { try { for (const k in ls) localStorage.setItem(k, ls[k]); } catch (e) {} }, prof.ls);
  const cnt = { net: 0, rpcs: [] };
  await ctx.route((u) => !u.href.startsWith(base), async (route) => {
    const u = new URL(route.request().url());
    if (/\.supabase\.co$/.test(u.hostname)) {
      const m = u.pathname.match(/\/rest\/v1\/rpc\/([\w]+)/);
      if (m) cnt.rpcs.push(m[1]);
      if (m) return route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(rpcMock(m[1], prof.role)) });
      if (u.pathname.startsWith("/auth/")) return route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ access_token: "x", refresh_token: "y", expires_in: 3600, email: "t@t", user: { email: "t@t" } }) });
      return route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: "[]" });
    }
    cnt.net++; return route.abort(); // external (fonts, CDNs): blocked, ignored
  });
  const pg = await ctx.newPage(), r = { errors: [], console: [], http: [], overflow: 0, rpcs: [] };
  pg.on("pageerror", (e) => r.errors.push(String(e.message || e).split("\n")[0]));
  pg.on("console", (m) => { if (m.type() === "error" && m.location().url.startsWith(base)) r.console.push(m.text().split("\n")[0]); });
  pg.on("response", (x) => { if (x.url().startsWith(base) && x.status() >= 400) r.http.push(x.status() + " " + x.url().slice(base.length)); });
  try {
    await pg.goto(base + "/" + page, { waitUntil: "load", timeout: 20000 });
    await pg.waitForTimeout(900);
    const o = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth, txt: (document.body.innerText || "").trim().length }));
    r.txt = o.txt; r.rpcs = cnt.rpcs;
    if (o.txt < 15) r.blank = true;
    if (o.sw > o.iw) r.overflow = o.sw - o.iw;
  } catch (e) { r.errors.push("navigation: " + String(e.message).split("\n")[0]); }
  await ctx.close();
  return r;
}

(async () => {
  const filter = process.argv.slice(2);
  const pages = fs.readdirSync(ROOT).filter((f) => f.endsWith(".html") && (!filter.length || filter.some((x) => f.includes(x)))).sort();
  const { srv, port } = await serve(), base = "http://127.0.0.1:" + port;
  const browser = await chromium.launch();
  const rows = [], problems = [];
  try {
    for (const page of pages) {
      const cells = [];
      for (const prof of PROFILES) {
        const r = await runPage(browser, base, page, prof);
        const bits = []; if (r.errors.length) bits.push("ERR×" + r.errors.length); if (r.console.length) bits.push("CON×" + r.console.length); if (r.http.length) bits.push("HTTP×" + r.http.length); if (r.blank) bits.push("BLANK"); if (r.overflow) bits.push("OVF+" + r.overflow);
        cells.push(bits.length ? bits.join(",") : "OK");
        for (const e of r.errors) problems.push({ sev: 3, page, prof: prof.name, kind: "uncaught", msg: e });
        for (const e of r.http) problems.push({ sev: 2, page, prof: prof.name, kind: "http", msg: e });
        for (const e of r.console) problems.push({ sev: 2, page, prof: prof.name, kind: "console", msg: e });
        if (r.blank) problems.push({ sev: 3, page, prof: prof.name, kind: "blank", msg: "page shows (almost) no text" });
        if (process.env.SMOKE_DEBUG) console.error(page, prof.name, "text:", r.txt, "rpc:", [...new Set(r.rpcs)].join(","));
        if (r.overflow) problems.push({ sev: 1, page, prof: prof.name, kind: "overflow", msg: "page is " + r.overflow + "px wider than the phone screen" });
      }
      rows.push([page, ...cells]);
    }
  } finally { await browser.close(); srv.close(); }
  const w = Math.max(...rows.map((r) => r[0].length), 4);
  console.log("page".padEnd(w), PROFILES.map((p) => p.name.padEnd(22)).join(""));
  for (const r of rows) console.log(r[0].padEnd(w), r.slice(1).map((c) => c.padEnd(22)).join(""));
  // collapse duplicates across profiles
  const seen = new Map();
  for (const p of problems) { const k = p.page + "|" + p.kind + "|" + p.msg; if (!seen.has(k)) seen.set(k, { ...p, profs: [p.prof] }); else seen.get(k).profs.push(p.prof); }
  const list = [...seen.values()].sort((a, b) => b.sev - a.sev || a.page.localeCompare(b.page));
  console.log("\nProblems (" + list.length + "), worst first:");
  for (const p of list) console.log(`[${["", "low", "med", "HIGH"][p.sev]}] ${p.page} (${p.profs.join("/")}) ${p.kind}: ${p.msg}`);
  const bad = list.some((p) => p.kind === "uncaught" || p.kind === "blank");
  console.log(bad ? "\nFAIL: uncaught errors found" : "\nPASS: no uncaught errors");
  process.exit(bad ? 1 : 0);
})();
