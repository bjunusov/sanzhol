// How a question looks. The lesson screen (app.js) and the question gallery (js/gallery.js)
// both draw questions through this file, so the gallery always shows exactly what a student sees.
// Pure: it returns HTML and touches nothing else. Uses ICON and mascot() from app.js at call time.
//
// st (state): { choice, active, live, reveal }
//   choice  null / number / array of numbers (for multi-blank types) - what is filled in so far
//   active  index of the blank the keypad types into
//   live    true on the lesson screen (adds the id the lesson uses to update the blank)
//   reveal  true in the gallery: show the correct values and mark the right option
window.SanzholQuestionView = (() => {
  // Question types answered by filling several blanks in order: the exercise fields they check.
  const MULTI_BLANKS = {
    make_ten_steps: ["complement", "rest", "answer"],
    ten_frame: ["fill", "left"],
  };

  const TYPE_NAMES = {
    choice: "Жауап таңдау",
    visual: "Суретпен санау",
    input: "Жауап жазу",
    missing: "Белгісіз санды табу",
    story: "Мәтінді есеп",
    make_ten_steps: "10-ға дейін толықтыру (қадамдар)",
    ten_frame: "Он ұяшық",
  };

  // The values that make a question correct: an array for multi-blank types, else one number.
  function correctChoice(q) {
    const blanks = MULTI_BLANKS[q.type];
    return blanks ? blanks.map((k) => q[k]) : q.answer;
  }

  function blankHTML(q, st, i) {
    const v = st.choice[i];
    return `<button class="blank ${v !== null && v !== undefined ? "filled" : ""} ${i === st.active ? "active" : ""}" data-blank="${i}"
      aria-label="Бос орын ${i + 1}">${v ?? "?"}</button>`;
  }

  function equationHTML(q, st) {
    const v = st.choice;
    const blank = `<span class="blank ${v !== null ? "filled" : ""}" ${st.live ? 'id="blank"' : ""}>${v ?? "?"}</span>`;
    if (q.type === "missing") return `<div class="equation">${q.a}<span class="op">+</span>${blank}<span class="op">=</span>${q.total}</div>`;
    return `<div class="equation">${q.a}<span class="op">+</span>${q.b}<span class="op">=</span>${blank}</div>`;
  }

  function tenFrameHTML(q) {
    const cells = Array.from({ length: 10 }, (_, i) =>
      `<span class="cell ${i < q.a ? "full" : ""}">${i < q.a ? q.item : ""}</span>`).join("");
    return `<div class="tenframe-wrap" aria-label="Он ұяшықта ${q.a}, бөлек ${q.b}">
      <div class="tenframe">${cells}</div><span class="group-plus">+</span><div class="group">${q.item.repeat(q.b)}</div>
    </div>`;
  }

  // The picture / equation part of the question (below the prompt).
  function bodyHTML(q, st) {
    if (q.type === "visual") {
      return `<div class="groups" aria-label="${q.a} алма және ${q.b} алма">
        <div class="group">${q.item.repeat(q.a)}</div><span class="group-plus">+</span><div class="group">${q.item.repeat(q.b)}</div>
      </div>
      <div class="equation" style="font-size:2.2rem">${q.a}<span class="op">+</span>${q.b}<span class="op">=</span><span class="blank ${st.choice !== null ? "filled" : ""}" ${st.live ? 'id="blank"' : ""}>${st.choice ?? "?"}</span></div>`;
    }
    if (q.type === "story") return `<div class="story">${mascot()}<div class="bubble">${q.text}</div></div>`;
    if (q.type === "make_ten_steps") {
      return `<div class="equation compact">${q.a}<span class="op">+</span>${q.b}<span class="op">=</span><span class="op">?</span></div>
        <div class="steps">
          <div class="step-row"><span class="step-n">1</span>${q.a}<span class="op">+</span>${blankHTML(q, st, 0)}<span class="op">=</span>10</div>
          <div class="step-row"><span class="step-n">2</span>10<span class="op">+</span>${blankHTML(q, st, 1)}<span class="op">=</span>${blankHTML(q, st, 2)}</div>
        </div>`;
    }
    if (q.type === "ten_frame") {
      return `${tenFrameHTML(q)}
        <div class="equation compact">${q.a}<span class="op">+</span>${q.b}<span class="op">=</span><span class="op">?</span></div>
        <div class="frame-questions">
          <div class="frame-q"><span>${q.fill_prompt}</span>${blankHTML(q, st, 0)}</div>
          <div class="frame-q"><span>${q.left_prompt}</span>${blankHTML(q, st, 1)}</div>
        </div>`;
    }
    return equationHTML(q, st);
  }

  // The way the student answers: a keypad (typed answers) or option buttons.
  // withKeypad false hides the keypad (the gallery shows the blanks instead).
  function answersHTML(q, st, withKeypad = true) {
    if (q.type === "input" || MULTI_BLANKS[q.type]) {
      if (!withKeypad) return "";
      const keys = [1, 2, 3, 4, 5, 6, 7, 8, 9, "", 0, "del"];
      return `<div class="keypad">${keys
        .map((k) =>
          k === "" ? `<span></span>` : k === "del"
            ? `<button data-key="del" aria-label="Өшіру">${ICON.back}</button>`
            : `<button data-key="${k}">${k}</button>`)
        .join("")}</div>`;
    }
    return `<div class="options">${q.options
      .map((o, i) => `<button class="option ${st.reveal && o === q.answer ? "right" : ""}" data-value="${o}" ${st.reveal ? "disabled" : ""}>
        <span class="key">${i + 1}</span>${o}</button>`)
      .join("")}</div>`;
  }

  return { MULTI_BLANKS, TYPE_NAMES, correctChoice, bodyHTML, answersHTML };
})();
