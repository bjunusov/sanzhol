# Санжол — new platform (v0.1)

Static site, no build step. Grades 5–6. Content lives in `content/`:

- `content/index.json` — grades and topics (add a topic here)
- `content/<topic>.json` — questions for one topic

A question is `{ "text", "answer", "options"?, "explanation"? }`.
With `options` the student taps a choice; without, they type the answer
(`answer` may be a list of accepted spellings; commas and dots both work for decimals).
Topics with `"sample": true` show an "үлгі" (sample) tag — remove it for real content.

Run locally: `cd practice && python3 -m http.server 8000` then open http://localhost:8000
