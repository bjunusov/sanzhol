// Checks for practice/mistake-kinds.js. Run: node practice/tools/test-mistake-kinds.js
const K = require("../mistake-kinds.js"), E = require("../engine.js"); let n = 0; const ok = (c, m) => { n++; if (!c) { console.log("FAIL " + m); process.exitCode = 1; } }, is = (t, k, sid) => ok(K.kindOf(t, sid) === k, `"${t}" -> ${K.kindOf(t, sid)}, expected ${k}`);
const tag = (t) => String(t || "").replace(/<[^>]*>/g, "").replace(/[0-9]+([.,][0-9]+)?/g, "#").replace(/\s+/g, " ").trim().slice(0, 60); // = mkTag in app.js
// ---- hint text -> kind: written hints and the automatic ones, whole and as the short tag of the cumulative counters
for (const [t, k] of [
  ["Амалдар ретін тексер: алдымен көбейту мен бөлу, содан кейін қосу мен азайту.", "order"], ["Амалдардың ретін тексер.", "order"],
  ["Жақшаның алдында минус тұр: жақша ашылғанда ішіндегі әр мүшенің таңбасы өзгереді.", "bracket"], ["Жақшаны ескермеген сияқтысың: алдымен жақшаның ішін есептейміз.", "bracket"], ["Жақша сыртындағы санды жақшадағы әр мүшеге көбейту керек.", "bracket"],
  ["Саны дұрыс, бірақ таңбасы қате: плюс пен минусты тексер.", "sign"], ["Теріс санның минусы ескерілмеген сияқты: таңбаларын тексер.", "sign"], ["12 санын көшіргенде таңбасын өзгертпедің.", "sign"],
  ["Қосу керек еді, ал сен азайту амалын орындаған сияқтысың.", "op"], ["Қосу емес, көбейту керек.", "op"], ["Азайтудың орнына қосып жібергенсің.", "op"], ["Амал таңбаларын тексер: бір жерде қосу орнына азайту орындалған сияқты.", "op"], ["Шартын қайта оқы: басқа амал керек немесе тағы бір амал қалып қойған. Сен 3 + 4 амалын орындаған сияқтысың.", "op"], ["x-ті табу үшін қай амалды орындау керегін тексер: бөлу керек жерде көбейту орындалған сияқты.", "op"],
  ["Жауабың 10 есе үлкен: үтірдің орнын, нөлдердің санын немесе өлшем бірлігін тексер.", "comma"], ["Нөлдердің санын қайта сана.", "comma"], ["Жауабың 10-ға кем: келесі разрядқа өткен бірлікті тексер.", "carry"], ["Разрядтан қарыз алғаныңды ескер.", "carry"],
  ["Бөлімдерін қоспаймыз: алдымен ортақ бөлімге келтір.", "fraction"], ["Аралас санды бұрыс бөлшекке айналдыруды тексер: бүтін бөлігін бөліміне көбейтіп, оған алымын қосамыз.", "mixed"], ["Бөлшек аударылып қалған: алымы мен бөлімінің орнын тексер.", "swap"], ["Қатынастың реті ауысып кетті.", "swap"],
  ["Бұл — аралық нәтиже: соңғы амалды орындау қалып қойған сияқты.", "unfinished"], ["16-ге көбейтуді ұмыттың.", "unfinished"], ["Бұл — қалған бөлігі. Сұрақта нені табу керегін қайта оқы.", "other"], ["Бұл сан есептің шартында берілген, ал табу керегі — басқа шама. Сұрақты қайта оқы.", "other"],
  ["Пайызды санның өзіндей қосып-азайтуға болмайды: алдымен берілген санның пайызын тап.", "percent"], ["Мұнда санның пайызын табу керек: көбейтеміз, бөлмейміз.", "percent"], ["Сантиметрді метрге айналдыру керек.", "units"], ["Периметрді тапқан сияқтысың, ал сұрақта аудан керек.", "area"],
  ["Ең үлкен ортақ бөлгішті тапқан сияқтысың, ал бұл жерде ең кіші ортақ еселік керек.", "gcdlcm"], ["Бұл тура пропорция: пропорцияны кері құрып алдың.", "prop"], ["Теңсіздік белгісінің бағытын тексер.", "ineq"], ["Шеткі сан кіре ме, соны тексер: қатаң және қатаң емес теңсіздік.", "ineq"], ["Мұнда таңдау реті маңызды емес: бірдей топтар бірнеше рет саналып кеткен.", "count"],
  ["Квадраттау — санды 2-ге көбейту емес, өзін өзіне көбейту.", "power"], ["Жауабың өте жақын, айырмасы — 1. Есептеуіңді немесе шеткі санды тексер.", "calc"], ["«Бөлімі» жауабын ғана түзет, қалғаны дұрыс.", "part"], ["Диаметрді радиус орнына алдыңыз.", "radius"],
]) { is(t, k); if (!["other"].includes(k)) is(tag(t), k); }
is("Екітаңбалы сан керек.", ""); is("", ""); is("Уақыттарды қоспаңыз: бірге істегенде жұмыс тезірек бітеді.", ""); is("Таңбасы қате", "", "kz01-1"); is("Таңбасы қате", "sign", "ph01-1");
ok(K.keyOf("") === "?" && K.keyOf("Табан екеу: 2") === "~Табан екеу: #" && K.nameOf("~Табан екеу: #") === "Табан екеу: …", "unknown text stays itself"); ok(new Set(K.KINDS.map((k) => k.id)).size === K.KINDS.length && K.KINDS.every((k) => k.name && k.tip && k.name.length < 60), "every kind has a name and advice");
// ---- the student's own log
const S = "Саны дұрыс, бірақ таңбасы қате", O = "Қосу емес, көбейту керек."; let D = {};
K.note(D, "2026-12-01", "a", S); K.note(D, "2026-12-20", "a", S); ok(!D["2026-12-01"] && D["2026-12-20"]["a|sign"] === 1, "older than 14 days is forgotten");
K.note(D, "2026-12-24", "a", S); K.note(D, "2026-12-30", "b", S); K.note(D, "2026-12-30", "b", S); K.note(D, "2026-12-30", "b", S); K.note(D, "2026-12-31", "c", O); K.note(D, "2026-12-31", "c", "");
ok(JSON.stringify(K.week(D, "2026-12-31")) === JSON.stringify([["2026-12-30", "b", "sign", 3], ["2026-12-31", "", "?", 1], ["2026-12-31", "c", "op", 1]]), "week: 25-31 December only " + JSON.stringify(K.week(D, "2026-12-31")));
let m = K.mine(D, () => true); ok(m.kind === "sign" && m.n === 5 && m.skills[0][0] === "b" && m.skills[1][0] === "a", "most frequent kind, worst skill first"); ok(K.mine(D, (id) => id === "c") === null, "one mistake is not enough"); ok(K.mine({}, () => true) === null, "new student");
K.note(D, "2026-12-31", "b", S); K.done(D, "sign", "2026-12-31"); ok(K.mine(D, () => true) === null, "worked through: the card goes away"); ok(K.week(D, "2026-12-31").some((r) => r[2] === "sign") && K.week(D, "2026-12-31").every((r) => r.length === 4 && /^2026/.test(r[0])), "the teacher still sees the week");
for (let i = 0; i < 3; i++) K.note(D, "2026-12-31", "b", S); m = K.mine(D, () => true); ok(m && m.n === 3, "repeated 3 times again: back");
let big = {}; for (let i = 0; i < 500; i++) K.note(big, "2026-12-31", "s" + i, S); ok(Object.keys(big["2026-12-31"]).length === 80 && K.week(big, "2026-12-31").length === 60, "size is limited");
ok(K.queue([["a", 5]]).length === 5 && K.queue([["a", 5], ["b", 1]]).length === 6 && K.queue([1, 2, 3, 4, 5, 6].map((x) => ["s" + x, 1])).length === 8 && new Set(K.queue([1, 2, 3, 4, 5, 6].map((x) => ["s" + x, 1]))).size === 4, "5-8 questions from at most 4 skills");
// ---- can the question lead to this mistake?
const num = (text, a) => ({ type: "number", text, fields: [{ answer: a, unit: "", label: "" }], mistakes: [] });
ok(K.possible(E, num("Есептеңіз: 2 + 3 · 4", 14), "order") && !K.possible(E, num("Есептеңіз: 56 + 27", 83), "order") && K.possible(E, num("Есептеңіз: 56 + 27", 83), "op"), "order of operations needs two operations");
ok(K.possible(E, { type: "choice", text: "", answer: 5, options: [5, 8], msgs: { 8: O } }, "op") && !K.possible(E, { type: "choice", text: "", answer: 5, options: [5, 8], msgs: { 8: O } }, "sign"), "written hints");
// ---- the class (all numbers counted by hand). T = 31 December: the week is 25-31
const R = [{ id: "A", p: { mk: [["s1", 10, 5, [[tag(S), 3]]], ["s2", 5, 2, [[tag(O), 2]]]], mw: [["2026-12-30", "s1", "sign", 2], ["2026-12-31", "s3", "sign", 1], ["2026-12-31", "", "?", 4]] } },
  { id: "B", p: { mk: [["s3", 9, 4, [[tag("Теріс санның минусы ескерілмеген сияқты: таңбаларын тексер."), 4]]]], mw: [["2026-12-25", "s3", "sign", 1], ["2026-12-26", "s2", "op", 7], ["2026-12-24", "s2", "op", 9]] } }, // the 24th is outside
  { id: "C", p: { mk: [["s2", 4, 1, [[tag(O), 1]]]] } }, { id: "D", p: { mw: [] } }];
const W = K.classTop(R, "2026-12-31"), A = K.classTop(R, "2026-12-31", { all: true });
ok(W.from === "2026-12-25" && W.dated === 3 && W.wrong === 15 && W.known === 11 && W.students === 2, "week totals " + JSON.stringify([W.from, W.dated, W.wrong, W.known, W.students]));
ok(W.lines.length === 2 && W.lines[0].key === "sign" && W.lines[0].stu === 2 && W.lines[0].n === 4 && JSON.stringify(W.lines[0].skills) === '[["s3",2,2],["s1",2,1]]', "one line over two skills; more students comes first"); ok(W.lines[1].key === "op" && W.lines[1].n === 7 && W.lines[1].stu === 1, "old day not counted");
ok(A.wrong === 12 && A.lines.length === 2 && A.lines.every((l) => l.stu === 2) && A.lines[0].key === "sign" && A.lines[0].n === 7 && A.lines[1].n === 3, "whole time from the cumulative counters: different texts, one kind");
ok(K.classTop([{ id: "X", p: {} }], "2026-12-31").dated === 0 && !K.classTop([], "2026-12-31").lines.length, "old reports, no reports"); ok(JSON.stringify(K.hwSkills([["ph01-1", 3], ["m1-1", 2], ["ph01-2", 1], ["ph99-9", 1]], (id) => id !== "ph99-9")) === '["ph01-1","ph01-2"]', "one homework = one subject, known skills only");
// ---- a second device: the week in the cloud report is added to what this device knows
const L = { progress: {}, stats: {}, days: [], secs: {}, hw: {}, mk: {}, mkd: { "2026-12-30": { "a|sign": 1 } }, placement: {}, rewards: {}, badges: {} };
require("../sync.js").merge(L, { mw: [["2026-12-30", "a", "sign", 3], ["2026-12-31", "", "?", 2]] }, "2026-12-31"); ok(L.mkd["2026-12-30"]["a|sign"] === 3 && L.mkd["2026-12-31"]["|?"] === 2, "sync: larger count wins, nothing is doubled");
if (!process.exitCode) console.log("OK " + n + " checks");
