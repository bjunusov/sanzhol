// Санжол: kinds of mistakes. The "💡 Ықтимал қате" hints are thousands of different sentences; here a hint text becomes one of a few KINDS with a Kazakh name,
// so that the same mistake in different skills is counted together. A text that fits no rule stays separate (key "~" + text). Used by app.js (daily counts on the
// student's device, "Қателеріммен жұмыс") and by mistakes-insight.html (top mistakes of the class). Tested by practice/tools/test-mistake-kinds.js.
(() => {
  // [id, name, advice, what the hint says]. The first rule that fits wins: special topics first, general words last.
  const KINDS = [
    ["order", "Амалдар реті шатасқан", "Алдымен көбейту мен бөлу, содан кейін қосу мен азайту.", /амалдар(дың)? рет|амалдарды рет/],
    ["bracket", "Жақшаны ашу қатесі", "Жақша алдындағы сан мен таңба жақшадағы әр мүшеге қатысты.", /жақша сырт|жақшан(ы|ың) (алдын|сырт|ескер|аш|іш)|жақшаларды қайта аш|жақшаны (дұрыс )?аш/],
    ["prop", "Тура және кері пропорция шатасқан", "Бір шама артқанда екіншісі арта ма, кеми ме — алдымен соны анықта.", /(тура|кері) пропорци|пропорцияны кері/],
    ["ineq", "Теңсіздіктің белгісі немесе шеткі саны", "Теріс санға бөлгенде белгі бұрылады; шеткі сан кіре ме — тексер.", /теңсіздік (белгі|таңба)|теңсіздіктің (белгі|таңба)|^(?!жауабың өте жақын).*шеткі (сан|нүкте)|қатаң теңсіздік/],
    ["avgspeed", "Орташа жылдамдықты шатастыру", "Бүкіл жолды бүкіл уақытқа бөл.", /орташа жылдамдық/],
    ["gcdlcm", "ЕҮОБ пен ЕКОЕ шатасқан", "ЕҮОБ — ортақ бөлгіш, ЕКОЕ — ортақ еселік.", /ортақ еселі.*ортақ бөлгіш|ортақ бөлгіш.*ортақ еселі|ортақ (еселік|бөлгіш), бірақ ең|ортақ (бөлгішті|еселікті) тапқан/],
    ["area", "Аудан мен периметр шатасқан", "Периметр — қабырғалар қосындысы, аудан — көбейтінді.", /аудан.*периметр|периметр.*аудан/],
    ["count", "Таңдау реті мен қайталануы ескерілмеген", "Рет маңызды ма, қайталауға бола ма — алдымен соны анықта.", /таңдау реті|мұнда қайталауға|көрсеткіші ауысып/],
    ["radius", "Радиус пен диаметр шатасқан", "Диаметр — екі радиус.", /диаметр.*радиус|радиус.*диаметр/],
    ["power", "Дәреже көбейтумен шатасқан", "Квадрат — санды өзіне көбейту, 2-ге көбейту емес.", /(квадраттау|кубқа шығару) — санды|дәрежені көбейту|квадрат — #-ге көбейту емес|көбейту емес, дәреже|түбір алу #-ге бөлу емес/],
    ["percent", "Пайызды қолдану қатесі", "Пайызды санға тікелей қоспа: алдымен сол санның пайызын тап.", /пайызды(ң)? (жай |санға |санның )?(тікелей |өзіндей )?қос|пайыздарды (жай )?қос|пайызды (санға|саннан) тікелей|пайызын табу керек|пайызына бөлеміз|пайыз санына бөл/],
    ["mixed", "Аралас санды түрлендіру қатесі", "Бүтін бөлігін бөлімге көбейтіп, алымын қос.", /аралас сан/],
    ["fraction", "Бөлшектерді ортақ бөлімге келтіру қатесі", "Ортақ бөлімге келтіргенде алымын да көбейт; бөлімдерін қоспа.", /ортақ бөлім|бөлімдерін (қоспа|азайтпа|қосуға)/],
    ["units", "Өлшем бірлігін айналдыру ұмытылған", "Есептемес бұрын барлығын бір өлшем бірлігіне келтір.", /(метр|грамм|килограмм|тонна|сағат|минут|секунд|литр)[а-яәіңғүұқөһ]* .*(айналдыр|түрлендір)|(өлшем )?бірлі(гін|ктерін|ктерді|кке) .*(айналдыр|келтір)|# сағатта # емес/],
    ["comma", "Үтірдің немесе нөлдердің орны қате", "Үтір неше орынға жылжитынын, неше нөл болатынын сана.", /үтір|нөлдер(дің)? сан|нөл (жазыл|жетісп)/],
    ["carry", "Разрядтан ауысқан бірлік ұмытылған", "Бағандап есепте: ауысқан және қарызға алған бірлікті белгілеп отыр.", /разряд.*(қарыз|ауысқан|асқан|өткен|алған|көшетін)|қарыз(ға)? ал|қарыз алған|(ондық|жүздік)қа ауысқан/],
    ["op", "Басқа амал орындалған", "Не істеу керек: қосу, азайту, көбейту әлде бөлу? Шартын қайта оқы.", /(қосу|азайту|алу|шегеру|көбейту|бөлу) емес|(қосу|азайту|көбейту|бөлу)(дың|дің)? орнына|(қосу|азайту|көбейту|бөлу) керек еді|айырманы қосуға болмайды|көбейтпей, бөлу|бөлмей, көбейту|қоспай, (азайту|көбейту)|басқа амал|қай амалды|амал(дың|дардың)? (таңба|белгісіне)/],
    ["sign", "Плюс пен минус таңбасы қате", "Әр санның алдындағы таңбаны қайта қара.", /таңба(?!лы)|минус|қарама-қарсы сан/],
    ["swap", "Сандардың орны немесе реті ауысқан", "Нені неге бөлетініңді және ретін тексер.", /(реті|орны|орындары) (ауыс|мен таңб)|бөлшек аударыл|нені неге бөл|орнын ауыстыр/],
    ["unfinished", "Бір қадам қалып қойған немесе ұмытылған", "Жауап жазбас бұрын барлық қадам орындалғанын тексер.", /аралық нәтиже|бір (бөліктің|үлестің) мәні|соңғы амал|қалды\.?$|қысқартуға болады|ұмыт/],
    ["other", "Сұралған шама емес, басқасы табылған", "Сұрақты қайта оқы: нақты нені табу керек?", /қалған бөлі[гк]|басқа шама|сұрақты қайта оқы|есептің шартында берілген|^жауабың екі есе|^бұл (—|–|-|тек) |^бұл (бүкіл|толық) |^бұл .* ғана|өзгеріс мөлшері|таптың|таптыңыз/],
    ["calc", "Есептеудегі ұсақ қате", "Есептеуді кері амалмен тексер.", /есепте(у|п)(ді|іңді)? (разряд бойынша )?(қайта )?тексер|өте жақын|екі цифрдың орны|көбейтуді тексер|көбейтіп тексер|бөлуді қайта тексер|разрядтың цифрын қайта|(ондықтарды|бірліктерді) (қайта|тексер)/],
    ["part", "Жауаптың бір бөлігі ғана қате", "Әр ұяшықтағы жауапты бөлек тексер.", /жауабын ғана түзет|бүтін бөлігін қайта тексер/],
    ["base", "Бөлік басқа саннан алынған", "Бөлшек немесе пайыз қай саннан алынатынын шарттан тап.", /(барлы[қғ]\S*|бүкіл|жаңа|бірінші|бастапқы|бұрынғы) .{0,40}(алдың|есептедің): .{0,80}(алынады|есептеледі)|(қалдықтан|қалғаннан|шыққан саннан|шыққан бөліктен) (алынады|есептеледі)/],
  ].map(([id, name, tip, re]) => ({ id, name, tip, re }));
  const BY = Object.fromEntries(KINDS.map((k) => [k.id, k]));
  const LANG = (sid) => /^kz/.test(sid || ""); // Kazakh language skills: "таңба", "орны" mean other things there, so nothing is grouped
  const clean = (t) => String(t || "").replace(/<[^>]*>/g, "").replace(/[0-9]+([.,][0-9]+)?/g, "#").replace(/\s+/g, " ").trim(); // the same cleaning as mkTag in app.js
  // hint text -> kind id, or "" when no rule fits
  // wider rules for the hints written skill by skill; tried only when no rule above fits
  const MORE = [
    ["units", /(сағат|минут|секунд|тәулік|апта|метр|грамм|\d (км|м|см|мм|кг|г|т|л|ц|га)(-ді|-ны|-да|-де)?)\S* .{0,24}деп алдың/],
    ["swap", /ауыстырып (ал|жаз)|шатастыр|керісінше|кері (бөл|жаз)|аударылып|екеуінің орнын/],
    ["mixed", /бүтін бөлі[гк].{0,30}бөлімге көбейт|бұрыс бөлшекке айналдыр|бөлшекке қате айналдыр/],
    ["op", /(қос|азайт|шегер|көбейт|бөл|арттыр)[а-яәіңғүұқөһ]* (жібер|ал)д[ыі]ң/],
    ["op", /(қос|азайт|шегер|көбейт|бөл)[а-яәіңғүұқөһ]*(дың|дің|тың|тің)(:|,|\.| )|(азайтпай|қоспай|шегермей|көбейтпей|бөлмей),|орташасын алдың|жай ортасын/],
    ["unfinished", /ұмыт|ескермедің|санамадың|(алма|есептеме|қоспа|бөлме|азайтпа|көбейтпе|шегерме)дың|(алме|есептеме|бөлме|көбейтпе|шегерме)дің|тек .{0,60}(таптың|алдың|есептедің|санадың)|қалып қой|тағы бір қадам/],
    ["other", /^бұл( |—|–|-).{0,80}(:|,|\.)|таптың/],
    ["calc", /артық (сана|ал|шық)|кем (сана|шық)|екі рет (сана|қос)|қайта сана|тексер/],
  ];
  function kindOf(text, sid) { if (LANG(sid)) return ""; const t = clean(text).toLowerCase(), k = t && KINDS.find((x) => x.re.test(t)); if (k) return k.id; const m = t && MORE.find((x) => x[1].test(t)); return m ? m[0] : ""; }
  // hint text -> what is counted: the kind id, "~short text" for an unknown text, "?" when there was no hint at all
  const keyOf = (text, sid) => kindOf(text, sid) || (clean(text) ? "~" + clean(text).slice(0, 60) : "?");
  const nameOf = (key) => (BY[key] ? BY[key].name : key[0] === "~" ? key.slice(1).replace(/#/g, "…") + (key.length > 60 && !/[.!?]$/.test(key) ? "…" : "") : "");
  const tipOf = (key) => (BY[key] ? BY[key].tip : "");

  // ---- the student's own log: { "2026-12-31": { "skill|key": count } } for the last KEEP days, plus ok = { kind: [day, count that day] } = worked through
  const KEEP = 14, dayBefore = (day, n) => new Date(Date.parse(day + "T12:00:00Z") - n * 864e5).toISOString().slice(0, 10), DAY = /^\d{4}-/;
  function note(D, day, sid, hint) {
    const key = keyOf(hint, sid), k = key === "?" ? "|?" : sid + "|" + key, d = (D[day] ||= {}); // without a known cause only the number matters
    if (d[k] || Object.keys(d).length < 80) d[k] = (d[k] || 0) + 1;
    for (const x of Object.keys(D)) if (DAY.test(x) && x <= dayBefore(day, KEEP)) delete D[x];
    return D;
  }
  const rowsOf = (D) => Object.keys(D).filter((x) => DAY.test(x)).flatMap((day) => Object.entries(D[day]).map(([k, n]) => { const i = k.indexOf("|"); return [day, k.slice(0, i), k.slice(i + 1), n]; }));
  // what travels in the cloud report: [[day, skill, key, count]] of the last 7 days, at most 60 rows. No names, no question texts, no answers.
  const week = (D, today) => rowsOf(D).filter((r) => r[0] > dayBefore(today, 7) && r[0] <= today).sort((a, b) => b[3] - a[3] || (a[0] < b[0] ? 1 : -1)).slice(0, 60);
  // the student's most frequent kind: { kind, n, skills: [[id, count]] } or null when nothing was repeated `min` times. here(id) = the skill can be practised now
  function mine(D, here, min = 3) {
    const by = {}, ok = D.ok || {};
    for (const [day, sid, key, n] of rowsOf(D)) {
      if (!BY[key] || !here(sid) || (ok[key] && day < ok[key][0])) continue;
      const k = (by[key] ||= { kind: key, n: 0, sk: {} }); k.n += n; k.sk[sid] = (k.sk[sid] || 0) + n;
    }
    for (const key in by) if (ok[key] && D[ok[key][0]]) by[key].n -= ok[key][1]; // mistakes made that day before the set was finished
    const top = Object.values(by).filter((k) => k.n >= min).sort((a, b) => b.n - a.n)[0];
    return top ? { kind: top.kind, n: top.n, skills: Object.entries(top.sk).sort((a, b) => b[1] - a[1]) } : null;
  }
  function done(D, kind, day) { (D.ok ||= {})[kind] = [day, Object.entries(D[day] || {}).filter(([k]) => k.endsWith("|" + kind)).reduce((u, x) => u + x[1], 0)]; return D; }
  // queue of 5-8 questions: the skills with most of these mistakes, taking turns
  function queue(skills) { const s = skills.slice(0, 4).map((x) => x[0]), n = [0, 5, 6, 6, 8][s.length]; return Array.from({ length: n }, (_, i) => s[i % s.length]); }
  // can this question lead to that kind of mistake? Looks at the written hints and tries typical wrong answers. E = engine
  function possible(E, q, kind, sid) {
    const is = (t) => t && kindOf(t, sid) === kind;
    if (Object.values(q.msgs || {}).some(is) || (q.mistakes || []).some((m) => is(m.msg))) return true;
    if (q.options) return q.options.some((o) => !E.check(q, o) && is(E.diagnose(q, o)));
    if (!q.fields || q.fields.length !== 1) return false;
    const a = q.fields[0].answer, N = (String(q.text).match(/\d+(?:,\d+)?/g) || []).slice(0, 5).map((x) => +x.replace(",", ".")), C = kind === "sign" ? [] : [2 * a, a / 2]; // "−a" would fit every question
    for (const x of N) for (const y of N) C.push(x + y, x - y, x * y, x / y); // one step only, or another operation
    if (N.length > 2) C.push((N[0] + N[1]) * N[2], (N[0] - N[1]) * N[2], N[0] * N[1] + N[2], N[0] - N[1] + N[2], N[0] - N[1] - N[2]);
    return C.some((x) => Number.isFinite(x) && x > 0 && is(E.diagnose(q, [E.fmt(x)])));
  }

  // ---- the class. recs: every student's LATEST report [{ id, p: { mw, mk } }]. o.all = the whole time (from the cumulative mk counters), otherwise the last 7 days
  // -> { from, students, dated (reports that carry days), wrong, known, lines: [{ key, name, tip, n, stu, skills: [[id, count, students]] }] }: most students first
  function classTop(recs, today, o = {}) {
    const from = dayBefore(today, 6), L = {}; let dated = 0, wrong = 0, known = 0; const who = new Set();
    const add = (r, sid, key, n) => {
      const k = (L[key] ||= { key, name: nameOf(key), tip: tipOf(key), n: 0, S: new Set(), sk: {} }), s = (k.sk[sid] ||= [0, new Set()]);
      k.n += n; k.S.add(r.id); s[0] += n; s[1].add(r.id); known += n;
    };
    for (const r of recs) {
      const p = r.p || {}; if (Array.isArray(p.mw)) dated++;
      if (o.all) for (const [sid, , w, tags] of p.mk || []) { wrong += w; if (w) who.add(r.id); for (const [t, n] of tags || []) add(r, sid, keyOf(t, sid), n); }
      else for (const [day, sid, key, n] of p.mw || []) if (day >= from && day <= today) { wrong += n; who.add(r.id); if (key !== "?") add(r, sid, key, n); }
    }
    const lines = Object.values(L).filter((k) => k.n >= 2).map((k) => ({ key: k.key, name: k.name, tip: k.tip, n: k.n, stu: k.S.size, skills: Object.entries(k.sk).map(([id, s]) => [id, s[0], s[1].size]).sort((a, b) => b[2] - a[2] || b[1] - a[1]) }));
    return { from, students: who.size, dated, wrong, known, lines: lines.sort((a, b) => b.stu - a.stu || b.n - a.n) };
  }
  // skills for one homework: one subject only (a homework opens in one subject), at most 5
  const subj = (id) => (/^(ph|kz)\d/.exec(id) || ["", "m"])[1];
  const hwSkills = (skills, has) => { const l = skills.map((x) => x[0]).filter(has); return l.filter((id) => subj(id) === subj(l[0])).slice(0, 5); };

  const api = { KINDS, kindOf, keyOf, nameOf, tipOf, note, week, mine, done, queue, possible, classTop, hwSkills };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else window.SZKinds = api;
})();
