// Phones only: wide tables slide inside the page, the student's name stays in view while they slide, and a shade shows that there is more to the right.
// Loaded by teachernav.js and by the pages without the teacher menu (district.html, owner.html). Printing and computers are not touched.
(() => {
  const mq = matchMedia("(max-width:700px)");
  const css = document.createElement("style");
  css.textContent = `@media screen and (max-width:700px){
    .ph-scroll{overflow-x:auto;max-width:100%}
    .ph-more{box-shadow:inset -14px 0 12px -10px rgba(30,60,100,.38)}
    .ph-hint{font-size:13px;color:#5b6b7c;font-weight:600;margin:4px 0;text-align:right}
    td.ph-name,th.ph-name{position:sticky!important;left:0;z-index:2;box-shadow:1px 0 0 #cfdbe8,-4px 0 0 var(--ph,#fff);max-width:46vw;overflow-wrap:break-word}
  }@media print{.ph-hint{display:none!important}}@media screen and (min-width:701px){.ph-hint{display:none}}`;
  document.head.appendChild(css);
  const scrolls = (e) => /auto|scroll/.test(getComputedStyle(e).overflowX);
  const colour = (e) => { for (; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (c && c !== "transparent" && !/, 0\)$/.test(c)) return c; } return "#fff"; };
  function table(t) {
    if (!t.offsetWidth || t.dataset.ph || t.closest("#sheet,.noph")) return; // hidden (looked at again when it is opened) or a print sheet
    let box = t.parentElement; while (box && box !== document.body && !scrolls(box)) box = box.parentElement;
    if (!box || box === document.body || box.tagName === "MAIN") { // no sliding box yet: make one, only if the table does not fit
      if (t.getBoundingClientRect().right <= innerWidth - 8 && t.offsetWidth <= t.parentElement.clientWidth + 2) return;
      box = document.createElement("div"); t.replaceWith(box); box.appendChild(t); box.className = "ph-scroll";
    }
    if (box.scrollWidth <= box.clientWidth + 4) return;
    t.dataset.ph = 1;
    const more = () => box.classList.toggle("ph-more", box.scrollLeft + box.clientWidth < box.scrollWidth - 6);
    if (!box.dataset.ph) { box.dataset.ph = 1; box.addEventListener("scroll", more, { passive: true }); const h = document.createElement("div"); h.className = "ph-hint"; h.textContent = "Кестені жылжытыңыз →"; box.before(h); } more();
    const head = t.rows[0]; if (!head) return;
    const k = /^\s*(№|#)?\s*$/.test(head.cells[0] ? head.cells[0].textContent : "") && head.cells[1] && head.cells[1].colSpan === 1 && head.cells[0].textContent.trim() ? 1 : 0; // the name is in the second column when the first is "№"
    const cells = [...t.rows].map((r) => [...r.cells].slice(0, k + 1)).filter((c) => c.length > k && c.every((x) => x.colSpan === 1)).map((c) => c[k]);
    if (cells.some((c) => getComputedStyle(c).position === "sticky" && getComputedStyle(c).left !== "auto") || Math.max(...cells.map((c) => c.offsetWidth)) > box.clientWidth * 0.6) return;
    const cs = cells.map(colour), pad = parseFloat(getComputedStyle(box).paddingLeft) || 0; cells.forEach((c, i) => { c.classList.add("ph-name"); if (pad) c.style.left = -pad + "px"; c.style.setProperty("--ph", c.style.backgroundColor || cs[i]); if (!c.style.backgroundColor) c.style.backgroundColor = cs[i]; });
  }
  function run() {
    if (!mq.matches) return;
    document.querySelectorAll("table").forEach((t) => { try { table(t); } catch (e) {} });
    document.querySelectorAll("input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]):not([type=color])").forEach((i) => { if (parseFloat(getComputedStyle(i).fontSize) < 16) i.style.fontSize = "16px"; }); // an iPhone zooms the page into smaller fields
  }
  let w = 0; const later = () => { clearTimeout(w); w = setTimeout(run, 120); };
  new MutationObserver(later).observe(document.body, { childList: true, subtree: true });
  document.addEventListener("toggle", later, true); document.addEventListener("click", later); addEventListener("resize", later); later();
})();
