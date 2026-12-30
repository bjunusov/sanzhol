// node practice/tools/test-consent.js : checks the pure functions of consent.html
const fs = require("fs"), h = fs.readFileSync(__dirname + "/../consent.html", "utf8");
const a0 = h.indexOf("pure begin"), src = h.slice(h.indexOf("\n", a0), h.indexOf("pure end"));
const cut = src.lastIndexOf("//"); // drop the start of the closing comment line
const { summarize, needsAttention, csvLine } = new Function(src.slice(0, cut) + "\nreturn {summarize,needsAttention,csvLine};")();
let n = 0; const ok = (c, m) => { n++; if (!c) { console.log("FAIL", m); process.exitCode = 1; } };
const L = [{ group: "9Т", status: "parent" }, { group: "9Т", status: "student" }, { group: "9Т", status: "none" }, { group: "10Т", status: "withdrawn" }, { group: "10Т", status: "parent" }, { group: "10Т", status: "weird" }];
const S = summarize(L);
ok(S.total.all === 6 && S.total.parent === 2 && S.total.student === 1 && S.total.none === 2 && S.total.withdrawn === 1, "totals (unknown status counts as none)");
ok(S.by["9Т"].all === 3 && S.by["9Т"].parent === 1 && S.by["10Т"].none === 1 && S.by["10Т"].withdrawn === 1, "per group");
ok(needsAttention(L).length === 4, "attention list = everyone without parent consent");
ok(summarize([]).total.all === 0 && summarize(null).total.all === 0, "empty");
ok(csvLine(["a", "b,c", 'd"e', null, 5]) === 'a,"b,c","d""e",,5', "csv quoting");
if (!process.exitCode) console.log("OK " + n + " checks");
