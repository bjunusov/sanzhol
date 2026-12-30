// Санжол: real .xlsx files made in the browser (no library, nothing is sent anywhere).
// SZX.download("name", [{name, rows: [[cell,...]]}]); a cell is text, a number, or {v, bold, fill:"#rrggbb", color:"#rrggbb"}.
// SZX.fromTables(root) turns every <table> inside root into a sheet (keeps headers and background colours, e.g. heat maps).
window.SZX = (() => {
  const enc = new TextEncoder();
  const crcT = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc = (b) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = crcT[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const u16 = (n) => [n & 255, (n >>> 8) & 255], u32 = (n) => [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255];
  function zip(files) { // store-only zip
    const parts = [], cen = []; let off = 0;
    for (const [name, text] of files) {
      const nb = enc.encode(name), d = enc.encode(text), c = crc(d);
      const head = new Uint8Array([0x50, 0x4b, 3, 4, ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(c), ...u32(d.length), ...u32(d.length), ...u16(nb.length), ...u16(0)]);
      parts.push(head, nb, d);
      cen.push(new Uint8Array([0x50, 0x4b, 1, 2, ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(c), ...u32(d.length), ...u32(d.length), ...u16(nb.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(off)]), nb);
      off += head.length + nb.length + d.length;
    }
    const csz = cen.reduce((a, x) => a + x.length, 0);
    parts.push(...cen, new Uint8Array([0x50, 0x4b, 5, 6, 0, 0, 0, 0, ...u16(files.length), ...u16(files.length), ...u32(csz), ...u32(off), 0, 0]));
    return new Blob(parts, { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");
  const col = (i) => { let s = ""; for (i++; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + ((i - 1) % 26)) + s; return s; };
  const hex = (c) => (c && /^#[0-9a-f]{6}$/i.test(c) ? "FF" + c.slice(1).toUpperCase() : null);
  function build(sheets) {
    const fills = ["none", "gray125"].map((p) => `<fill><patternFill patternType="${p}"/></fill>`), fillIx = {}, fonts = ['<font><sz val="11"/><name val="Calibri"/></font>'], fontIx = {}, xfs = ['<xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>'], xfIx = {};
    const style = (c) => {
      const f = hex(c.fill), fc = hex(c.color), key = (c.bold ? "b" : "") + "|" + f + "|" + fc; if (!c.bold && !f && !fc) return 0; if (xfIx[key] != null) return xfIx[key];
      let fi = 0, fo = 0;
      if (f) { if (fillIx[f] == null) { fillIx[f] = fills.length; fills.push(`<fill><patternFill patternType="solid"><fgColor rgb="${f}"/><bgColor indexed="64"/></patternFill></fill>`); } fi = fillIx[f]; }
      if (c.bold || fc) { const k = (c.bold ? "b" : "") + fc; if (fontIx[k] == null) { fontIx[k] = fonts.length; fonts.push(`<font>${c.bold ? "<b/>" : ""}<sz val="11"/>${fc ? `<color rgb="${fc}"/>` : ""}<name val="Calibri"/></font>`); } fo = fontIx[k]; }
      xfs.push(`<xf numFmtId="0" fontId="${fo}" fillId="${fi}" borderId="0" applyFont="1" applyFill="1"/>`); return (xfIx[key] = xfs.length - 1);
    };
    const used = new Set();
    const sheetXml = sheets.map((sh) => {
      const rows = sh.rows.map((r, ri) => `<row r="${ri + 1}">${r.map((cell, ci) => {
        if (cell == null || cell === "") return ""; const c = typeof cell === "object" ? cell : { v: cell }, s = style(c), ref = col(ci) + (ri + 1), sa = s ? ` s="${s}"` : "";
        return typeof c.v === "number" && isFinite(c.v) ? `<c r="${ref}"${sa}><v>${c.v}</v></c>` : `<c r="${ref}"${sa} t="inlineStr"><is><t xml:space="preserve">${esc(c.v)}</t></is></c>`;
      }).join("")}</row>`).join("");
      const w = []; sh.rows.forEach((r) => r.forEach((c, i) => { const len = String(c && typeof c === "object" ? c.v : c == null ? "" : c).length; w[i] = Math.max(w[i] || 8, Math.min(40, len + 2)); }));
      return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0">${sh.freeze ? '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>' : ""}</sheetView></sheetViews><cols>${w.map((x, i) => `<col min="${i + 1}" max="${i + 1}" width="${x}" customWidth="1"/>`).join("")}</cols><sheetData>${rows}</sheetData></worksheet>`;
    });
    const names = sheets.map((sh, i) => { let n = String(sh.name || "Лист" + (i + 1)).replace(/[\\\/?*\[\]:]/g, " ").trim().slice(0, 28) || "Лист" + (i + 1), b = n, k = 2; while (used.has(n.toLowerCase())) n = b.slice(0, 25) + " " + k++; used.add(n.toLowerCase()); return n; });
    const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    const files = [
      ["[Content_Types].xml", X + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("") + "</Types>"],
      ["_rels/.rels", X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
      ["xl/workbook.xml", X + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' + names.map((n, i) => `<sheet name="${esc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("") + "</sheets></workbook>"],
      ["xl/_rels/workbook.xml.rels", X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("") + `<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
      ["xl/styles.xml", X + `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="${fonts.length}">${fonts.join("")}</fonts><fills count="${fills.length}">${fills.join("")}</fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${xfs.length}">${xfs.join("")}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
      ...sheetXml.map((x, i) => [`xl/worksheets/sheet${i + 1}.xml`, x]),
    ];
    return zip(files);
  }
  const rgb = (s) => { const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/.exec(s || ""); if (!m || (m[4] !== undefined && +m[4] === 0)) return null; return "#" + [1, 2, 3].map((i) => (+m[i]).toString(16).padStart(2, "0")).join(""); };
  const num = (t) => { const s = t.replace(/\s/g, "").replace(",", "."); return /^-?\d+(\.\d+)?$/.test(s) ? +s : /^-?\d+(\.\d+)?%$/.test(s) ? +s.slice(0, -1) : null; };
  function fromTables(root) {
    const out = [];
    root.querySelectorAll("table").forEach((tb, i) => {
      if (!tb.rows.length || tb.closest("[hidden]")) return;
      const title = (() => { let e = tb.previousElementSibling; while (e && !/^H[1-4]$/.test(e.tagName) && e.previousElementSibling) e = e.previousElementSibling; return e && /^H[1-4]$/.test(e.tagName) ? e.textContent.trim() : ""; })();
      const rows = [...tb.rows].map((tr) => [...tr.cells].flatMap((td) => {
        const t = td.innerText.replace(/\s+/g, " ").trim() || ((td.title || "").match(/(\d+(?:[.,]\d+)?)\s*\/\s*100\s*$/) || [, (td.title || "").replace(/\s+/g, " ").trim()])[1], cs = getComputedStyle(td), n = td.tagName === "TH" ? null : num(t);
        const cell = { v: n == null ? t : n, bold: td.tagName === "TH" || +cs.fontWeight >= 700, fill: rgb(cs.backgroundColor) || undefined, color: rgb(cs.color) && rgb(cs.color) !== "#000000" && rgb(cs.color) !== "#27425f" ? rgb(cs.color) : undefined };
        return [cell, ...Array.from({ length: Math.max(0, (td.colSpan || 1) - 1) }, () => "")];
      }));
      out.push({ name: title || "Кесте " + (i + 1), rows, freeze: true });
    });
    return out;
  }
  function download(name, sheets) {
    const a = document.createElement("a"); a.href = URL.createObjectURL(build(sheets)); a.download = name.replace(/[^\wа-яА-ЯәғқңөұүһіӘҒҚҢӨҰҮҺІ.\- ]/g, "_") + ".xlsx"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  return { build, download, fromTables };
})();
