// Санжол live rooms: tiny client for the Supabase REST API (no library, polling every second or so).
window.LiveAPI = (() => {
  const C = window.SANZHOL_CLOUD || {};
  const H = { apikey: C.key, Authorization: "Bearer " + C.key, "Content-Type": "application/json" };
  const rpc = async (fn, args) => {
    const r = await fetch(C.url + "/rest/v1/rpc/" + fn, { method: "POST", headers: H, body: JSON.stringify(args || {}) });
    const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {}
    if (!r.ok) throw new Error((j && (j.message || j.hint)) || "HTTP " + r.status);
    return j;
  };
  const get = async (path) => {
    const r = await fetch(C.url + "/rest/v1/" + path, { headers: H, cache: "no-store" });
    if (!r.ok) throw new Error("HTTP " + r.status);
    return r.json();
  };
  return {
    ok: !!(C.url && C.key),
    create: () => rpc("live_create"),
    setState: (pin, key, state) => rpc("live_set_state", { p_pin: pin, p_key: key, p_state: state }),
    join: (pin, name, team) => rpc("live_join", { p_pin: pin, p_name: name, p_team: team || null }),
    answer: (pin, id, token, qidx, choice, ms) => rpc("live_answer", { p_pin: pin, p_player: id, p_token: token, p_qidx: qidx, p_choice: choice, p_ms: ms }),
    setScores: (pin, key, scores) => rpc("live_set_scores", { p_pin: pin, p_key: key, p_scores: scores }),
    claim: (k) => rpc("live_claim", { p_key: k }),
    check: (k) => rpc("live_check", { p_key: k }),
    save: (k, group, q, skills, rows) => rpc("live_save", { p_key: k, p_group: group, p_questions: q, p_skills: skills, p_rows: rows }),
    read: (k) => rpc("live_read", { p_key: k }),
    tkey: () => localStorage.getItem("sanzhol.tkey") || "",
    setTkey: (k) => localStorage.setItem("sanzhol.tkey", k),
    // reading goes through safe functions (021); the old table reads are only a fallback until that SQL is run
    room: async (pin) => { try { return await rpc("live_room", { p_pin: pin }); } catch (e) { return (await get("live_rooms?select=state,updated_at&pin=eq." + encodeURIComponent(pin)))[0] || null; } },
    players: async (pin) => { try { return await rpc("live_players_of", { p_pin: pin }); } catch (e) { return get("live_players?select=id,name,score&pin=eq." + encodeURIComponent(pin) + "&order=score.desc,joined_at.asc"); } },
    answers: async (pin, qidx) => { try { return await rpc("live_answers_of", { p_pin: pin, p_qidx: qidx }); } catch (e) { return get("live_answers?select=player_id,choice,ms&pin=eq." + encodeURIComponent(pin) + "&qidx=eq." + qidx); } },
    del: (k, id) => rpc("live_delete", { p_key: k, p_id: id || null }),
  };
})();
