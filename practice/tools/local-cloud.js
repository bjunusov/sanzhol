#!/usr/bin/env node
// A private copy of the whole platform for tests: serves practice/ and answers the Supabase calls of auth-api.js from a throwaway LOCAL Postgres that runs the real db/*.sql files.
// Real sign-up, real permissions (roles anon / authenticated), real functions; nothing leaves the machine. Every start creates a NEW empty database (e2e_<time>); nothing is ever dropped.
//   NODE_PATH=<folder with the npm package pg> node practice/tools/local-cloud.js [port=8300]       PGHOST / PGPORT / PGUSER: the local Postgres (default /tmp/pgt, 5499, postgres)       SKIP_SQL=025: as if that file had not been run yet
const http = require("http"), fs = require("fs"), path = require("path"), crypto = require("crypto"), { Pool, Client } = require("pg");
const PORT = +process.argv[2] || 8300, ROOT = path.join(__dirname, ".."), SQL = path.join(ROOT, "../db"), DB = "e2e_" + Date.now();
const conn = { host: process.env.PGHOST || "/tmp/pgt", port: +process.env.PGPORT || 5499, user: process.env.PGUSER || "postgres" };
if (!/^(\/|localhost$|127\.)/.test(conn.host)) { console.error("local databases only"); process.exit(2); }
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png" };
(async () => {
  const c = new Client({ ...conn, database: "postgres" }); await c.connect(); await c.query(`create database ${DB}`);
  for (const r of ["anon", "authenticated", "service_role"]) await c.query(`do $$ begin create role ${r}; exception when duplicate_object then null; end $$`);
  await c.end();
  const pool = new Pool({ ...conn, database: DB, max: 8 });
  await pool.query(`create extension if not exists pgcrypto; create schema auth; grant usage on schema auth to anon, authenticated; create table auth.users (id uuid primary key default gen_random_uuid(), email text unique, pw text);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('app.uid', true), '')::uuid $$; grant execute on function auth.uid() to anon, authenticated`);
  for (const f of fs.readdirSync(SQL).filter((f) => f.endsWith(".sql") && !(process.env.SKIP_SQL || "none").split(",").includes(f.slice(0, 3))).sort()) try { await pool.query(fs.readFileSync(path.join(SQL, f), "utf8")); } catch (e) { console.error("SQL " + f + ": " + e.message); process.exit(1); }
  const sig = {}; // function -> { argument: type }
  for (const r of (await pool.query("select proname, proargnames, proargtypes::oid[]::regtype[]::text[] as t from pg_proc where pronamespace = 'public'::regnamespace")).rows) sig[r.proname] = Object.fromEntries((r.proargnames || []).slice(0, r.t.length).map((n, i) => [n, r.t[i]]));
  const tokens = new Map(), hash = (p) => crypto.createHash("sha256").update(String(p)).digest("hex"), log = [];
  const session = (u) => { const t = crypto.randomUUID(); tokens.set(t, u.id); return { access_token: t, refresh_token: "r" + t, expires_in: 3600, user: { id: u.id, email: u.email } }; };
  async function api(req, body) { // -> [status, object]
    const u = new URL(req.url, "http://x"), who = tokens.get((req.headers.authorization || "").slice(7)), p = u.pathname.slice(5);
    if (p === "/auth/v1/signup") {
      if (String(body.password || "").length < 6) return [422, { msg: "Password should be at least 6 characters" }];
      try { return [200, session((await pool.query("insert into auth.users(email, pw) values (lower($1), $2) returning id, email", [body.email, hash(body.password)])).rows[0])]; } catch (e) { return [422, { msg: "User already registered" }]; }
    }
    if (p === "/auth/v1/token") {
      const byPw = u.searchParams.get("grant_type") === "password";
      const r = (await pool.query(byPw ? "select * from auth.users where email = lower($1) and pw = $2" : "select * from auth.users where id = $1", byPw ? [body.email, hash(body.password)] : [tokens.get(String(body.refresh_token).slice(1)) || null])).rows[0];
      return r ? [200, session(r)] : [400, { error_description: "Invalid login credentials" }];
    }
    if (p === "/auth/v1/user") {
      if (!who) return [401, { msg: "no session" }];
      if (req.method === "PUT") await pool.query("update auth.users set pw = $2 where id = $1", [who, hash(body.password)]);
      return [200, (await pool.query("select id, email from auth.users where id = $1", [who])).rows[0]];
    }
    if (p === "/auth/v1/recover") return [200, {}];
    const fn = (p.match(/^\/rest\/v1\/rpc\/(\w+)$/) || [])[1]; if (!fn || !sig[fn]) return [404, { message: "Could not find the function " + fn }];
    const names = Object.keys(body || {}), unknown = names.filter((n) => !sig[fn][n]); if (unknown.length) return [404, { message: "Could not find the function " + fn + " with " + unknown }];
    const val = (n) => (body[n] != null && /^jsonb?$/.test(sig[fn][n]) ? JSON.stringify(body[n]) : body[n]), cl = await pool.connect();
    try {
      await cl.query("begin"); await cl.query("select set_config('app.uid', $1, true)", [who || ""]); await cl.query("set local role " + (who ? "authenticated" : "anon"));
      const r = await cl.query(`select to_json(${fn}(${names.map((n, i) => `${n} => $${i + 1}::${sig[fn][n]}`).join(", ")})) as v`, names.map(val));
      await cl.query("commit"); return [200, r.rows.length ? r.rows[0].v : null];
    } catch (e) { await cl.query("rollback"); return [e.code === "42501" ? 403 : 400, { message: e.message, code: e.code }]; } finally { cl.release(); }
  }
  http.createServer((req, res) => {
    const p = decodeURIComponent(req.url.split("?")[0]), out = (s, t, b) => { res.writeHead(s, { "Content-Type": t, "Cache-Control": "no-store" }); res.end(b); };
    if (p === "/cloud-config.js") return out(200, TYPES[".js"], 'window.SANZHOL_CLOUD={url:location.origin+"/_sb1",key:"anon"};');
    if (p === "/_log") return out(200, TYPES[".json"], JSON.stringify(log)); // every call that failed
    if (p === "/_db") return out(200, "text/plain", DB);
    if (p.startsWith("/_sb1/")) {
      let b = ""; req.on("data", (d) => (b += d));
      req.on("end", async () => { let r; try { r = await api(req, b ? JSON.parse(b) : {}); } catch (e) { r = [500, { message: e.message }]; }
        if (r[0] >= 400) log.push({ fn: p.slice(5), s: r[0], m: r[1].message || r[1].msg || r[1].error_description, from: req.headers.referer });
        out(r[0], TYPES[".json"], JSON.stringify(r[1])); });
      return;
    }
    const f = path.join(ROOT, path.normalize(p.endsWith("/") ? p + "index.html" : p));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return out(404, "text/plain", "not found");
    out(200, TYPES[path.extname(f)] || "application/octet-stream", fs.readFileSync(f));
  }).listen(PORT, "127.0.0.1", () => console.log("ready http://localhost:" + PORT + " " + DB));
})().catch((e) => { console.error(e.message); process.exit(1); });
