# Sorting file format (exercises → atomic skills)

The `skill-sorter` agent turns a pile of source exercises into a **sorting file**: a list of atomic skills and, for
every exercise, which skill it belongs to. The teacher looks at it on the **Sorting Board** (a private page), changes
what she disagrees with, and only then do skill generators get built (`question-designer` agent).

**Source questions are never committed to the repository** (it is public). Sorting files live in the session
scratchpad or in the private board page, never under `practice/`.

```json
{
  "topic": "Бірлескен жұмыс",
  "grade": 6,                         // or null if unknown — never guess
  "source": "where the exercises came from (folder / file names)",
  "sections": [                       // REQUIRED. Name the structure the student sees: section -> subtopic (family) -> skill
    { "title": "Бөлшектермен негізгі амалдар",             // section = group of related families (Kazakh, short)
      "groups": [ { "id": "A01", "title": "Бөлшектерді қосу" } ] }  // subtopic = one family; id = the family code
  ],
  "skills": [
    {
      "code": "AS01.1",               // topic prefix + family number . skill number; ascending = easier → harder
      "title": "Тұрақты өнімділікпен өнім көлемін табу",   // Kazakh, starts with what the student DOES
      "summary": "One sentence: the single thing the student must be able to do.",
      "family": "AS01",               // the subtopic id (must appear in sections[].groups)
      "difficulty": 2,                // REQUIRED, 1-5 across the whole topic (see "Difficulty" below)
      "prereq": ["AS01.0"],           // optional: codes that should be mastered first
      "notes": ""
    }
  ],
  "questions": [
    {
      "id": "BJ2-P07-Q10",            // stable id; keep the source's own id if it has one
      "text": "the exercise exactly as written (remove student names / private data)",
      "options": ["A …", "B …"],      // optional
      "skill": "AS05.3",              // a code from "skills", or null = unassigned
      "origin": "set 2, page 7, question 10",
      "flags": ["incomplete"],        // optional: incomplete | ambiguous | duplicate | multi-skill | unsure
      "note": "why it is flagged / why this skill"
    }
  ]
}
```

## Sections, subtopics and difficulty (required for every topic)

- **Names are mine to give, in Kazakh, describing what is really inside** (not just the teacher's file title, which can
  be wrong for mixed files). Typically 3-5 sections per topic; a section holds 3-7 subtopics.
- **Difficulty 1-5 for every skill**, judged across the whole topic, not within its family:
  1 very easy (one step, same denominators) · 2 easy · 3 medium (mixed numbers, a few operations) ·
  4 hard (several operations, brackets, decimals mixed with fractions, long expressions) ·
  5 very hard (big fractions, many brackets, clever cancelling, hardest equations).
  Judge by: number of steps, mixed numbers, negatives, decimals, brackets, big fractions.
- The teacher reviews names and difficulty on the board / Excel and may change them.
- `node practice/tools/sorting-tool.js import ...` refuses a sorting file without sections or difficulty.

## What makes a skill atomic

1. **One idea.** A student either can or cannot do it; one sentence describes it ("find the time when productivity
   and volume are known"). If the sentence needs "and", it is probably two skills.
2. **One model.** All its exercises are solved by the same relation (work = rate × time …), only numbers and
   contexts differ. That is what lets a generator produce endless variants.
3. **Independently practisable and testable.** Mastering it means a student gets new variants right without help.
4. **Not too small.** Skills with fewer than about 3 distinct exercises are merged with a neighbour unless the
   idea truly differs. Not too big: if two wordings need different solution steps, split.
5. **Ordered.** Codes ascend with difficulty / dependency inside a family.

## Rules for the sorter

- Every exercise gets exactly one skill, or `null` + a flag explaining why (damaged, ambiguous, two skills mixed).
- Never guess damaged or incomplete data: flag it.
- Duplicates: keep both, flag `duplicate`, name the twin in `note`.
- Keep the teacher's existing codes and titles when she has them; propose changes in `note`, do not silently rename.
- Titles and summaries in Kazakh (the teacher's language); notes may be English.
