// Teaching methods the engine can use to help a student recover from a wrong answer.
// A registry set opts in with  "recovery": { "worked_steps": "<method>", "fresh_variant": "<method>" }.
// Methods only change numbers. Wording (prompt, fill_prompt, ...) always comes from the
// approved exercise unchanged.
window.SanzholMethods = (() => {
  // "Make 10": a + b = a + (10 - a) + rest = 10 + rest.
  const makeTen = {
    parts(a, b) {
      const first = 10 - a;
      return { first, rest: b - first, answer: a + b };
    },

    // Short lines shown after an answer, e.g. ["8 + 2 = 10", "10 + 3 = 13"].
    steps(q) {
      const { first, rest, answer } = makeTen.parts(q.a, q.b);
      return [`${q.a} + ${first} = 10`, `10 + ${rest} = ${answer}`];
    },

    // One-line summary, e.g. "8 + 5 = 8 + 2 + 3 = 10 + 3 = 13".
    summary(q) {
      const { first, rest, answer } = makeTen.parts(q.a, q.b);
      return `${q.a} + ${q.b} = ${q.a} + ${first} + ${rest} = 10 + ${rest} = ${answer}`;
    },

    // Every number pair a fresh question can use: [a, b] with a first addend of 6-9 and
    // a sum above 10 (so both parts of the "make 10" steps are at least 1).
    // The lesson draws from this list and the question gallery shows it, so they always agree.
    pool() {
      const pairs = [];
      for (let a = 6; a <= 9; a++) {
        for (let b = 11 - a; b <= 9; b++) pairs.push([a, b]);
      }
      return pairs;
    },

    // A new question of the same type with numbers the student hasn't seen in this lesson.
    // usedPairs: Set of "a+b" strings already shown.
    variant(q, usedPairs) {
      const pairs = makeTen.pool().filter(([a, b]) => !usedPairs.has(`${a}+${b}`));
      if (!pairs.length) return null;
      const [a, b] = pairs[Math.floor(Math.random() * pairs.length)];
      const { first, rest, answer } = makeTen.parts(a, b);
      const base = { ...q, a, b, answer, variantOf: q.variantOf || q.id, id: undefined };
      if (q.type === "make_ten_steps") return { ...base, complement: first, rest };
      if (q.type === "ten_frame") return { ...base, fill: first, left: rest };
      if (q.type === "input") return base;
      if (q.type === "choice" || q.type === "visual") {
        const options = [...new Set([answer, answer - 1, answer + 1, Math.abs(a - b)])];
        while (options.length < 4) options.push(answer + options.length);
        return { ...base, options: options.sort(() => Math.random() - 0.5) };
      }
      return null;
    },
  };

  const methods = { make_ten: makeTen };
  return { get: (name) => methods[name] || null };
})();
