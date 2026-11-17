# Skill Handoff 01 — Three Grade 2 skills for the Skill Taxonomy Manager

Purpose: end-to-end pilot of three Grade 2 skills, prepared for review and (on approval) for
permanent-ID issuance. **No exercises generated. No app files touched.** Saved separately from
the ongoing textbook analysis (`../pilot/`) at the user's request.

Status: **for review.** IDs `P02`, `P03`, `P32` are the provisional IDs already used in
`pilot/PILOT-01.md` and `pilot/PILOT-02.md` — nothing renumbered yet. Definitions below are
copied verbatim from those files; nothing here was re-derived or changed.

---

## Skill 1 — Identifying tens and ones (place value)

**Provisional ID:** `P03` · kind: conceptual · task: decompose · grade_typical: 2 · complexity: 1

| | |
|---|---|
| **ru title** | Разрядный состав двузначного числа |
| **kk title** | Екі таңбалы санның разрядтық құрамы |
| **ru definition** | Для заданного двузначного числа указать, сколько в нём десятков и единиц, и объяснить значение каждой цифры по её разряду (например, в 37 цифра 3 означает 3 десятка). |
| **kk definition** | Берілген екі таңбалы санда неше ондық және неше бірлік бар екенін көрсету және әр цифрдың мәнін оның разряды бойынша түсіндіру (мысалы, 37 санындағы 3 цифры 3 ондықты білдіреді). |
| **Mathematical method** | M05 — Разрядное разложение числа / Санды разрядтарға жіктеу: decompose the number into its tens-place and ones-place digits and state what each digit represents. Formal inverse of Skill 2 (P02). |
| **Concepts used** | C05 (цифр / цифра), C06 (разряд, разрядное значение цифры / разряд, цифрдың разрядтық мәні) |
| **Scope note** | Also covers building a graphical model *from* a given number (the reverse direction) and changing one digit's place value to get a new number — both already observed in the textbook (see references). |
| **Common errors** | Confusing the digit with its place value; for "0 units," writing "6" instead of "60" (shared with P02, since the two skills are taught together). |

**Prerequisites (direct, from the existing graph):**
- `P01` (10 ones = 1 ten — the unit concept) — **required**
- `P04` (distinguish a digit from a number) — **required**

**Textbook references** (provisional source IDs; both editions = Оспанов и др., *Математика 2
класс*, Атамұра 2022):

| Textbook | Loc. | Exercise (paraphrased) | Role |
|---|---|---|---|
| kk `SRC-TB-0001` | p.5 №9 | Name 73, 37, 77, 33; how many digits used; what do digits 3 and 7 mean in each number | primary |
| kk `SRC-TB-0001` / ru `SRC-TB-0002` | p.11 №6 / p.11 №6 | 42: tens digit +1, ones digit −1 → new number | primary (both editions, identical mapping) |
| kk `SRC-TB-0001` / ru `SRC-TB-0002` | p.14 №3 / p.14 №2 | How many tens and ones (sample: 21 = 2 tens 1 one) | primary (both editions; exercise numbers are swapped between the two books, same content) |

---

## Skill 2 — Composing two-digit numbers

**Provisional ID:** `P02` · kind: representational · task: compose · grade_typical: 2 · complexity: 1

| | |
|---|---|
| **ru title** | Запись двузначного числа по десяткам и единицам |
| **kk title** | Ондықтар мен бірліктер саны бойынша екі таңбалы санды жазу |
| **ru definition** | По заданному количеству десятков и единиц (модель, рисунок, схема или запись «a дес. b ед.») записать соответствующее двузначное число, включая случай 0 единиц. |
| **kk definition** | Берілген ондықтар мен бірліктер саны бойынша (модель, сурет, сызба немесе «a онд. b бірл.» жазбасы) сәйкес екі таңбалы санды жазу, оның ішінде бірліктері 0 болатын жағдай. |
| **Mathematical method** | M04 — Разрядный состав: число из десятков и единиц / Разрядтық құрам: ондықтар мен бірліктерден сан құру: combine a count of tens and a count of ones into a single two-digit numeral. |
| **Concepts used** | C03 (десяток / ондық — unit of the second place), C04 (двузначное число / екі таңбалы сан), C06 (разряд / разряд) |
| **Scope — includes** | Any representation in which the tens are already grouped (squares, dots, abbreviated «a дес. b ед.»); the case of 0 ones. |
| **Scope — excludes** | An *ungrouped* collection that must first be counted into tens → `P10`. Decomposing a given number into tens/ones → `P03` (this skill's inverse). Reading a number aloud → `P06`. |
| **Common errors** | Writing "6" instead of "60" for 0 ones; writing "308" for "3 tens 8 ones"; swapping the two digits. |

**Prerequisites (direct, from the existing graph):**
- `P01` (10 ones = 1 ten) — **required**

**Textbook references:**

| Textbook | Loc. | Exercise (paraphrased) | Role |
|---|---|---|---|
| kk `SRC-TB-0001` | p.4 №2ә | 1 ten + several loose units shown as an already-grouped model → write the number | primary |
| kk `SRC-TB-0001` | p.4 №3 | "a дес. b ед." → name the number (sample 3 дес. 8 ед. = 38); also "41 бірл." | primary |
| kk `SRC-TB-0001` | p.6 №1 | Match dot models (rows of 10 + loose dots) with numbers | primary |
| kk `SRC-TB-0001` | p.6 №2 | Tree diagram "2 дес. 8 ед." → write and read the number, including "6 дес. 0 ед." | primary |

*Note:* these four references are all from the Kazakh edition (Pilot 1 covered only pages 1–7,
before the Russian edition was added to the comparison). The Russian edition's equivalent
Lesson-1/2 exercises have not been pulled into this handoff file; they exist in the source PDF
but were outside Pilot 1's page range. Flag for the Curriculum Analyst if Russian-edition
references are needed for Skill 2 before app build.

---

## Skill 3 — Comparing two-digit numbers

**Provisional ID:** `P32` · kind: procedural · task: compare · grade_typical: 2 · complexity: 1

| | |
|---|---|
| **ru title** | Поразрядное сравнение двузначных чисел |
| **kk title** | Екі таңбалы сандарды разряд бойынша салыстыру |
| **ru definition** | Сравнить двузначные числа (в том числе заданные десятками и единицами, моделями или выражениями), сравнивая сначала десятки, затем единицы; записать результат знаками >, <, =. |
| **kk definition** | Екі таңбалы сандарды (оның ішінде ондықтар мен бірліктер, модельдер немесе өрнектер арқылы берілген) алдымен ондықтарын, содан соң бірліктерін салыстыру арқылы салыстыру; нәтижесін >, <, = белгілерімен жазу. |
| **Mathematical method** | M13 — Поразрядное сравнение / Разряд бойынша салыстыру: compare the tens digit first; compare the ones digit only if the tens are equal. |
| **Concepts used** | C04 (двузначное число / екі таңбалы сан), C10 (сравнение чисел, отношения «больше/меньше/равно» / сандарды салыстыру, «артық/кем/тең» қатынастары) |

**Prerequisites (direct, from the existing graph):**
- `P03` (this handoff's Skill 1 — place value) — **required**
- `P14` (compare two numbers within 20) — **required**

**Textbook references** (primary mappings only; full list below is longer — see note):

| Textbook | Loc. | Exercise (paraphrased) | Role |
|---|---|---|---|
| kk `SRC-TB-0001` / ru `SRC-TB-0002` | p.12 №2 / p.12 №2 | Explain how to compare 17 and 19 using place-value sums | primary, both editions |
| kk `SRC-TB-0001` / ru `SRC-TB-0002` | p.12 №3 / p.12 №3 | Compare by worked sample: 31\*29, 47\*57, 50 units\*5 tens 0 units, … | primary, both editions |
| kk `SRC-TB-0001` / ru `SRC-TB-0002` | p.15 №5 / p.15 №5 | Compare two-digit numbers (kk: 8 pairs; ru: 4 pairs, same type) | primary, both editions |
| kk `SRC-TB-0001` / ru `SRC-TB-0002` | p.25 №4 / p.25 №4 | Pick out the true inequalities | primary, both editions |

*Note:* `P32` also appears as a **secondary** skill in several later exercises (pp. 13, 21, 23,
26–31) where comparing is one step inside a larger task (e.g. "who won the chess game" after
computing both sides). Two of those occurrences are under open flags (**F02**, **F07** in
`pilot/PILOT-02.md`) because the Kazakh and Russian versions are not fully equivalent there —
not used as core references here for that reason.

---

## Official Kazakhstan learning objectives — **not verified, not included**

Per the catalog methodology (never reconstruct curriculum codes from memory) and your explicit
request for *verified* objectives, I did not fabricate objective codes for these three skills.
What I did and found:

1. No curriculum document has been provided or uploaded to this session.
2. I searched the web for the official Министерство просвещения РК typical curriculum for
   Mathematics, grades 1–4. I could not locate the primary PDF text with objective codes
   (the usual `G.S.O.N` numbering, e.g. `2.1.2.x`) through search snippets alone.
3. I identified the likely legal basis — **Order of the Minister of Education of the Republic
   of Kazakhstan No. 399, dated 16 September 2022**, "Об утверждении типовых учебных программ
   по общеобразовательным предметам и курсам по выбору уровней начального, основного среднего
   и общего среднего образования" (registered with the Ministry of Justice under No. 29767),
   later amended by Order No. 467 (21 November 2022) and others — but could not open its
   Mathematics appendix to read the actual objective text.
4. This session's network initially blocked `adilet.zan.kz` (the official legal-acts site). I
   requested and received approval to allow that host, but the fetch still failed to resolve
   after the change — the connection could not be established to verify the appendix.

**I recommend one of:**
- You upload the official curriculum PDF (Kazakh and/or Russian) the way you uploaded the
  textbooks, so I can extract and verify exact objective codes and wording; or
- You confirm the right source URL/appendix number for Order No. 399's Mathematics annex, so I
  can try fetching that exact page; or
- We proceed without curriculum codes for this pilot and add the crosswalk later, once sourced.

No codes of any kind are listed above or implied for these three skills — the crosswalk field
is intentionally empty pending one of the above.

---

## Summary for the Skill Taxonomy Manager

| Field | Skill 1 (`P03`) | Skill 2 (`P02`) | Skill 3 (`P32`) |
|---|---|---|---|
| kk/ru names | done | done | done |
| Definitions | done | done | done |
| Mathematical method | M05 | M04 | M13 |
| Prerequisites | P01, P04 | P01 | P03, P14 |
| Textbook references | 3 (1 kk-only, 2 bilingual) | 4 (kk-only — see note) | 4 primary bilingual + secondary occurrences |
| Official curriculum objectives | **not available — see section above** | **not available** | **not available** |
| Exercises generated | none (per instruction) | none | none |
| App files modified | none | none | none |

Awaiting your review before any permanent `SNJ-M-…` ID is issued for these three skills.
