// Usage: node practice/tools/build-board.js <sorting.json> <out.html>
// Builds the self-contained Sorting Board page (see content/SORTING-FORMAT.md).
// The output contains the teacher's source exercises: keep it OUT of the repository (publish as a private page).
const fs = require("fs"), path = require("path");
const [inp, out] = process.argv.slice(2);
if (!inp || !out) { console.log("Usage: node practice/tools/build-board.js <sorting.json> <out.html>"); process.exit(2); }
const data = JSON.parse(fs.readFileSync(inp, "utf8"));
const tpl = fs.readFileSync(path.join(__dirname, "sorting-board.template.html"), "utf8");
const json = JSON.stringify(data).replace(/</g, "\\u003c").replace(/[\u2028\u2029]/g, " ");
if (!tpl.includes("/*__DATA__*/null")) throw new Error("template placeholder missing");
fs.writeFileSync(out, tpl.replace("/*__DATA__*/null", () => json));
console.log("Board written:", out, (fs.statSync(out).size / 1024).toFixed(0) + " KB");
