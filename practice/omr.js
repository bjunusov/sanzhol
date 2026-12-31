// Санжол answer sheets: own printable bubble sheet + reader for phone photos (no ZipGrade needed).
// Sheet is A4, all positions in millimetres. The reader finds four black squares, maps the page with a
// perspective transform and measures how dark each bubble is.
(function () {
  const LET = "ABCDE", M = [[14, 14], [196, 14], [14, 283], [196, 283]], MS = 12; // marker centres and size
  const COLS = 3, ROWS = 25, X0 = [22, 78, 134], Y0 = 84, PITCH = 7.2, BX = 10, BP = 8, BR = 2.3;
  const ID_X = 124, ID_Y = [54, 64], ID_P = 6.6;
  const MAXQ = COLS * ROWS;

  function layout(n) {
    const q = [];
    for (let i = 0; i < n; i++) {
      const c = Math.floor(i / ROWS), r = i % ROWS, y = Y0 + r * PITCH;
      q.push({ n: i + 1, lx: X0[c] + 6, y, b: [0, 1, 2, 3, 4].map((k) => [X0[c] + BX + k * BP, y]) });
    }
    const id = ID_Y.map((y) => Array.from({ length: 10 }, (_, k) => [ID_X + k * ID_P, y]));
    return { q, id };
  }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // opts: {title, n, name, group, idNum (pre-filled number 1-99), fill: {i: k} (test only)}
  function sheetSVG(o) {
    const L = layout(o.n), s = [];
    M.forEach(([x, y]) => s.push(`<rect x="${x - MS / 2}" y="${y - MS / 2}" width="${MS}" height="${MS}" fill="#000"/>`));
    s.push(`<text x="22" y="26" font-size="6" font-weight="700">Санжол · жауап парағы</text>`);
    const tl = [""]; for (const w of String(o.title || "").split(/\s+/)) { if ((tl[tl.length - 1] + " " + w).length > 78 && tl[tl.length - 1]) tl.push(w); else tl[tl.length - 1] = (tl[tl.length - 1] + " " + w).trim(); } // a long name goes on two lines, not off the page
    tl.slice(0, 2).forEach((x, i) => s.push(`<text x="22" y="${(tl.length > 1 ? 32 : 34) + i * 4.8}" font-size="4">${esc(x)}${i && tl.length > 2 ? "…" : ""}</text>`));
    s.push(`<text x="22" y="46" font-size="4.2">Аты-жөні: ${o.name ? `<tspan font-weight="700">${esc(o.name)}</tspan>` : "______________________________"}</text>`);
    s.push(`<text x="22" y="56" font-size="4.2">Тобы: ${o.group ? esc(o.group) : "__________"}   Күні: ____________</text>`);
    s.push(`<text x="22" y="73" font-size="3" fill="#555">Қарындашпен немесе қара қаламмен дөңгелекті толық бояңыз. Бір сұраққа бір жауап.</text>`);
    s.push(`<text x="${ID_X}" y="45" font-size="3" fill="#555">Оқушы нөмірі (мұғалім толтырады)</text>`);
    const idd = o.idNum ? [Math.floor(o.idNum / 10), o.idNum % 10] : null;
    L.id.forEach((row, ri) => row.forEach(([x, y], k) => {
      s.push(`<circle cx="${x}" cy="${y}" r="${BR}" fill="${idd && idd[ri] === k ? "#000" : "none"}" stroke="#000" stroke-width=".35"/>`);
      if (ri === 0) s.push(`<text x="${x}" y="${y - 3.6}" font-size="2.6" text-anchor="middle" fill="#555">${k}</text>`);
    }));
    for (let c = 0; c < COLS && c * ROWS < o.n; c++) LET.split("").forEach((l, k) => s.push(`<text x="${X0[c] + BX + k * BP}" y="${Y0 - 6}" font-size="3.4" text-anchor="middle" font-weight="700">${l}</text>`));
    L.q.forEach((q, i) => {
      if (Math.floor((i % ROWS) / 5) % 2 === 0) s.push(`<rect x="${q.lx - 7}" y="${q.y - 3.4}" width="${BX + 4 * BP + 9}" height="${PITCH}" fill="#f1f3f6"/>`);
    });
    L.q.forEach((q, i) => {
      s.push(`<text x="${q.lx}" y="${q.y + 1.3}" font-size="3.6" text-anchor="end">${q.n}</text>`);
      q.b.forEach(([x, y], k) => s.push(`<circle cx="${x}" cy="${y}" r="${BR}" fill="${o.fill && o.fill[i] === k ? "#222" : "#fff"}" stroke="#000" stroke-width=".35"/>`));
    });
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 297" width="210mm" height="297mm" font-family="Arial,Helvetica,sans-serif">${s.join("")}</svg>`;
  }

  // ---------- reader ----------
  function solve(A, b) { // gaussian elimination, 8x8
    const n = b.length; A = A.map((r, i) => [...r, b[i]]);
    for (let i = 0; i < n; i++) {
      let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
      [A[i], A[p]] = [A[p], A[i]];
      for (let r = i + 1; r < n; r++) { const f = A[r][i] / A[i][i]; for (let c = i; c <= n; c++) A[r][c] -= f * A[i][c]; }
    }
    const x = Array(n).fill(0);
    for (let i = n - 1; i >= 0; i--) { let t = A[i][n]; for (let c = i + 1; c < n; c++) t -= A[i][c] * x[c]; x[i] = t / A[i][i]; }
    return x;
  }
  function homography(src, dst) {
    const A = [], b = [];
    src.forEach(([x, y], i) => { const [u, v] = dst[i]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u); A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v); });
    const h = solve(A, b);
    return (x, y) => { const w = h[6] * x + h[7] * y + 1; return [(h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w]; };
  }

  async function toGray(file, maxSide = 1500) {
    const bmp = await createImageBitmap(file), k = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
    const W = Math.round(bmp.width * k), H = Math.round(bmp.height * k), cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const ctx = cv.getContext("2d", { willReadFrequently: true }); ctx.drawImage(bmp, 0, 0, W, H);
    const d = ctx.getImageData(0, 0, W, H).data, g = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) g[i] = 0.299 * d[4 * i] + 0.587 * d[4 * i + 1] + 0.114 * d[4 * i + 2];
    return { g, W, H, cv };
  }

  function findMarkers(g, W, H) {
    const I = new Float64Array((W + 1) * (H + 1));
    for (let y = 0; y < H; y++) { let row = 0; for (let x = 0; x < W; x++) { row += g[y * W + x]; I[(y + 1) * (W + 1) + x + 1] = I[y * (W + 1) + x + 1] + row; } }
    const R = Math.max(20, Math.round(W / 24)), dark = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) {
      const y0 = Math.max(0, y - R), y1 = Math.min(H, y + R + 1);
      for (let x = 0; x < W; x++) {
        const x0 = Math.max(0, x - R), x1 = Math.min(W, x + R + 1), a = (y1 - y0) * (x1 - x0);
        const m = (I[y1 * (W + 1) + x1] - I[y0 * (W + 1) + x1] - I[y1 * (W + 1) + x0] + I[y0 * (W + 1) + x0]) / a;
        dark[y * W + x] = g[y * W + x] < m * 0.62 && g[y * W + x] < 140 ? 1 : 0;
      }
    }
    const seen = new Uint8Array(W * H), st = new Int32Array(W * H), cand = [];
    for (let s = 0; s < W * H; s++) {
      if (!dark[s] || seen[s]) continue;
      let sp = 0, minx = W, maxx = 0, miny = H, maxy = 0, area = 0; st[sp++] = s; seen[s] = 1;
      while (sp) {
        const p = st[--sp], x = p % W, y = (p / W) | 0; area++;
        if (x < minx) minx = x; if (x > maxx) maxx = x; if (y < miny) miny = y; if (y > maxy) maxy = y;
        if (x > 0 && dark[p - 1] && !seen[p - 1]) { seen[p - 1] = 1; st[sp++] = p - 1; }
        if (x < W - 1 && dark[p + 1] && !seen[p + 1]) { seen[p + 1] = 1; st[sp++] = p + 1; }
        if (y > 0 && dark[p - W] && !seen[p - W]) { seen[p - W] = 1; st[sp++] = p - W; }
        if (y < H - 1 && dark[p + W] && !seen[p + W]) { seen[p + W] = 1; st[sp++] = p + W; }
      }
      const w = maxx - minx + 1, h = maxy - miny + 1, asp = w / h;
      if (w > 0.02 * W && w < 0.15 * W && asp > 0.65 && asp < 1.5 && area / (w * h) > 0.84) cand.push({ x: (minx + maxx) / 2, y: (miny + maxy) / 2, area });
    }
    // one per quadrant: top-left, top-right, bottom-left, bottom-right (markers are the corner-most big squares)
    const best = [0, 1, 2, 3].map((qd) => {
      const right = qd % 2, bottom = qd > 1;
      const c = cand.filter((p) => (p.x > W / 2) === !!right && (p.y > H / 2) === bottom);
      c.sort((a, b) => Math.hypot(a.x - (right ? W : 0), a.y - (bottom ? H : 0)) - Math.hypot(b.x - (right ? W : 0), b.y - (bottom ? H : 0)));
      return c[0];
    });
    return best.every(Boolean) ? best.map((p) => [p.x, p.y]) : null;
  }

  function sample(g, W, H, map, cx, cy, rad) { // mean grey in a disc (sheet mm -> pixels)
    let s = 0, n = 0;
    for (let a = -rad; a <= rad + 1e-6; a += rad / 2) for (let b = -rad; b <= rad + 1e-6; b += rad / 2) {
      if (a * a + b * b > rad * rad) continue;
      const [u, v] = map(cx + a, cy + b), x = Math.round(u), y = Math.round(v);
      if (x < 0 || y < 0 || x >= W || y >= H) continue; s += g[y * W + x]; n++;
    }
    return n ? s / n : 255;
  }
  function paperAt(g, W, H, map, cx, cy) {
    const v = []; for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4; v.push(sample(g, W, H, map, cx + 3.7 * Math.cos(a), cy + 3.7 * Math.sin(a), 0.4)); }
    v.sort((a, b) => a - b); return Math.max(60, v[v.length >> 1]);
  }
  const score = (g, W, H, map, [x, y]) => Math.max(0, 1 - sample(g, W, H, map, x, y, 1.5) / paperAt(g, W, H, map, x, y));
  const THR = 0.27;

  // returns {ok, error, answers:[letter|""|"*"], idNum, map, W, H, cv}
  async function readSheet(file, n) {
    const im = await toGray(file), { g, W, H, cv } = im, mk = findMarkers(g, W, H);
    if (!mk) return { ok: false, error: "Беттің төрт бұрышындағы қара шаршылар табылмады. Парақты толық, жарықта және тегіс түсіріңіз.", cv };
    // the photo may be sideways or upside down (the four squares look the same): the right way up is where the printed circles really are
    const L = layout(n), P = [[0, 1, 2, 3], [1, 3, 0, 2], [3, 2, 1, 0], [2, 0, 3, 1]].map((o) => homography(M, o.map((i) => mk[i]))), rings = [...L.id.flat(), ...L.q.flatMap((q) => q.b).filter((_, i) => i % 3 === 0)];
    const fit = P.map((m) => rings.filter(([x, y]) => { const r = []; for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 6; r.push(sample(g, W, H, m, x + BR * Math.cos(a), y + BR * Math.sin(a), 0.2)); } r.sort((a, b) => a - b); return r[8] < 0.9 * paperAt(g, W, H, m, x, y); }).length / rings.length), top = fit.indexOf(Math.max(...fit));
    if (fit[top] < 0.35) return { ok: false, error: "Жауап дөңгелектері табылмады. Дәл осы тесттің парағы екенін тексеріп, жарықта, анық қылып қайта түсіріңіз.", cv };
    const map = P[top], answers = [], scores = [];
    for (const q of L.q) {
      const sc = q.b.map((p) => score(g, W, H, map, p)), idx = sc.map((v, i) => i).sort((a, b) => sc[b] - sc[a]);
      scores.push(sc);
      if (sc[idx[0]] < THR) answers.push("");
      else if (sc[idx[1]] >= THR && sc[idx[1]] >= 0.75 * sc[idx[0]]) answers.push("*");
      else answers.push(LET[idx[0]]);
    }
    const dig = L.id.map((row) => { const sc = row.map((p) => score(g, W, H, map, p)), m = Math.max(...sc); return m >= THR ? sc.indexOf(m) : -1; });
    const idNum = dig[0] >= 0 && dig[1] >= 0 ? dig[0] * 10 + dig[1] : 0;
    return { ok: true, answers, scores, idNum, map, W, H, cv, layout: L, turn: top, fit };
  }

  // draw rings on the photo: green = read answer, orange = unclear
  function overlay(res, out = 520) {
    const k = out / res.W, c = document.createElement("canvas"); c.width = out; c.height = Math.round(res.H * k);
    const x = c.getContext("2d"); x.drawImage(res.cv, 0, 0, c.width, c.height); x.lineWidth = 2;
    res.layout.q.forEach((q, i) => { const a = res.answers[i]; if (!a) return;
      if (a === "*") { x.strokeStyle = "#f39c12"; q.b.forEach((p) => { const [u, v] = res.map(p[0], p[1]); x.beginPath(); x.arc(u * k, v * k, 6, 0, 7); x.stroke(); }); }
      else { x.strokeStyle = "#27ae60"; const p = q.b[LET.indexOf(a)], [u, v] = res.map(p[0], p[1]); x.beginPath(); x.arc(u * k, v * k, 6, 0, 7); x.stroke(); } });
    return c;
  }
  window.SanzholOMR = { sheetSVG, readSheet, overlay, layout, MAXQ, LET };
})();
