// Санжол mascot "Қыран" (eagle) drawn in SVG. Moods: happy, cheer, think, sad. Use: SanzholMascot.svg("cheer")
window.SanzholMascot = (() => {
  const BR = "#7a4a21", BRD = "#5b3516", WH = "#fffdf7", YL = "#ffb300", YD = "#d98a00", INK = "#2a1d12";
  const eye = (x, m) => m === "cheer" ? `<path d="M${x - 6} 45 Q${x} 36 ${x + 6} 45" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>`
    : m === "sad" ? `<ellipse cx="${x}" cy="45" rx="6" ry="6.5" fill="#fff"/><circle cx="${x}" cy="47" r="3.6" fill="${INK}"/><circle cx="${x + 1.2}" cy="45.8" r="1.2" fill="#fff"/>`
    : `<ellipse cx="${x}" cy="44" rx="6.5" ry="7" fill="#fff" stroke="${BRD}" stroke-width="1"/><circle cx="${x + (m === "think" ? 2 : 0.5)}" cy="${m === "think" ? 42 : 45}" r="3.8" fill="${INK}"/><circle cx="${x + (m === "think" ? 3.2 : 1.7)}" cy="${m === "think" ? 40.8 : 43.8}" r="1.3" fill="#fff"/>`;
  const brows = (m) => m === "think" ? `<path d="M31 33 Q37 30 44 34" stroke="${BRD}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M56 31 Q63 27 69 31" stroke="${BRD}" stroke-width="3" fill="none" stroke-linecap="round"/>`
    : m === "sad" ? `<path d="M31 35 L44 31" stroke="${BRD}" stroke-width="3" stroke-linecap="round"/><path d="M69 35 L56 31" stroke="${BRD}" stroke-width="3" stroke-linecap="round"/>`
    : `<path d="M32 33 Q38 29 45 32" stroke="${BRD}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M68 33 Q62 29 55 32" stroke="${BRD}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  const beak = (m) => m === "cheer"
    ? `<path d="M40 53 Q50 49 60 53 Q58 60 50 62 Q42 60 40 53Z" fill="${YL}" stroke="${YD}" stroke-width="1.2"/><path d="M42 59 Q50 70 58 59 Q50 63 42 59Z" fill="#e5534b"/><path d="M42 59 Q50 63 58 59" stroke="${YD}" stroke-width="1.2" fill="none"/>`
    : m === "sad" ? `<path d="M41 55 Q50 50 59 55 Q57 65 50 68 Q43 65 41 55Z" fill="${YL}" stroke="${YD}" stroke-width="1.2"/><path d="M45 63 Q50 60 55 63" stroke="${YD}" stroke-width="1.4" fill="none"/>`
    : `<path d="M40 52 Q50 48 60 52 Q58 64 50 67 Q42 64 40 52Z" fill="${YL}" stroke="${YD}" stroke-width="1.2"/><path d="M44 59 Q50 64 56 59" stroke="${YD}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
  const wings = (m) => m === "cheer" ? `<path d="M22 78 Q8 56 14 34 Q26 46 34 70Z" fill="${BR}" stroke="${BRD}" stroke-width="1.5"/><path d="M78 78 Q92 56 86 34 Q74 46 66 70Z" fill="${BR}" stroke="${BRD}" stroke-width="1.5"/>` : "";
  const extra = (m) => m === "think" ? `<g transform="translate(70 12)"><circle cx="10" cy="10" r="10" fill="#fff" stroke="#cfe0f5" stroke-width="2"/><text x="10" y="15" text-anchor="middle" font-size="14" font-weight="800" fill="#2f7de1" font-family="Arial">?</text></g>`
    : m === "cheer" ? `<g fill="#ffd45c"><path d="M14 20 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z"/><path d="M84 14 l1.6 4 4 1.6 -4 1.6 -1.6 4 -1.6 -4 -4 -1.6 4 -1.6z"/></g>`
    : m === "sad" ? `<path d="M36 56 Q34 62 36 66 Q39 62 36 56Z" fill="#7cc4ff"/>` : "";
  const svg = (m = "happy") => `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Қыран"><g>
    ${wings(m)}
    <path d="M16 100 Q18 72 50 70 Q82 72 84 100Z" fill="${BR}" stroke="${BRD}" stroke-width="1.5"/>
    <path d="M38 72 Q50 82 62 72 L58 100 L42 100Z" fill="${WH}" opacity=".95"/>
    <path d="M30 28 Q32 8 41 16 Q45 4 50 14 Q55 4 59 16 Q68 8 70 28Z" fill="${WH}" stroke="${BRD}" stroke-width="1.5" stroke-linejoin="round"/>
    <circle cx="50" cy="45" r="27" fill="${WH}" stroke="${BRD}" stroke-width="1.8"/>
    <ellipse cx="30" cy="56" rx="5" ry="3.2" fill="#ffb7a5" opacity=".6"/><ellipse cx="70" cy="56" rx="5" ry="3.2" fill="#ffb7a5" opacity=".6"/>
    ${brows(m)}${eye(40, m)}${eye(60, m)}${beak(m)}${extra(m)}</g></svg>`;
  return { svg };
})();
