// Санжол accounts: tiny Supabase Auth + RPC client (no library). Session is kept in localStorage.
window.AuthAPI = (() => {
  const C = window.SANZHOL_CLOUD || {};
  const KEY = "sanzhol.sess";
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } };
  const save = (s) => { if (s) localStorage.setItem(KEY, JSON.stringify(s)); else localStorage.removeItem(KEY); };
  const post = async (path, body, token) => {
    const b = JSON.stringify(body || {}), r = await fetch(C.url + path, { method: "POST", keepalive: b.length < 20000, headers: { apikey: C.key, Authorization: "Bearer " + (token || C.key), "Content-Type": "application/json" }, body: b }); // keepalive: a report still arrives when the page is being closed
    const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {}
    if (!r.ok) throw Object.assign(new Error((j && (j.msg || j.message || j.error_description || j.error)) || "HTTP " + r.status), { status: r.status });
    return j;
  };
  let renewing = null; // several calls at once share one renewal
  const keep = (j) => { const s = { access: j.access_token, refresh: j.refresh_token, exp: Date.now() + (j.expires_in || 3600) * 1000 - 60000, email: j.user && j.user.email }; save(s); return s; };
  async function token() {
    let s = load(); if (!s) return null;
    if (Date.now() > s.exp) {
      try { s = await (renewing ||= post("/auth/v1/token?grant_type=refresh_token", { refresh_token: s.refresh }).then(keep).finally(() => (renewing = null))); }
      catch (e) { if (e.status >= 400 && e.status < 500 && e.status !== 429) { const n = load(); if (n && n.refresh !== s.refresh) return n.access; save(null); return null; } throw e; } // no internet or a busy server is no reason to sign anybody out; another tab may have renewed it
    }
    return s.access;
  }
  return {
    ok: !!(C.url && C.key),
    signedIn: () => !!load(),
    expired: (e) => /not signed in|JWT/i.test(e.message) || e.status === 401, // the session is really over (not just "no internet")
    offline: (e) => !e.status && (e instanceof TypeError || /fetch|network|load failed/i.test(e.message)),
    // any error in plain Kazakh words: people never see the English text of the service
    why: (e) => {
      const m = String((e && e.message) || ""), has = (r) => r.test(m);
      if (window.AuthAPI.offline(e)) return "Интернет байланысы жоқ. Интернетті тексеріп, қайталап көріңіз.";
      if (e.status === 429 || has(/rate limit|too many|seconds/i)) return "Тым жиі басылды. Бірнеше минуттан кейін қайталаңыз.";
      if (has(/invalid login/i)) return "E-mail немесе құпиясөз дұрыс емес.";
      if (has(/not confirmed/i)) return "Алдымен поштаңызға келген хаттағы сілтемені басыңыз, содан кейін кіріңіз.";
      if (has(/already/i)) return "Бұл e-mail бұрын тіркелген. «Кіру» батырмасын басыңыз.";
      if (has(/password/i)) return has(/same|different/i) ? "Жаңа құпиясөз ескісінен өзгеше болуы керек." : "Құпиясөз тым қарапайым. Кемінде 8 таңба жазыңыз: әріптер мен сандар.";
      if (has(/email/i)) return "E-mail дұрыс жазылмаған. Тексеріп, қайта жазыңыз.";
      if (has(/not signed in|JWT/i) || e.status === 401) return "Кіру уақыты аяқталды. Қайта кіріңіз.";
      if (has(/function|schema cache/i)) return "Бұл бөлім әлі іске қосылмаған. Сайт иесіне айтыңыз.";
      if (has(/not allowed|not a /i)) return "Бұл аккаунтқа бұл бөлім ашық емес.";
      return has(/[а-яәіңғүұқөһ]/i) ? m : "Бірдеңе дұрыс болмады. Қайталап көріңіз.";
    },
    email: () => (load() || {}).email || "",
    signUp: async (email, password) => { const j = await post("/auth/v1/signup", { email, password }); if (j && j.access_token) { keep(j); return "in"; } return "confirm"; },
    signIn: async (email, password) => { keep(await post("/auth/v1/token?grant_type=password", { email, password })); },
    signOut: () => save(null),
    // sign in with Google: Supabase does the OAuth dance and returns to auth-callback.html with #access_token=... (needs the Google provider switched on in Supabase)
    google: (next) => {
      try { sessionStorage.setItem("sz.after", next || "account.html"); } catch (e) {}
      location.href = C.url + "/auth/v1/authorize?provider=google&redirect_to=" + encodeURIComponent(new URL("auth-callback.html", location.href).href);
    },
    // take the session out of a #access_token=... address (Google sign-in) and keep it
    adopt: async (hash) => {
      const q = new URLSearchParams(String(hash || "").replace(/^#/, ""));
      if (q.get("error_description")) throw new Error(q.get("error_description").replace(/\+/g, " "));
      const at = q.get("access_token"); if (!at) throw new Error("Кіру сілтемесі ескірген немесе толық емес. Қайтадан кіріп көріңіз.");
      let email = ""; try { const u = await (await fetch(C.url + "/auth/v1/user", { headers: { apikey: C.key, Authorization: "Bearer " + at } })).json(); email = u.email || ""; } catch (e) {}
      keep({ access_token: at, refresh_token: q.get("refresh_token"), expires_in: +q.get("expires_in") || 3600, user: { email } });
      return true;
    },
    // password reset by e-mail: Supabase mails a link that lands on the site with #access_token=...&type=recovery (see reset.html)
    recover: (email, redirectTo) => post("/auth/v1/recover" + (redirectTo ? "?redirect_to=" + encodeURIComponent(redirectTo) : ""), { email }, null),
    // set a new password: with the signed-in session, or with the one-time recovery token from the e-mail link
    setPassword: async (pw, recovery) => {
      const t = recovery ? recovery.access_token : await token(); if (!t) throw new Error("not signed in");
      const r = await fetch(C.url + "/auth/v1/user", { method: "PUT", headers: { apikey: C.key, Authorization: "Bearer " + t, "Content-Type": "application/json" }, body: JSON.stringify({ password: pw }) });
      const x = await r.text(); let j = null; try { j = x ? JSON.parse(x) : null; } catch (e) {}
      if (!r.ok) throw new Error((j && (j.msg || j.message || j.error_description || j.error)) || "HTTP " + r.status);
      if (recovery) keep({ access_token: recovery.access_token, refresh_token: recovery.refresh_token, expires_in: +recovery.expires_in || 3600, user: j });
      return true;
    },
    rpcPublic: (fn, args) => post("/rest/v1/rpc/" + fn, args || {}, null), // for functions the database lets anyone call (parent link)
    rpc: async (fn, args) => { const t = await token(); if (!t) throw new Error("not signed in"); return post("/rest/v1/rpc/" + fn, args || {}, t); },
  };
})();
(() => {
  // report pages with a "Дерек көзі" list: a signed-in teacher without loaded codes starts with the cloud; the choice is remembered for all of them
  try {
    const s = document.getElementById("src"); if (s && s.querySelector('option[value="cloud"]')) {
      const has = JSON.parse(localStorage.getItem("sanzhol.practice") || "[]").length > 0, was = localStorage.getItem("sanzhol.src");
      if (AuthAPI.ok && AuthAPI.signedIn()) s.value = was === "cloud" || !has ? "cloud" : "local";
      s.addEventListener("change", () => { try { localStorage.setItem("sanzhol.src", s.value); } catch (e) {} });
    }
  } catch (e) {}
})();
