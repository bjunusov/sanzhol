// Санжол pictures. A variant's "figure" is a description (never HTML or SVG): resolve() fills in the
// generator's numbers and checks it, svg() draws it. Format: content/SKILL-FORMAT.md.
// svg() may receive data from a test link, so every number is re-checked and every text is escaped.
// Works in the browser and in Node (used by tools/check-skills.js).
(function (root) {
  // ---------- description format: what each field may hold ----------
  // num = number or formula, str = text with {vars}, bool = true/false or formula, pt = [x,y], a "!" marks required
  const PT = { x: "num!", y: "num!", label: "str", open: "bool" };
  const SCHEMA = {
    numberline: { from: "num!", to: "num!", step: "num", numbers: "nums", points: [{ x: "num!", label: "str", open: "bool" }], intervals: [{ from: "num", to: "num", fromOpen: "bool", toOpen: "bool" }] },
    plane: {
      x: "pt!", y: "pt!", step: "num", xStep: "num", yStep: "num", grid: "bool", xName: "str", yName: "str", points: [PT],
      segments: [{ from: "pt!", to: "pt!", label: "str", dashed: "bool" }], lines: [{ through: "pts!", label: "str", dashed: "bool" }],
      polygons: [{ points: "pts!", labels: "strs", fill: "bool" }], graphs: [{ points: "pts!", label: "str", dashed: "bool" }],
    },
    shape: {
      items: [{
        polygon: { points: "pts!", vertices: "strs", sides: "strs", fill: "bool", dashed: "bool" },
        segment: { from: "pt!", to: "pt", angle: "num", length: "num", label: "str", ends: "strs", dashed: "bool" },
        line: { through: "pt!", angle: "num!", length: "num!", ends: "strs", dashed: "bool" },
        ray: { from: "pt!", angle: "num!", length: "num!", label: "str", dashed: "bool" },
        angle: { at: "pt!", from: "num!", to: "num!", label: "str", right: "bool", size: "num", fill: "bool" },
        circle: { center: "pt!", r: "num!", label: "str", fill: "bool", dashed: "bool" },
        sector: { center: "pt!", r: "num!", from: "num!", to: "num!", label: "str", fill: "bool" },
        ring: { center: "pt!", r: "num!", R: "num!", fill: "bool" },
        point: { at: "pt!", label: "str", dir: "num" },
        text: { at: "pt!", text: "str!" },
      }],
    },
    bar: { bars: [{ label: "str!", value: "num!", text: "str" }], yStep: "num", yName: "str", values: "bool" },
    pie: { slices: [{ label: "str!", value: "num!", text: "str" }], show: "str" },
  };
  const ALT = { numberline: "Сандық түзу", plane: "Координаталық жазықтық", shape: "Геометриялық сызба", bar: "Бағанды диаграмма", pie: "Дөңгелек диаграмма" };

  const bad = (m) => { throw new Error("figure: " + m); };
  const isObj = (x) => x && typeof x === "object" && !Array.isArray(x);
  const finite = (x, at) => (typeof x === "number" && Number.isFinite(x) && Math.abs(x) <= 1e9 ? x : bad(at + " is not a number (" + x + ")"));

  // walk the description; `get` turns a written value into a real one (formulas and {vars}), or checks a resolved one
  function walk(spec, get) {
    if (!isObj(spec) || !Object.prototype.hasOwnProperty.call(SCHEMA, spec.type)) bad("unknown type " + (spec && spec.type));
    const obj = (o, shape, at, extra) => {
      if (!isObj(o)) bad(at + " must be an object");
      const out = {};
      for (const k of Object.keys(o)) if (!Object.prototype.hasOwnProperty.call(shape, k) && !extra.includes(k)) bad("unknown field " + at + "." + k);
      for (const [k, kind] of Object.entries(shape)) {
        if (o[k] === undefined || o[k] === null) { if (typeof kind === "string" && kind.endsWith("!")) bad(at + "." + k + " is missing"); continue; }
        if (Array.isArray(kind)) {
          if (!Array.isArray(o[k]) || o[k].length > 40) bad(at + "." + k + " must be a list (40 at most)");
          out[k] = o[k].map((item, i) => {
            const here = at + "." + k + "[" + i + "]";
            if (spec.type !== "shape") return obj(item, kind[0], here, []);
            const s = isObj(item) && Object.prototype.hasOwnProperty.call(kind[0], item.kind) ? kind[0][item.kind] : bad(here + ": unknown kind " + (item && item.kind));
            return { kind: item.kind, ...obj(item, s, here, ["kind"]) };
          });
        } else out[k] = value(o[k], kind.replace("!", ""), at + "." + k);
      }
      return out;
    };
    const num = (x, at) => finite(get.num(x), at);
    const text = (x, at) => {
      const s = String(get.str(x));
      if (s.length > 40 || /[{}]|NaN|undefined|Infinity/.test(s)) bad(at + " has a broken or too long text: " + s);
      return s;
    };
    const list = (x, at) => { const a = get.list(x); return Array.isArray(a) && a.length <= 80 ? a : bad(at + " must be a list"); };
    const pt = (x, at) => { const a = list(x, at); return a.length === 2 ? [num(a[0], at), num(a[1], at)] : bad(at + " must be [x, y]"); };
    const value = (x, kind, at) =>
      kind === "num" ? num(x, at) : kind === "str" ? text(x, at) : kind === "bool" ? !!get.bool(x)
        : kind === "pt" ? pt(x, at) : kind === "pts" ? list(x, at).map((p) => pt(p, at)) : kind === "nums" ? list(x, at).map((n) => num(n, at))
          : list(x, at).map((s) => text(s, at));
    return { type: spec.type, ...obj(spec, { ...SCHEMA[spec.type], alt: "str" }, spec.type, ["type"]) };
  }

  // written description + the question's numbers -> plain data, checked by drawing it once
  function resolve(spec, vars, evalExpr, fill) {
    const ev = (x) => (typeof x === "string" ? evalExpr(x, vars) : x);
    const out = walk(spec, { num: ev, bool: ev, list: ev, str: (s) => fill(s, vars) });
    draw(out);
    return out;
  }

  // ---------- drawing helpers ----------
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const r1 = (x) => Math.round(x * 10) / 10;
  const clean = (x) => Math.round(x * 1e6) / 1e6;
  const show = (x) => String(Math.round(x * 10000) / 10000).replace(".", ",").replace("-", "−");
  const line = (x1, y1, x2, y2, cls) => `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" class="${cls}"/>`;
  const dot = (x, y, open, r) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r || 4.5}" class="${open ? "fo" : "fd"}"/>`;
  const poly = (pts, cls, tag) => `<${tag || "polygon"} points="${pts.map((p) => r1(p[0]) + "," + r1(p[1])).join(" ")}" class="${cls}"/>`;
  const path = (d, cls) => `<path d="${d}" class="${cls}"/>`;
  const rad = (deg) => (deg * Math.PI) / 180;
  const head = (x, y, ang, cls) => poly([[x, y], [x - 9 * Math.cos(ang - 0.42), y - 9 * Math.sin(ang - 0.42)], [x - 9 * Math.cos(ang + 0.42), y - 9 * Math.sin(ang + 0.42)]], cls || "fa");
  const textW = (s) => String(s).replace(/\((\d+)\/(\d+)\)/g, (m, n, d) => (n.length > d.length ? n : d)).length * 7.4;
  // text centred on x (anchor "start"/"end" also possible); (3/4) and 2(1/3) are drawn stacked
  function label(x, y, s, cls, anchor) {
    s = String(s).replace(/(^|[\s(=])-(?=[\d(])/g, "$1−").replace(/^-(?=[\d(a-zA-Z])/, "−");
    if (!s) return "";
    const tx = (x0, y0, t, a) => `<text x="${r1(x0)}" y="${r1(y0)}" text-anchor="${a}" dominant-baseline="central" class="${cls || ""}">${esc(t)}</text>`;
    if (!/\(\d+\/\d+\)/.test(s)) return tx(x, y, s, anchor || "middle");
    const parts = s.split(/\((\d+\/\d+)\)/), widths = parts.map((p, i) => (i % 2 ? Math.max(...p.split("/").map((v) => v.length)) * 7.4 + 4 : p.length * 7.4));
    const total = widths.reduce((a, b) => a + b, 0);
    let cx = x - (anchor === "start" ? 0 : anchor === "end" ? total : total / 2);
    return parts.map((p, i) => {
      const w = widths[i], at = cx; cx += w;
      if (!(i % 2)) return p ? tx(at + w, y, p, "end") : "";
      const [n, d] = p.split("/");
      return tx(at + w / 2, y - 8, n, "middle") + line(at + 1, y, at + w - 1, y, "bar") + tx(at + w / 2, y + 9, d, "middle");
    }).join("");
  }

  // ---------- the picture types: each returns { w, h, body } ----------
  function numberline(f) {
    const { from, to } = f, step = f.step || 1, n = (to - from) / step;
    if (!(to > from) || !(step > 0) || n > 60 || Math.abs(n - Math.round(n)) > 1e-6) bad("numberline needs from < to, and (to - from) a whole number of steps (60 at most)");
    const W = 320, L = 20, R = 296, X = (v) => L + ((v - from) / (to - from)) * (R - L);
    const inside = (v) => (v >= from - 1e-9 && v <= to + 1e-9 ? v : bad("numberline: " + v + " is outside " + from + ".." + to));
    const points = (f.points || []).map((p) => ({ ...p, x: inside(p.x) })).sort((a, b) => a.x - b.x);
    let lastEnd = -99, level = 0, top = 0;
    const placed = points.map((p) => {
      if (!p.label) return p;
      const x = X(p.x), w = textW(p.label);
      level = x - w / 2 < lastEnd + 4 ? (level + 1) % 3 : 0; lastEnd = x + w / 2; top = Math.max(top, level);
      return { ...p, level };
    });
    const stacked = points.some((p) => /\(\d+\/\d+\)/.test(p.label || "")), rowH = stacked ? 34 : 17;
    const y = 22 + (stacked ? 16 : 0) + top * rowH;
    let b = "";
    for (const it of f.intervals || []) {
      const a = it.from === undefined ? null : inside(it.from), c = it.to === undefined ? null : inside(it.to);
      if (a === null && c === null) bad("numberline interval needs from or to");
      if (a !== null && c !== null && !(c > a)) bad("numberline interval needs from < to");
      const x1 = a === null ? L - 12 : X(a), x2 = c === null ? R + 8 : X(c);
      b += `<rect x="${r1(x1)}" y="${y - 11}" width="${r1(x2 - x1)}" height="11" class="shade"/>` + line(x1, y, x2, y, "band");
      if (a !== null) b += line(x1, y - 11, x1, y, "band thin");
      if (c !== null) b += line(x2, y - 11, x2, y, "band thin");
    }
    b = line(6, y, W - 8, y, "ax") + head(W - 4, y, 0) + b;
    const given = f.numbers;
    let every = 1, zero = from <= 0 && to >= 0 ? Math.round(-from / step) : 0;
    const widest = Math.max(...[from, to].map((v) => textW(show(v))), 8) + 6, gap = (R - L) / Math.round(n);
    every = Math.max(1, Math.ceil(widest / gap));
    for (let i = 0; i <= Math.round(n); i++) {
      const v = clean(from + i * step);
      b += line(X(v), y - 4, X(v), y + 4, "ax thin");
      if (!given && (i - zero) % every === 0) b += label(X(v), y + 17, show(v), "num");
    }
    for (const v of given || []) b += line(X(inside(v)), y - 6, X(v), y + 6, "ax") + label(X(v), y + 17, show(v), "num");
    for (const it of f.intervals || []) {
      if (it.from !== undefined) b += dot(X(it.from), y, it.fromOpen);
      if (it.to !== undefined) b += dot(X(it.to), y, it.toOpen);
    }
    for (const p of placed) b += dot(X(p.x), y, p.open) + (p.label ? label(X(p.x), y - (stacked ? 24 : 15) - p.level * rowH, p.label, "name") : "");
    return { w: W, h: y + 30, body: b };
  }

  function plane(f) {
    const [x0, x1] = f.x, [y0, y1] = f.y, sx = f.xStep || f.step || 1, sy = f.yStep || f.step || 1;
    const nx = (x1 - x0) / sx, ny = (y1 - y0) / sy, whole = (v) => Math.abs(v - Math.round(v)) < 1e-6;
    if (!(nx >= 1 && ny >= 1 && sx > 0 && sy > 0) || nx > 40 || ny > 40 || !whole(nx) || !whole(ny)) bad("plane: x and y are [min, max], a whole number of steps, 40 cells at most");
    const c = Math.min(270 / nx, 290 / ny, 40), pw = nx * c, ph = ny * c, T = 20,
      // the left margin grows so that long numbers on the y axis are not cut off
      L = Math.max(28, Math.max(textW(show(y0)), textW(show(y1))) + 10 - ((Math.min(Math.max(0, x0), x1) - x0) / sx) * c), W = Math.max(pw + L + 30, 150), H = ph + T + 26;
    const X = (v) => L + ((v - x0) / sx) * c, Y = (v) => T + ((y1 - v) / sy) * c;
    const check = (p) => (p[0] >= x0 - 1e-9 && p[0] <= x1 + 1e-9 && p[1] >= y0 - 1e-9 && p[1] <= y1 + 1e-9 ? p : bad("plane: point (" + p + ") is outside the grid"));
    const P = (p) => [X(p[0]), Y(p[1])];
    const ax = X(Math.min(Math.max(0, x0), x1)), ay = Y(Math.min(Math.max(0, y0), y1));
    let b = "", nums = ""; // nums: x-axis numbers, drawn over the curves so that no number is crossed out
    if (f.grid !== false) {
      for (let i = 0; i <= Math.round(nx); i++) b += line(L + i * c, T, L + i * c, T + ph, "grid");
      for (let j = 0; j <= Math.round(ny); j++) b += line(L, T + j * c, L + pw, T + j * c, "grid");
    }
    b += line(L - 6, ay, L + pw + 12, ay, "ax") + head(L + pw + 18, ay, 0) + line(ax, T + ph + 6, ax, T - 10, "ax") + head(ax, T - 17, -Math.PI / 2);
    b += label(L + pw + 22, ay - 11, f.xName || "x", "name", "end") + label(ax + 9, T - 12, f.yName || "y", "name", "start");
    const kx = Math.max(1, Math.ceil((Math.max(textW(show(x0)), textW(show(x1))) + 3) / c)), ky = Math.max(1, Math.ceil(16 / c));
    const zero = x0 <= 0 && x1 >= 0 && y0 <= 0 && y1 >= 0;
    for (let i = 0; i <= Math.round(nx); i++) { const v = clean(x0 + i * sx); if (Math.round(v / sx) % kx === 0 && !(zero && v === 0)) b += line(X(v), ay - 3, X(v), ay + 3, "ax thin"), nums += label(X(v), ay + 12, show(v), "num"); }
    for (let j = 0; j <= Math.round(ny); j++) { const v = clean(y0 + j * sy); if (Math.round(v / sy) % ky === 0 && !(zero && v === 0)) b += line(ax - 3, Y(v), ax + 3, Y(v), "ax thin") + label(ax - 6, Y(v), show(v), "num", "end"); }
    if (zero) b += label(ax - 6, ay + 12, "0", "num");
    let inner = "", top = "";
    for (const g of f.polygons || []) {
      if (g.points.length < 3) bad("plane: a polygon needs 3 points");
      const pts = g.points.map(check).map(P);
      inner += poly(pts, g.fill ? "shape filled" : "shape") ;
      const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
      (g.labels || []).forEach((t, i) => { if (!pts[i]) bad("plane: more polygon labels than points"); const dx = pts[i][0] - cx, dy = pts[i][1] - cy, d = Math.hypot(dx, dy) || 1; top += dot(...pts[i], false, 3.5) + label(pts[i][0] + (dx / d) * 13, pts[i][1] + (dy / d) * 13, t, "name"); });
    }
    for (const s of f.segments || []) {
      const a = P(check(s.from)), z = P(check(s.to));
      inner += line(...a, ...z, s.dashed ? "seg dash" : "seg");
      if (s.label) top += label((a[0] + z[0]) / 2 + 10, (a[1] + z[1]) / 2 - 10, s.label, "name");
    }
    for (const l of f.lines || []) {
      if (l.through.length !== 2) bad("plane: a line goes through 2 points");
      const [a, z] = l.through.map(P), dx = z[0] - a[0], dy = z[1] - a[1];
      if (!dx && !dy) bad("plane: a line needs 2 different points");
      // cut the endless line at the edges of the grid
      let lo = -1e9, hi = 1e9;
      for (const [o, d, min, max] of [[a[0], dx, L, L + pw], [a[1], dy, T, T + ph]]) {
        if (Math.abs(d) < 1e-9) { if (o < min - 1e-6 || o > max + 1e-6) bad("plane: a line misses the grid"); continue; }
        const t1 = (min - o) / d, t2 = (max - o) / d; lo = Math.max(lo, Math.min(t1, t2)); hi = Math.min(hi, Math.max(t1, t2));
      }
      if (!(hi > lo)) bad("plane: a line misses the grid");
      const e = [a[0] + dx * hi, a[1] + dy * hi];
      inner += line(a[0] + dx * lo, a[1] + dy * lo, ...e, l.dashed ? "seg dash" : "seg");
      if (l.label) top += label(e[0] - 12, e[1] + 10, l.label, "name");
    }
    for (const g of f.graphs || []) {
      if (g.points.length < 2) bad("plane: a graph needs 2 points");
      const pts = g.points.map(check).map(P);
      inner += poly(pts, g.dashed ? "seg dash" : "seg", "polyline");
      if (g.label) { const e = pts[pts.length - 1]; top += label(e[0] - 6, e[1] - 12, g.label, "name", "end"); }
    }
    for (const p of f.points || []) {
      const [px, py] = P(check([p.x, p.y])), left = p.label && px + 8 + textW(p.label) > W;
      top += dot(px, py, p.open) + (p.label ? label(px + (left ? -7 : 7), py - 11, p.label, "name", left ? "end" : "start") : "");
    }
    return { w: W, h: H, body: b + inner + nums + top };
  }

  function shape(f) {
    const items = f.items || [];
    if (!items.length) bad("shape needs items");
    const dirPt = (p, deg, len) => [p[0] + len * Math.cos(rad(deg)), p[1] + len * Math.sin(rad(deg))];
    const sweep = (a, z) => { const s = (((z - a) % 360) + 360) % 360; return s || (z !== a ? 360 : bad("shape: from and to angles are equal")); };
    // corners of everything drawn, to fit the picture into the screen
    const all = [], ends = new Map(); // far end of each segment (the description itself is never changed)
    for (const it of items) {
      for (const k of ["r", "R", "length"]) if (it[k] !== undefined && !(it[k] > 0)) bad("shape: " + k + " must be positive");
      if (it.kind === "polygon") { if (it.points.length < 3) bad("shape: a polygon needs 3 points"); all.push(...it.points); }
      else if (it.kind === "segment") {
        if (!it.to) { if (it.angle === undefined || it.length === undefined) bad("shape: a segment needs to, or angle and length"); ends.set(it, dirPt(it.from, it.angle, it.length)); } else ends.set(it, it.to);
        all.push(it.from, ends.get(it));
      } else if (it.kind === "line") all.push(dirPt(it.through, it.angle, it.length / 2), dirPt(it.through, it.angle + 180, it.length / 2));
      else if (it.kind === "ray") all.push(it.from, dirPt(it.from, it.angle, it.length));
      else if (it.center) {
        const R = it.kind === "ring" ? it.R : it.r, c = it.center;
        if (it.kind === "ring" && !(it.R > it.r)) bad("shape: a ring needs R > r");
        if (it.kind === "sector") { const s = sweep(it.from, it.to); all.push(c); for (let i = 0; i <= 24; i++) all.push(dirPt(c, it.from + (s * i) / 24, R)); }
        else all.push([c[0] - R, c[1] - R], [c[0] + R, c[1] + R]);
      } else all.push(it.at);
    }
    const xs = all.map((p) => p[0]), ys = all.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const bw = x1 - x0, bh = y1 - y0;
    if (!(bw > 0 || bh > 0)) bad("shape has no size");
    const k = Math.min(240 / (bw || 1e-9), 200 / (bh || 1e-9)), pad = Math.max(36, 12 + Math.max(0, ...items.flatMap((i) => [...(i.sides || []), i.label]).filter(Boolean).map(textW))), W = Math.max(bw * k + 2 * pad, 200), H = bh * k + 2 * pad;
    const X = (v) => (W - bw * k) / 2 + (v - x0) * k, Y = (v) => pad + (y1 - v) * k, P = (p) => [X(p[0]), Y(p[1])];
    const arcD = (cx, cy, r, from, s) => {
      const at = (a) => r1(cx + r * Math.cos(rad(a))) + " " + r1(cy - r * Math.sin(rad(a)));
      return `M ${at(from)} A ${r1(r)} ${r1(r)} 0 0 0 ${at(from + s / 2)} A ${r1(r)} ${r1(r)} 0 0 0 ${at(from + s)}`;
    };
    const beside = (a, z, t, from) => { // a label next to the middle of a side, on the side away from `from`
      const mx = (a[0] + z[0]) / 2, my = (a[1] + z[1]) / 2;
      let nx = z[1] - a[1], ny = a[0] - z[0]; const d = Math.hypot(nx, ny) || 1; nx /= d; ny /= d;
      if (from ? (mx - from[0]) * nx + (my - from[1]) * ny < 0 : ny > 0 || (ny === 0 && nx < 0)) { nx = -nx; ny = -ny; }
      const off = 11 + Math.abs(nx) * Math.max(0, textW(t) / 2 - 5);
      return label(mx + nx * off, my + ny * off, t, "name");
    };
    const endsOf = (it, a, z) => {
      const ux = z[0] - a[0], uy = z[1] - a[1], d = Math.hypot(ux, uy) || 1;
      return (it.ends || []).slice(0, 2).map((t, i) => { const [p, s] = i ? [z, 1] : [a, -1]; return label(p[0] + (s * ux * 13) / d, p[1] + (s * uy * 13) / d, t, "name"); }).join("");
    };
    let fills = "", strokes = "", marks = "", texts = "";
    for (const it of items) {
      const dash = it.dashed ? " dash" : "";
      if (it.kind === "polygon") {
        const pts = it.points.map(P), c = [pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length];
        if (it.fill) fills += poly(pts, "shade");
        strokes += poly(pts, "shape" + dash);
        (it.sides || []).forEach((t, i) => { if (!pts[i]) bad("shape: more side labels than sides"); if (t) texts += beside(pts[i], pts[(i + 1) % pts.length], t, c); });
        (it.vertices || []).forEach((t, i) => { if (!pts[i]) bad("shape: more vertex labels than points"); const dx = pts[i][0] - c[0], dy = pts[i][1] - c[1], d = Math.hypot(dx, dy) || 1; texts += label(pts[i][0] + (dx / d) * 14, pts[i][1] + (dy / d) * 14, t, "name"); });
      } else if (it.kind === "segment") {
        const a = P(it.from), z = P(ends.get(it));
        strokes += line(...a, ...z, "seg ink" + dash);
        if (it.label) texts += beside(a, z, it.label);
        texts += endsOf(it, a, z);
      } else if (it.kind === "line") {
        const a = P(dirPt(it.through, it.angle + 180, it.length / 2)), z = P(dirPt(it.through, it.angle, it.length / 2));
        strokes += line(...a, ...z, "seg ink" + dash);
        texts += endsOf(it, a, z);
      } else if (it.kind === "ray") {
        const a = P(it.from), z = P(dirPt(it.from, it.angle, it.length));
        strokes += line(...a, ...z, "seg ink" + dash) + head(...z, -rad(it.angle), "ink");
        if (it.label) texts += label(z[0] + 14 * Math.cos(rad(it.angle)), z[1] - 14 * Math.sin(rad(it.angle)), it.label, "name");
      } else if (it.kind === "angle") {
        const [cx, cy] = P(it.at), s = sweep(it.from, it.to), r = Math.max(8, Math.min(70, it.size || 24));
        if (it.right) {
          if (Math.abs(s - 90) > 0.01) bad("shape: a right angle must be 90 degrees");
          const u = (a, len) => [cx + len * Math.cos(rad(a)), cy - len * Math.sin(rad(a))];
          marks += poly([u(it.from, 13), u(it.from + 45, 13 * Math.SQRT2), u(it.to, 13)], "mark", "polyline");
        } else {
          if (it.fill) fills += path(`M ${r1(cx)} ${r1(cy)} L ` + arcD(cx, cy, r, it.from, s).slice(2) + " Z", "shade");
          marks += path(arcD(cx, cy, r, it.from, s), "mark");
        }
        if (it.label) { const m = rad(it.from + s / 2), d = r + 13 + (s < 40 ? 10 : 0); texts += label(cx + d * Math.cos(m), cy - d * Math.sin(m), it.label, "name"); }
      } else if (it.kind === "circle") {
        const [cx, cy] = P(it.center), r = it.r * k;
        if (it.fill) fills += `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r)}" class="shade"/>`;
        strokes += `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r)}" class="shape${dash}"/>`;
        if (it.label) texts += label(cx, cy - r - 11, it.label, "name");
      } else if (it.kind === "sector") {
        const [cx, cy] = P(it.center), r = it.r * k, s = sweep(it.from, it.to);
        const d = s >= 359.99 ? arcD(cx, cy, r, it.from, 360) : `M ${r1(cx)} ${r1(cy)} L ` + arcD(cx, cy, r, it.from, s).slice(2) + " Z";
        if (it.fill !== false) fills += path(d, "shade");
        strokes += path(d, "shape");
        if (it.label) { const m = rad(it.from + s / 2); texts += label(cx + r * 0.62 * Math.cos(m), cy - r * 0.62 * Math.sin(m), it.label, "name"); }
      } else if (it.kind === "ring") {
        const [cx, cy] = P(it.center), d = arcD(cx, cy, it.R * k, 0, 360) + " Z " + arcD(cx, cy, it.r * k, 0, 360) + " Z";
        if (it.fill !== false) fills += path(d, "shade even");
        strokes += path(d, "shape");
      } else if (it.kind === "point") {
        const [px, py] = P(it.at), d = rad(it.dir === undefined ? 45 : it.dir);
        marks += dot(px, py, false, 3.5);
        if (it.label) texts += label(px + 13 * Math.cos(d), py - 13 * Math.sin(d), it.label, "name");
      } else texts += label(...P(it.at), it.text, "name");
    }
    return { w: W, h: H, body: fills + strokes + marks + texts };
  }

  function bar(f) {
    const bars = f.bars || [], n = bars.length;
    if (n < 1 || n > 10) bad("bar chart needs 1-10 bars");
    if (bars.some((x) => x.value < 0)) bad("bar values cannot be negative");
    const max = Math.max(...bars.map((x) => x.value));
    if (!(max > 0)) bad("bar chart needs a value above 0");
    let step = f.yStep;
    if (!step) { const raw = max / 5, p = 10 ** Math.floor(Math.log10(raw)); step = [1, 2, 5, 10].map((m) => m * p).find((s) => s >= raw); }
    if (!(step > 0) || max / step > 20) bad("bar yStep gives too many lines");
    const lines = Math.max(1, Math.ceil(max / step - 1e-9)), top = lines * step;
    const L = 12 + Math.max(16, textW(show(top))), W = 320, T = f.yName ? 34 : 18, ph = 150, slot = (W - L - 6) / n;
    // names under the bars: straight if every one fits its bar, otherwise slanted
    const slant = bars.some((x) => x.label.length * 7.6 > slot - 2);
    if (bars.some((x, i) => slant && (x.label.length > 16 || L + slot * (i + 0.5) - x.label.length * 6.2 < -4))) bad("bar label is too long");
    const Y = (v) => T + ph - (v / top) * ph;
    let b = "";
    for (let i = 0; i <= lines; i++) { const v = clean(i * step); b += line(L, Y(v), W - 4, Y(v), i ? "grid" : "ax") + label(L - 5, Y(v), show(v), "num", "end"); }
    b += line(L, T - 6, L, T + ph, "ax");
    if (f.yName) b += label(4, 11, f.yName, "name", "start");
    bars.forEach((x, i) => {
      const cx = L + slot * (i + 0.5), w = Math.min(38, slot * 0.64);
      b += `<rect x="${r1(cx - w / 2)}" y="${r1(Y(x.value))}" width="${r1(w)}" height="${r1(T + ph - Y(x.value))}" class="column"/>`;
      const shown = x.text !== undefined ? x.text : f.values === false ? "" : show(x.value);
      b += label(cx, Y(x.value) - 9, shown, "name");
      b += slant ? `<text transform="translate(${r1(cx + 4)} ${T + ph + 12}) rotate(-35)" text-anchor="end" dominant-baseline="central">${esc(x.label)}</text>` : label(cx, T + ph + 13, x.label, "num");
    });
    const under = slant ? 22 + Math.max(...bars.map((x) => x.label.length)) * 4.4 : 24;
    return { w: W, h: T + ph + under, body: b };
  }

  const FILLS = ["#cfe2fb", "#f7c873", "#8fd1a8", "#f4a9a4", "#c9b3ee", "#7fb2ea", "#e8e48a", "#cbd3dc"];
  function pie(f) {
    const slices = f.slices || [], mode = f.show || "percent";
    if (slices.length < 2 || slices.length > 8) bad("pie chart needs 2-8 slices");
    if (slices.some((s) => !(s.value > 0))) bad("pie values must be above 0");
    if (!["percent", "value", "none"].includes(mode)) bad('pie "show" is percent, value or none');
    if (slices.some((s) => s.label.length > 11)) bad("pie labels must be 11 letters at most");
    const sum = slices.reduce((a, s) => a + s.value, 0), W = 320, R = 62, cx = 160;
    let a = 90;
    const parts = slices.map((s, i) => {
      const sw = (s.value / sum) * 360, mid = a - sw / 2, start = a; a -= sw;
      const sub = s.text !== undefined ? s.text : mode === "percent" ? show(Math.round((s.value / sum) * 1000) / 10) + "%" : mode === "value" ? show(s.value) : "";
      return { s, i, start, sw, mid, sub, right: Math.cos(rad(mid)) >= 0, y: -Math.sin(rad(mid)) * (R + 14) };
    });
    // labels on each side must not sit on top of each other
    let need = R + 8;
    for (const side of [true, false]) {
      const col = parts.filter((p) => p.right === side).sort((p, q) => p.y - q.y), gap = 31;
      col.forEach((p, i) => { if (i && p.y < col[i - 1].y + gap) p.y = col[i - 1].y + gap; });
      const over = col.length ? col[col.length - 1].y - (R + 14) : 0;
      if (over > 0) col.forEach((p) => (p.y -= over / 2));
      col.forEach((p) => (need = Math.max(need, Math.abs(p.y) + 18)));
    }
    const cy = need;
    let b = "";
    for (const p of parts) {
      const at = (deg, r) => [cx + r * Math.cos(rad(deg)), cy - r * Math.sin(rad(deg))];
      const [sx, sy] = at(p.start, R), [mx, my] = at(p.start - p.sw / 2, R), [ex, ey] = at(p.start - p.sw, R);
      b += `<path d="M ${cx} ${r1(cy)} L ${r1(sx)} ${r1(sy)} A ${R} ${R} 0 0 1 ${r1(mx)} ${r1(my)} A ${R} ${R} 0 0 1 ${r1(ex)} ${r1(ey)} Z" class="slice" fill="${FILLS[p.i]}"/>`;
      const tx = cx + (p.right ? R + 14 : -R - 14), ty = cy + p.y, anchor = p.right ? "start" : "end", [lx, ly] = at(p.mid, R);
      b += line(lx, ly, tx + (p.right ? -3 : 3), ty, "lead");
      b += label(tx, ty - (p.sub ? 6 : 0), p.s.label, "num", anchor) + (p.sub ? label(tx, ty + 9, p.sub, "name", anchor) : "");
    }
    return { w: W, h: cy * 2, body: b };
  }

  const DRAW = { numberline, plane, shape, bar, pie };
  function draw(f) {
    const d = DRAW[f.type](f);
    if (/NaN|Infinity|undefined/.test(d.body.replace(/>[^<]*</g, "><")) || !(d.w > 0 && d.h > 0)) bad("cannot be drawn");
    const w = Math.ceil(d.w), h = Math.ceil(d.h);
    return `<span class="fig"><svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="--w:${w}px" role="img" aria-label="${esc(f.alt || ALT[f.type])}">${d.body}</svg></span>`;
  }
  // HTML for a resolved figure; "" when there is none or it is damaged (e.g. a cut test link)
  function svg(figure) {
    if (!figure) return "";
    const same = (x) => x;
    try { return draw(walk(figure, { num: same, bool: same, list: same, str: same })); }
    catch (e) { if (root.console) root.console.warn(e.message); return '<span class="fig">[суретті көрсету мүмкін болмады]</span>'; }
  }

  const CSS = `
.fig{display:block;margin:8px 0 12px;color:#1d2733;font-weight:400;white-space:normal;line-height:1;text-align:left;break-inside:avoid}
.fig svg{display:block;max-width:min(100%,var(--w));width:100%;height:auto;margin:0 auto;background:#fff;border-radius:10px;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.fig text{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;font-size:13px;fill:currentColor;stroke:#fff;stroke-width:3px;paint-order:stroke;stroke-linejoin:round}
.fig text.name{font-weight:700}
.fig .ax,.fig .bar{stroke:currentColor;stroke-width:1.6}.fig .bar{stroke-width:1.3}
.fig .thin{stroke-width:1.2}
.fig .grid{stroke:#d3dce8;stroke-width:1}
.fig .lead{stroke:#8896a6;stroke-width:1}
.fig .seg{stroke:#2f7de1;stroke-width:2.5;fill:none;stroke-linecap:round}
.fig .seg.ink{stroke:currentColor;stroke-width:2}
.fig .shape{stroke:currentColor;stroke-width:2;fill:none;stroke-linejoin:round}
.fig .shape.filled{fill:#2f7de1;fill-opacity:.18}
.fig .mark{stroke:#2f7de1;stroke-width:2;fill:none}
.fig .dash{stroke-dasharray:6 5}
.fig .shade{fill:#2f7de1;fill-opacity:.22;stroke:none}.fig .even{fill-rule:evenodd}
.fig .band{stroke:#2f7de1;stroke-width:4;fill:none}.fig .band.thin{stroke-width:1.5}
.fig .fa,.fig .ink{fill:currentColor}.fig line.ink{fill:none}
.fig .fd{fill:#2f7de1;stroke:#2f7de1;stroke-width:2}
.fig .fo{fill:#fff;stroke:#2f7de1;stroke-width:2.5}
.fig .column{fill:#8fb9ee;stroke:currentColor;stroke-width:1}
.fig .slice{stroke:currentColor;stroke-width:1.2;stroke-linejoin:round}
.qi .fig svg{margin:0;max-width:min(100%,var(--w),300px)}
.qprev .fig svg{max-width:min(100%,260px)}
.pq .fig svg{margin:0}
body.big1 .fig svg{max-width:min(100%,calc(var(--w) * 1.15))}body.big2 .fig svg{max-width:min(100%,calc(var(--w) * 1.3))}
body.big1 .fig text{font-size:14px}body.big2 .fig text{font-size:15px}
body.hc .fig{color:#000}body.hc .fig .grid,body.hc .fig .lead{stroke:#6b7785}
body.hc .fig .seg:not(.ink),body.hc .fig .mark,body.hc .fig .band{stroke:#0b4a99}
body.hc .fig .fd{fill:#0b4a99;stroke:#0b4a99}body.hc .fig .fo{stroke:#0b4a99}
@media screen and (max-width:560px){.qs:has(.fig){columns:1}}
@media print{.fig svg{max-width:min(100%,var(--w),280px)}}`;
  if (root.document) { const s = root.document.createElement("style"); s.textContent = CSS; root.document.head.appendChild(s); }

  const api = { resolve, svg };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.SanzholFigure = api;
})(typeof window !== "undefined" ? window : globalThis);
