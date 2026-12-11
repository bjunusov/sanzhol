// ТЕСТІЛЕУ ТАҚЫРЫПТАРЫ / TOPICS. Мұғалім осы файлды өзгерте алады.
// To add a topic: copy one block in TOPICS and change title + make().
// make() returns one question: { text, answer, options? }
//   - with options  -> student taps a choice
//   - without       -> student types the number

const rnd = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const pick = (arr) => arr[rnd(0, arr.length - 1)];

// 4 different answer choices that include the right one
function choices(answer, lo = 0, hi = 99) {
  const set = new Set([answer]);
  let guard = 0;
  while (set.size < 4 && guard++ < 100) {
    const d = pick([-10, -2, -1, 1, 2, 10]);
    const v = answer + d;
    if (v >= lo && v <= hi) set.add(v);
  }
  return [...set].sort(() => Math.random() - 0.5);
}

const TOPICS = [
  {
    id: "tens-ones",
    title: "Ондықтар мен бірліктер",
    about: "Екі таңбалы сан: неше ондық, неше бірлік",
    make() {
      const t = rnd(1, 9), o = rnd(0, 9), n = t * 10 + o;
      const kind = rnd(1, 4);
      if (kind === 1) return { text: `${n} санында неше ондық бар?`, answer: t, options: choices(t, 0, 10) };
      if (kind === 2) return { text: `${n} санында неше бірлік бар (бірліктер разряды)?`, answer: o, options: choices(o, 0, 9) };
      if (kind === 3) return { text: `${t} ондық және ${o} бірлік = ?`, answer: n };
      const k = rnd(2, 9);
      return { text: `${k} ондық неше бірлікке тең?`, answer: k * 10 };
    },
  },
  {
    id: "add-sub-20",
    title: "20-ға дейін қосу және азайту",
    about: "Қосу мен азайту, 20-дан аспайтын сандар",
    make() {
      if (rnd(0, 1)) {
        const a = rnd(3, 12), b = rnd(2, 20 - a);
        return { text: `${a} + ${b} = ?`, answer: a + b, options: rnd(0, 1) ? choices(a + b, 0, 20) : undefined };
      }
      const a = rnd(8, 20), b = rnd(2, a - 1);
      return { text: `${a} − ${b} = ?`, answer: a - b, options: rnd(0, 1) ? choices(a - b, 0, 20) : undefined };
    },
  },
  {
    id: "word-problems",
    title: "Мәтінді есептер",
    about: "Қысқа есептер: қосу немесе азайту",
    make() {
      // name in the "-да/-де" form ("has"): Айгүлде, Бақытта, ...
      const names = ["Айгүлде", "Бақытта", "Даниярда", "Әселде", "Нұрланда", "Томириста"];
      const things = [["бауырсақ", "бауырсақ"], ["алма", "алма"], ["кітап", "кітап"], ["қарындаш", "қарындаш"]];
      const name = pick(names), [thing] = pick(things);
      if (rnd(0, 1)) {
        const a = rnd(5, 12), b = rnd(2, 8);
        return { text: `${name} ${a} ${thing} бар еді. Тағы ${b} ${thing} алды. Барлығы неше ${thing} болды?`, answer: a + b, options: choices(a + b, 0, 30) };
      }
      const a = rnd(10, 20), b = rnd(2, 9);
      return { text: `${name} ${a} ${thing} бар еді. ${b} ${thing} берді. Неше ${thing} қалды?`, answer: a - b, options: choices(a - b, 0, 30) };
    },
  },
];

const QUESTIONS_PER_ROUND = 10;
