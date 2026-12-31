// The Kazakh ending after a number (engine.js endings). Usage: node practice/tools/test-endings.js
const E = require("../engine.js");
const right = "6-сы 16-сы 20-сы 1-і 2-сі 50-і 50-ні 80-нен 80-нің 10-нан 9-дан 9-ға 40-қа 60-тан 100-ге 1000-ға 1000-нан 70-ке 5-тен 7-ге 3-ші 6-шы 0-ге 0,5-тен 8-ді 90-ды 2000000-ға 30-да 4-те 100-дің 13:00-де △AB1C1-нің 15-тік 1/4-ге 11-сынып 2020-2021 5-пен 6-мен 9-бен 10-мен 40-пен 100-бен";
const wrong = [["16-і", "16-сы"], ["3-ге", "3-ке"], ["−6-ге", "−6-ға"], ["1 000-ге", "1 000-ға"], ["(12-дан", "(12-ден"], ["2,5-ге", "2,5-ке"], ["18-ның", "18-дің"]];
const bad = right.split(" ").filter((x) => E.endings(x) !== x).concat(wrong.filter(([a, b]) => E.endings(a) !== b).map((x) => x.join(" > ")));
console.log(bad.length ? "FAIL " + bad.join("; ") : "endings OK"); process.exit(bad.length ? 1 : 0);
