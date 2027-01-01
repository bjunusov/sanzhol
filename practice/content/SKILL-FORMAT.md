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

`strict: true` (optional, top level): typed numbers must match exactly (used by physics, where 0,05 and 0,06 differ).
Without it a typed number may be off by 0,01.

## Variant types

| type | student does | fields |
|---|---|---|
| `number` | types one or more numbers | `fields:[{label?, unit?, answer:"expr"}]` |
| `choice` | taps one of 4 options | `answer:"expr"`, `distractors:["expr",...]` (typical mistakes), `unit?` |
| `text` | taps one text option (e.g. who is faster) | `options:["{n1}","{n2}","Екеуі де тең"]`, `answerIndex:"expr"` (index of the right option, 0-based; use `where`/`derive` so it is computed, e.g. `a<b?0:1`), `shuffle?:false` |
| `order` | taps solution steps in the right order | `steps:["text with {vars}", ...]` (written in the CORRECT order) |

All variants: `text`, optional `explain` (shown after the answer, in plain words), optional `figure` (a picture, see below).

## Mistake hints (optional, shown after a wrong answer as "💡 Ықтимал қате")

- `choice` variants: `hints: ["msg or empty", ...]`, same length and order as `distractors`; `hints[i]` explains the likely error behind `distractors[i]` and names the right step.
- `text` variants: `hints: [...]`, same length and order as `options`; `""` for the right option.
- `number` variants: `mistakes: [{"field":0, "answer":"expr", "msg":"text"}]`: if the typed number in that field equals the expression, the message is shown.
- Messages are one short Kazakh sentence and may use `{vars}`. Leave a hint empty when the cause is unclear. Never reveal the correct answer.
- Slips that can be computed from the question itself (other operation, order of operations, brackets, sign, comma) are recognised automatically; write hints for the mistakes that are special to the skill.
- Content Studio edits `distractors` as text lines; if you add, remove or reorder distractors there, re-check `hints` (they match by position).

## Pictures (`figure`, optional, on any variant)

A description of a picture, drawn under the question text by `practice/figure.js` (practice, tests, printing, preview).
It is data only: no HTML or SVG. The numbers come from the same `params`/`derive` as the question, so the picture always matches it.

- **Number field:** a number or a formula in quotes (`3`, `"a+2"`, `"-b"`). A list of points may also be one formula that returns a list.
- **Text field:** a template (`"A"`, `"{a} см"`, `"?"`). `(3/4)` and `2(1/3)` are drawn stacked. 40 characters at most.
- **Yes/no field:** `true`, `false` or a formula (`"a>0"`).
- `alt` (any type, optional): a short Kazakh description for screen readers. Do not put the answer in it.
- A misspelled field, a point outside the grid or a broken number is an error in `check-skills.js`.
- **Do not let the picture give the answer away** (e.g. asking for point A's number: number only 0 and 1 with `numbers`, label the point just `A`).
- Angles are in degrees, counter-clockwise, 0 = to the right; `y` grows upward.

### `numberline`
`from`, `to` (required); `step` (tick spacing, default 1, at most 60 ticks); `numbers: [..]` (number only these; without it ticks are numbered automatically);
`points: [{x, label?, open?}]`; `intervals: [{from?, to?, fromOpen?, toOpen?}]` (leave out `from` or `to` for a ray; `open` = hollow end).

```json
"figure": { "type": "numberline", "from": -6, "to": 6, "numbers": [0, 1], "points": [{ "x": "a", "label": "A" }, { "x": "-a", "label": "B" }] }
"figure": { "type": "numberline", "from": "a-3", "to": "a+5", "intervals": [{ "from": "a", "fromOpen": true }] }
```

### `plane` (coordinate plane and graphs)
`x: [min,max]`, `y: [min,max]` (required); `step`, or `xStep`/`yStep` for different scales (40 cells at most per side); `grid` (default true);
`xName`, `yName`; `points: [{x, y, label?, open?}]`; `segments: [{from:[x,y], to:[x,y], label?, dashed?}]`;
`lines: [{through:[[x,y],[x,y]], label?, dashed?}]` (drawn to the edges); `polygons: [{points:[[x,y],..], labels?, fill?}]`;
`graphs: [{points:[[x,y],..], label?, dashed?}]` (a broken line). Keep every point inside the grid.

```json
"figure": { "type": "plane", "x": [-6, 6], "y": [-6, 6], "points": [{ "x": "a", "y": "b", "label": "A" }] }
"figure": { "type": "plane", "x": [0, 6], "y": [0, "5*v"], "yStep": "v", "xName": "t, сағ", "yName": "s, км", "graphs": [{ "points": [[0, 0], [2, "2*v"], [3, "2*v"], [5, "4*v"]] }] }
```

### `shape` (angles, lines, polygons, circles)
`items`: a list drawn in your own units; the picture is scaled to fit. Each item has a `kind`:

| kind | fields |
|---|---|
| `polygon` | `points`, `vertices?` (letters), `sides?` (label of side 1→2, 2→3, ...; `""` = none), `fill?`, `dashed?` |
| `segment` | `from`, then `to` or `angle`+`length`; `label?`, `ends?: ["A","B"]`, `dashed?` |
| `line` | `through` (its middle), `angle`, `length`, `ends?`, `dashed?` |
| `ray` | `from`, `angle`, `length`, `label?`, `dashed?` (has an arrow) |
| `angle` | `at` (vertex), `from`, `to` (degrees), `label?`, `right?` (90° square), `size?` (radius on screen, 24), `fill?` |
| `circle` | `center`, `r`, `label?`, `fill?`, `dashed?` |
| `sector` | `center`, `r`, `from`, `to`, `label?`, `fill?` (shaded unless false) |
| `ring` | `center`, `r` (inner), `R` (outer), `fill?` (shaded unless false) |
| `point` | `at`, `label?`, `dir?` (side of the label, degrees) |
| `text` | `at`, `text` |

```json
"figure": { "type": "shape", "items": [
  { "kind": "line", "through": [0, 0], "angle": 0, "length": 10 }, { "kind": "line", "through": [0, 0], "angle": "a", "length": 10 },
  { "kind": "angle", "at": [0, 0], "from": 0, "to": "a", "label": "{a}°" }, { "kind": "angle", "at": [0, 0], "from": 180, "to": "180+a", "label": "x" } ] }
"figure": { "type": "shape", "items": [{ "kind": "polygon", "points": [[0, 0], ["a", 0], ["a", "b"], [0, "b"]], "sides": ["{a} см", "{b} см"], "fill": true }] }
"figure": { "type": "shape", "items": [{ "kind": "circle", "center": [0, 0], "r": 5 }, { "kind": "segment", "from": [0, 0], "angle": 30, "length": 5, "label": "{r} см" }, { "kind": "point", "at": [0, 0], "label": "O", "dir": 220 }] }
```
Draw the true proportions when you can (`"a"`, `"b"` as coordinates); if the numbers differ a lot, use fixed coordinates and only change the labels.

### `bar` and `pie` (charts)
`bar`: `bars: [{label, value, text?}]` (1-10, values ≥ 0); `yStep?`, `yName?`, `values: false` hides the numbers above the bars.
`pie`: `slices: [{label, value, text?}]` (2-8, labels 11 letters at most); `show`: `"percent"` (default), `"value"` or `"none"`.
`text` replaces the shown number of one bar or slice (e.g. `"?"`).

```json
"figure": { "type": "bar", "yName": "оқушы", "bars": [{ "label": "5А", "value": "a" }, { "label": "5Ә", "value": "b" }, { "label": "5Б", "value": "c", "text": "?" }] }
"figure": { "type": "pie", "show": "percent", "slices": [{ "label": "Алма", "value": "a" }, { "label": "Алмұрт", "value": "100-a", "text": "?" }] }
```

## Rules

- Make numbers "nice": use `where` so answers are whole or one-decimal numbers.
- Distractors should be real mistakes (forgot to convert units, added instead of multiplied...).
- Kazakh grammar: names stay in the nominative; if a word needs a case ending that depends on the
  noun, store the right form in the `pick` object (`job.acc`, `job.verb`).
- Run `node practice/tools/check-skills.js` after every change. It must print `All skills OK`.
- Skills made by an agent are **drafts** until a teacher has read a sample of questions.

## How a slash is drawn (`mathtext.js`)
- `(3/4)`, `2(1/3)`, `√3/2` and `((x + 1)/2)` are stacked. `(x + π/6)` with spaces round + or − stays a bracket with a sum inside.
- To get one fraction from a sum, give the sum its own brackets: `((x + 1)/2)`, never `(x + 1/2)`.
