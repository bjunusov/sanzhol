# Skill generator format

One file per skill in `practice/content/skills/<id>.json`, listed in `content/index.json`.
Every question the student sees is *generated* from this file, and every answer is *calculated*
by the engine — nobody types an answer key by hand.

```
id, title, source        // source = the original file, e.g. "as01.3 (Бірлескен жұмыс)"
params   { name: {pick:[...]} | {int:[lo,hi], step?:n} }   // random inputs (pick values may be objects)
where    [ "expr", ... ]       // every expression must be true, else numbers are re-drawn
derive   { name: "expr" }      // computed values, in order, may use params and earlier derived values
variants [ ... ]               // each question uses one variant at random
```

Text templates use `{name}` or `{obj.field}`; numbers print with a decimal comma. Expressions are
JavaScript (`a*b/(a+b)`, `Math.round(x)`), they see params and derived values.

## Variant types

| type | student does | fields |
|---|---|---|
| `number` | types one or more numbers | `fields:[{label?, unit?, answer:"expr"}]` |
| `choice` | taps one of 4 options | `answer:"expr"`, `distractors:["expr",...]` (typical mistakes), `unit?` |
| `text` | taps one text option (e.g. who is faster) | `options:["{n1}","{n2}","Екеуі де тең"]`, `answerIndex:"expr"` (index of the right option, 0-based; use `where`/`derive` so it is computed, e.g. `a<b?0:1`), `shuffle?:false` |
| `order` | taps solution steps in the right order | `steps:["text with {vars}", ...]` (written in the CORRECT order) |

All variants: `text`, optional `explain` (shown after the answer, in plain words).

## Mistake hints (optional, shown after a wrong answer as "💡 Ықтимал қате")

- `choice` variants: `hints: ["msg or empty", ...]`, same length and order as `distractors`; `hints[i]` explains the likely error behind `distractors[i]` and names the right step.
- `number` variants: `mistakes: [{"field":0, "answer":"expr", "msg":"text"}]`: if the typed number in that field equals the expression, the message is shown.
- Messages are one short Kazakh sentence and may use `{vars}`. Leave a hint empty when the cause is unclear. Never reveal the correct answer.
- Content Studio edits `distractors` as text lines; if you add, remove or reorder distractors there, re-check `hints` (they match by position).

## Rules

- Make numbers "nice": use `where` so answers are whole or one-decimal numbers.
- Distractors should be real mistakes (forgot to convert units, added instead of multiplied...).
- Kazakh grammar: names stay in the nominative; if a word needs a case ending that depends on the
  noun, store the right form in the `pick` object (`job.acc`, `job.verb`).
- Run `node practice/tools/check-skills.js` after every change. It must print `All skills OK`.
- Skills made by an agent are **drafts** until a teacher has read a sample of questions.
