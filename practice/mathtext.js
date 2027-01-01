// Санжол: how a question's text is drawn. One file for the practice pages, tests, worksheets, games and the live quiz, so that a question looks the same everywhere.
// SZMath.rich(text) -> safe HTML: stacked fractions, powers "x^(2)" and indexes "b_(3)". SZMath.gameQ(q): can a projector game with the buttons A-D show this question?
window.SZMath = (() => {
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
// Fractions: "3/4", "(3/4)", "2(1/3)" and "2 1/3" are drawn with the numerator above the denominator.
const frac = (n, d) => `<span class="fr"><span>${n}</span><span>${d}</span></span>`;
// Staircase fractions: "(6/(1+(3/x)))" is drawn level by level. Plain "(3/4)" is left to the rules below.
// "(x + π/6)", "(1 + 50/100)", "(−1/2; 3)": brackets round a sum or a pair, not one fraction. A whole fraction is written without spaces, "(3+x/2)", or with its own brackets, "((3 + x)/2)".
function isSum(s) {
  let depth = 0, bar = false;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === "(") depth++;
    else if (s[i] === ")") depth--;
    else if (s[i] === "|") bar = !bar;
    else if (!depth && (/[;→≤≥<>=]/.test(s[i]) || (!bar && i && /[+−–-]/.test(s[i]) && s[i - 1] === " " && s[i + 1] === " "))) return true;
  }
  return false;
}
function stair(s) {
  let out = "", i = 0;
  while (i < s.length) {
    if (s[i] !== "(") { out += s[i++]; continue; }
    let depth = 0, j = i, slash = [];
    for (; j < s.length; j++) {
      if (s[j] === "(") depth++;
      else if (s[j] === ")") { if (!--depth) break; }
      else if (s[j] === "/" && depth === 1) slash.push(j);
    }
    if (j >= s.length) return out + s.slice(i);
    const inner = s.slice(i + 1, j);
    const plain = /^\d+\/\d+$/.test(inner) || /[а-яәіңғүұқөһё]|[a-z]{2}/i.test(inner);
    if (slash.length === 1 && !plain && !isSum(inner)) out += frac(stair(unwrap(s.slice(i + 1, slash[0]))), stair(unwrap(s.slice(slash[0] + 1, j))));
    else out += "(" + stair(inner) + ")";
    i = j + 1;
  }
  return out;
}
// drop brackets that only hold a whole numerator or denominator: "(3+x)" -> "3+x", but keep "(1/3)"
function unwrap(s) {
  if (s[0] !== "(" || s[s.length - 1] !== ")") return s;
  let depth = 0, slash = false;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === "(") depth++;
    else if (s[i] === ")") { if (!--depth && i < s.length - 1) return s; }
    else if (s[i] === "/" && depth === 1) slash = true;
  }
  return slash ? s : s.slice(1, -1);
}
const plain = (t) => stair(esc(t)
  // long expressions without spaces may wrap after + − = on a phone
  .replace(/\S{20,}/g, (s) => s.replace(/(?<=[\p{L}\d)²³])([+−=])/gu, "$1\u200B")))
  // a short |x + 4| stays on one line
  .replace(/\|[^|<>=]{1,12}\|/g, (s) => s.replace(/ /g, "\u00a0"))
  // "√3/2" is (√3)/2: the root stays on the numerator
  .replace(/√(\d+)\/(\d+)(?![\d\/])/g, (m, n, d) => frac("√" + n, d))
  .replace(/(\d+) ?\((\d+)\/(\d+)\)/g, (m, w, n, d) => `<span style="white-space:nowrap"><span class="mx">${w}</span>${frac(n, d)}</span>`)
  .replace(/\((\d+)\/(\d+)\)/g, (m, n, d) => frac(n, d))
  .replace(/(?<![\d\/])(\d+) (\d+)\/(\d+)(?![\d\/])/g, (m, w, n, d) => `<span style="white-space:nowrap"><span class="mx">${w}</span>${frac(n, d)}</span>`)
  .replace(/(?<![\d\/])(\d+)\/(\d+)(?![\d\/])/g, (m, n, d) => frac(n, d));
// powers and indexes: "^(...)", "_(...)" with brackets inside allowed, and the short forms "x^2", "x_1", "x^√3", "2^|x|". They are drawn first and put back at the end,
// so that the rules for fractions never see their HTML.
function rich(t) {
  const s = String(t), keep = []; let out = "", i = 0;
  while (i < s.length) {
    const c = s[i]; if ((c !== "^" && c !== "_") || !i || /[\s_^]/.test(s[i - 1])) { out += c; i++; continue; }
    let inner = null, end = i;
    if (s[i + 1] === "(") { let d = 0, j = i + 1; for (; j < s.length; j++) { if (s[j] === "(") d++; else if (s[j] === ")" && !--d) break; } if (j < s.length) { inner = s.slice(i + 2, j); end = j + 1; } }
    else { const m = /^(\|[^|]{1,14}\||[−-]?(√\([^()]*\)|√?\d+|[π?□]|[a-zа-яәіңғүұқөһ](?![a-zа-яәіңғүұқөһ])))/i.exec(s.slice(i + 1)); if (m) { inner = m[0]; end = i + 1 + m[0].length; } }
    if (!inner) { out += c; i++; continue; }
    const tag = c === "^" ? "sup" : "sub"; keep.push(`<${tag} class="pw">${rich(inner)}</${tag}>`); out += String.fromCharCode(0xe000 + keep.length - 1); i = end;
  }
  return plain(out).replace(/[\ue000-\uf8ff]/g, (ch) => keep[ch.charCodeAt(0) - 0xe000] || "");
}
const gameQ = (q, min = 3) => !!q && (q.type === "choice" || q.type === "text") && !!q.options && q.options.length >= min && q.options.length <= 4;
{ const st = document.createElement("style"); st.textContent = "sup.pw,sub.pw{font-size:.68em;line-height:0;white-space:nowrap}sup.pw{vertical-align:.55em}sub.pw{vertical-align:-.25em}sup.pw .fr{font-size:.8em;line-height:1}"; document.head.appendChild(st); }
return { rich, esc, frac, gameQ };
})();
