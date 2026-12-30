// Санжол accounts: tiny Supabase Auth + RPC client (no library). Session is kept in localStorage.
window.AuthAPI = (() => {
  const C = window.SANZHOL_CLOUD || {};
  const KEY = "sanzhol.sess";
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } };
  const save = (s) => { if (s) localStorage.setItem(KEY, JSON.stringify(s)); else localStorage.removeItem(KEY); };
  const post = async (path, body, token) => {
    const r = await fetch(C.url + path, { method: "POST", headers: { apikey: C.key, Authorization: "Bearer " + (token || C.key), "Content-Type": "application/json" }, body: JSON.stringify(body || {}) });
    const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {}
    if (!r.ok) throw new Error((j && (j.msg || j.message || j.error_description || j.error)) || "HTTP " + r.status);
    return j;
  };
  const keep = (j) => { const s = { access: j.access_token, refresh: j.refresh_token, exp: Date.now() + (j.expires_in || 3600) * 1000 - 60000, email: j.user && j.user.email }; save(s); return s; };
  async function token() {
    let s = load(); if (!s) return null;
    if (Date.now() > s.exp) { try { s = keep(await post("/auth/v1/token?grant_type=refresh_token", { refresh_token: s.refresh })); } catch (e) { save(null); return null; } }
    return s.access;
  }
  return {
    ok: !!(C.url && C.key),
    signedIn: () => !!load(),
    email: () => (load() || {}).email || "",
    signUp: async (email, password) => { const j = await post("/auth/v1/signup", { email, password }); if (j && j.access_token) { keep(j); return "in"; } return "confirm"; },
    signIn: async (email, password) => { keep(await post("/auth/v1/token?grant_type=password", { email, password })); },
    signOut: () => save(null),
    rpcPublic: (fn, args) => post("/rest/v1/rpc/" + fn, args || {}, null), // for functions the database lets anyone call (parent link)
    rpc: async (fn, args) => { const t = await token(); if (!t) throw new Error("not signed in"); return post("/rest/v1/rpc/" + fn, args || {}, t); },
  };
})();
