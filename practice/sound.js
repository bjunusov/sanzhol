// Санжол: short soft sounds made by the browser itself (no sound files). Two separate switches, both saved on the device:
//  * student practice: "sanzhol.sound" = "1" when the student turned it on (off at the start: a classroom stays quiet)
//  * the teacher's projector (live lesson, warm-up): on at the start; "sanzhol.mute" = "1" turns it off, the same switch as in the class games
(() => {
  let AC = null; const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  // [frequency, start, length, loudness]
  const S = {
    ok: [[660, 0, 0.16, 0.1], [880, 0.09, 0.26, 0.1]],
    soft: [[330, 0, 0.22, 0.06]], // wrong answer: one low quiet note, nothing mocking
    win: [[523, 0, 0.2, 0.1], [659, 0.12, 0.2, 0.1], [784, 0.24, 0.2, 0.1], [1047, 0.36, 0.5, 0.11]],
    badge: [[988, 0, 0.14, 0.08], [1319, 0.1, 0.4, 0.08]],
    join: [[587, 0, 0.12, 0.1], [784, 0.07, 0.18, 0.1]],
    tick: [[880, 0, 0.07, 0.1]],
    bell: [[1047, 0, 0.9, 0.16], [2094, 0, 0.6, 0.05], [1047, 0.45, 1.1, 0.14]],
    show: [[523, 0, 0.18, 0.12], [784, 0.12, 0.35, 0.12]],
    fan: [[523, 0, 0.2, 0.15], [659, 0.15, 0.2, 0.15], [784, 0.3, 0.2, 0.15], [1047, 0.45, 0.3, 0.16], [784, 0.7, 0.2, 0.14], [1047, 0.86, 0.8, 0.17]],
  };
  const beep = ([f, at, len, v]) => { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + 0.01 + at; o.type = "triangle"; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + len + 0.02); };
  function sound(name, wait = 0) {
    try {
      AC ||= new (window.AudioContext || window.webkitAudioContext)(); const t = Date.now(), go = () => S[name].forEach(([f, at, len, v]) => beep([f, at + wait, len, v]));
      if (AC.state === "running") go(); else AC.resume().then(() => { if (Date.now() - t < 500) go(); }).catch(() => {}); // the browser allows sound only after a tap; late sounds are dropped, not played in a heap
      api.last = name; api.n++;
    } catch (e) {}
  }
  const api = {
    n: 0, last: "",
    on: () => get("sanzhol.sound") === "1", loud: () => get("sanzhol.mute") !== "1",
    student: (name, wait) => { if (api.on()) sound(name, wait); },
    hall: (name) => { if (api.loud()) sound(name); },
    // a switch button: hall = true for the projector
    bind(b, hall) {
      const is = hall ? api.loud : api.on, draw = () => { b.textContent = is() ? "🔊" : "🔇"; b.title = is() ? "Дыбысты өшіру" : "Дыбысты қосу"; b.setAttribute("aria-label", b.title); b.setAttribute("aria-pressed", is()); };
      b.type = "button"; b.onclick = () => { hall ? put("sanzhol.mute", is() ? "1" : "0") : put("sanzhol.sound", is() ? "0" : "1"); draw(); if (is()) sound("ok"); }; draw();
    },
  };
  window.SZSound = api;
})();
