# Pilot 01 — Classification demonstration

Source sample: «Математика» 2-сынып, 1-бөлім (Атамұра, 2022), pages 1–7 (front matter + Lessons 1–2)
Methodology: METHODOLOGY.md v1.0
Status: **for review**. All IDs below are provisional (`P01`…). Permanent `SNJ-M-…`, `SNJ-MC-…`, `SNJ-MM-…`
IDs will be issued in this order only after approval.

---

## 1. Source record (source store, not catalog)

```yaml
textbook_id: SRC-TB-0001
title: "Математика. Жалпы білім беретін мектептің 2-сыныбына арналған оқулық. 1-бөлім"
authors: ["Оспанов Т. Қ.", "Астамбаева Ж. Қ.", "Мергенбаева Н. О."]
publisher: "Атамұра"
city: "Алматы"
year: 2022
isbn: { part: "978-601-10-0052-9", set: "978-601-10-0032-1" }
language: kk
grade: 2
part: 1
curriculum_basis: "Бастауыш білім беру деңгейінің 1–4-сыныптарына арналған «Математика» пәнінің үлгілік оқу бағдарламасы"
input_format: scan            # PDF has no usable text layer (watermark text only)
extraction: { method: manual_vision, needs_ocr_pipeline: true }
pages_in_sample: 7            # p.1–3 front matter, p.4–7 exercises
```

The textbook's legend (p.2) gives every exercise a **purpose** and a **work mode**. These are recorded on the
exercise as surface metadata and never create skills:

| Icon | `purpose` / `work_mode` |
|---|---|
| Жаңа тақырыпқа берілген тапсырма | `purpose: new_topic` |
| Қайталауға немесе бекітуге берілген тапсырма | `purpose: review` |
| Шығармашылық тапсырма | `purpose: creative` |
| Үй тапсырмасы | `purpose: homework` |
| Топпен жұмыс / Жұппен жұмыс | `work_mode: group / pair` |

The lesson objectives printed in the textbook ("Сабақтың мақсаты") are stored as section metadata. They are
**not** official curriculum objectives.

---

## 2. Exercise classification with decision trace

Signature = ⟨kind, task type, concept(s), method, structural conditions⟩.
"Surface" = the features that were deliberately ignored when deciding the skill.

### Lesson 1 — Екі таңбалы сандардың құрылуы. Ондықтармен санау (pp. 4–5)

| Exercise | Locator | Purpose | Task (paraphrased) | Signature | Mapping | Decision |
|---|---|---|---|---|---|---|
| SRC-EX-0001-000001 | p4 №1 | review | Recall what natural numbers are | conceptual, recall, natural number | **P20** primary (conf. 0.6) | Oral prompt to activate prior knowledge. Kept as a conceptual skill; flagged as low-value |
| SRC-EX-0001-000002 | p4 №2а | new_topic | Count squares as units; 10 units = 1 ten | conceptual, represent, ten/unit, grouping | **P01** primary; P12 secondary | Introduces the ten as a unit. Counting by ones is the supporting step |
| ″ | p4 №2ә | new_topic | 1 ten + 1/2 units shown as a model → number | representational, compose, two-digit number, place-value composition | **P02** primary | The model is already grouped into tens, so no grouping step is needed (contrast with №4) |
| ″ | p4 №2б | new_topic | Count the squares by tens: 10, 20, 30 … | procedural, count, round tens, skip-counting by 10 | **P09** primary | |
| SRC-EX-0001-000003 | p4 №3 | group | "a онд. b бірл." → name the number; also "41 бірл." | representational, compose, two-digit number | **P02** primary; P06 secondary | **Reuse:** same signature as №2ә. Only the input representation differs (picture vs. abbreviation), which is a surface feature |
| SRC-EX-0001-000004 | p5 №4 | pair | How many objects are in the pictures (books, pencils)? | procedural, count, collection ≤100, grouping into tens | **P10** primary (conf. 0.7) | **New skill:** the objects are *not* pre-grouped, so the student must form the tens. This extra step fails the transfer test against P02 |
| SRC-EX-0001-000005 | p5 №5а | review | Count forward by ones from 20 to 40 | procedural, count forward, sequence ≤100, counting by ones | **P07** primary | Crosses the decades 29→30 and 39→40 |
| ″ | p5 №5ә | review | Count backward by ones from 30 to 10 | procedural, count backward, sequence ≤100 | **P08** primary | **Split from P07:** this is the inverse task, with its own typical error (30 → 29 → **20**). Fails the diagnosis test |
| SRC-EX-0001-000006 | p5 №6а | review | Fill in the sequence "50 бірл. = 50 … 70 бірл. = 70" | procedural, count forward, ≤100 | **P07** primary | **Reuse:** a written fill-in instead of oral counting. Answer format is surface |
| ″ | p5 №6ә | review | "10 онд. = 100, 9 онд. = 90, … 1 онд. = 10" | procedural, count by tens backward | **P09** primary; P02 secondary | Counting by tens is kept as **one** skill for both directions: there is no decade-crossing step, so there is no distinct backward error |
| SRC-EX-0001-000007 | p5 №7 | review | Choose the expressions equal to 15 (16+3, 19−4, …) | procedural, compute, +/− within 20 without crossing ten | **P15** primary (items 1,4,5); **P16** primary (items 2,3) | Mixed practice: each item is mapped to its own operation (see amendment A3) |
| SRC-EX-0001-000008 | p5 №8 | homework | Write 70…80 in ascending order; 40…30 in descending order | procedural, count forward/back, ≤100 | **P07** primary (part 1); **P08** primary (part 2) | **Reuse** of the counting skills. "Write the numbers in order" is the same procedure as oral counting |
| SRC-EX-0001-000009 | p5 №9 | creative | Name 73, 37, 77, 33; how many digits are used? What do 3 and 7 mean in each number? | — | **P03** primary (bullet 2); P06 secondary (naming); P04 secondary (bullet 1) | Primary = the question this creative task is built around (the meaning of a digit by its place) |

### Lesson 2 — Екі таңбалы сандарды оқу және жазу (pp. 6–7)

| Exercise | Locator | Purpose | Task (paraphrased) | Signature | Mapping | Decision |
|---|---|---|---|---|---|---|
| SRC-EX-0001-000010 | p6 №1 | new_topic | Match dot models (rows of 10 + loose dots) with numbers | representational, compose, two-digit number | **P02** primary | **Reuse across lessons:** dot model instead of squares. Representation is surface |
| SRC-EX-0001-000011 | p6 №2 | new_topic | Tree diagram "2 онд. 8 бірл." → write and read the number (includes 6 онд. 0 бірл.) | representational, compose | **P02** primary; P06 secondary | "0 units → write 60" is kept **inside** P02 as a scope item and a listed common error (writing "6" or "600"), not as a new skill |
| SRC-EX-0001-000012 | p6 №3а,ә | pair | Write all two-digit numbers with equal digits / with tens digit 4 | procedural, construct (enumerate), two-digit number, digit conditions | **P05** primary | **New skill:** systematically listing every number that meets a condition is a different task type from composing one given number |
| SRC-EX-0001-000013 | p7 №4а | group | Order 18, 14, 7, 2, 16, 20, 5, 0 ascending | procedural, order, numbers ≤20 | **P13** primary | Grade-1 range (≤20). See amendment A1 on number ranges |
| ″ | p7 №4ә | group | Name the numbers between 15 and 18, and between 7 and 14 | procedural, name sequence, ≤20 | **P11** primary | Wording ("between") does not create a skill. The excluded endpoints are listed as a common error |
| SRC-EX-0001-000014 | p7 №5 | pair | Match numerals 25, 34, 78 with their names ("жиырма бес" …) | representational, read, two-digit number names | **P06** primary | **Language-independent skill:** the same skill covers "двадцать пять" in Russian books |
| SRC-EX-0001-000015 | p7 №6а,ә | review | How many more is 9 than 6? How many fewer is 4 than 8? | procedural, compare by difference, subtraction | **P18** primary | **One skill, not two:** "more" and "fewer" use the same method (larger − smaller). Only the wording differs |
| SRC-EX-0001-000016 | p7 №7 | review | 10 eggs, 4 used — how many are left? | modelling, one-step word problem, "remainder" (take-away) | **P19** primary; P16 secondary | Choosing the operation from the story is its own modelling skill. The computation is secondary |
| SRC-EX-0001-000017 | p7 №8 | review | Table 1: complete to 9 (7, 6, 5, 4, 3). Table 2: decrease by 3 (9, 13, 5, 17, 4) | — | **P17** primary (table 1); **P16** primary (table 2) | Two independent parts. "Decrease by 3" is the language of subtraction, not a separate skill |
| SRC-EX-0001-000018 | p7 №9а,ә | homework | Write two-digit numbers: tens = 1 and units different; units = 5 and tens different | procedural, construct, digit conditions | **P05** primary | **Reuse:** same skill as №3 in this lesson; only the digit conditions change |

**Result:** 18 exercises → **19 skills used in mappings + 1 prerequisite-only skill**.
The most reused skills: P02 (4 exercises in 2 lessons), P07 (3), P16 (3), P05 (2), P09 (2), P08 (2).

---

## 3. Proposed concepts (→ SNJ-MC-000001 …)

| Prov. | ru | kk |
|---|---|---|
| C01 | Натуральное число | Натурал сан |
| C02 | Единица (единица первого разряда) | Бірлік (бірінші разрядтың бірлігі) |
| C03 | Десяток (единица второго разряда) | Ондық (екінші разрядтың бірлігі) |
| C04 | Двузначное число | Екі таңбалы сан |
| C05 | Цифра | Цифр |
| C06 | Разряд, разрядное значение цифры | Разряд, цифрдың разрядтық мәні |
| C07 | Название числа (чтение числа) | Санның атауы (оқылуы) |
| C08 | Натуральный ряд (порядок следования чисел) | Натурал сандар қатары (сандардың реттілігі) |
| C09 | Количество предметов (численность множества) | Заттар саны (жиынның қуаты) |
| C10 | Сравнение чисел, отношения «больше/меньше/равно» | Сандарды салыстыру, «артық/кем/тең» қатынастары |
| C11 | Сложение | Қосу |
| C12 | Вычитание | Азайту |
| C13 | Состав числа (целое и части) | Сан құрамы (бүтін және бөліктер) |
| C14 | Разностное сравнение | Айырма арқылы салыстыру |
| C15 | Простая текстовая задача | Жай мәтінді есеп |

## 4. Proposed methods (→ SNJ-MM-000001 …)

| Prov. | ru | kk | Used by |
|---|---|---|---|
| M01 | Счёт по одному | Бір-бірден санау | P07, P08, P11, P12 |
| M02 | Счёт группами по 10 | Ондап санау | P09 |
| M03 | Группировка по десяткам и единицам | Ондықтар мен бірліктерге топтау | P01, P10 |
| M04 | Разрядный состав: число из десятков и единиц | Разрядтық құрам: ондықтар мен бірліктерден сан құру | P02 |
| M05 | Разрядное разложение числа | Санды разрядтарға жіктеу | P03, P06 |
| M06 | Систематический перебор вариантов | Нұсқаларды жүйелі түрде іріктеу | P05 |
| M07 | Сравнение по месту в натуральном ряду | Натурал қатардағы орны бойынша салыстыру | P13, P14 |
| M08 | Сложение/вычитание единиц с единицами (без перехода через десяток) | Бірліктерді бірліктермен қосу/азайту (ондықтан аттамай) | P15, P16 |
| M09 | Использование состава числа | Сан құрамын қолдану | P17 |
| M10 | Разностное сравнение вычитанием (большее − меньшее) | Азайту арқылы салыстыру (үлкені − кішісі) | P18 |
| M11 | Выбор действия по структуре задачи (часть–целое) | Есептің құрылымы бойынша амалды таңдау (бөлік–бүтін) | P19 |

---

## 5. Proposed skills (→ SNJ-M-000001 …)

Columns: kind · task · grade_typical · complexity (1–5, global scale for grades 1–11).
Grades for the grade-1 skills are **provisional** until the grade-1 books and the curriculum are processed.

### P01 — 10 ones = 1 ten · conceptual · represent · G1 · 1
- **ru:** Понимание десятка как счётной единицы. Ученик объединяет 10 единиц в 1 десяток и раскладывает 1 десяток на 10 единиц, используя предметы, модели и запись «1 дес. = 10 ед.».
- **kk:** Ондықты санау бірлігі ретінде түсіну. Оқушы 10 бірлікті 1 ондыққа біріктіреді және 1 ондықты 10 бірлікке жіктейді (заттар, модельдер, «1 онд. = 10 бірл.» жазбасы).
- Concepts C02, C03 · Method M03 · Excludes: grouping an ungrouped collection up to 100 → P10.

### P02 — Write a two-digit number from its tens and ones · representational · compose · G2 · 1
- **ru:** По заданному количеству десятков и единиц (модель, рисунок, схема или запись «a дес. b ед.») записать соответствующее двузначное число, включая случай 0 единиц.
- **kk:** Берілген ондықтар мен бірліктер саны бойынша (модель, сурет, сызба немесе «a онд. b бірл.» жазбасы) сәйкес екі таңбалы санды жазу, оның ішінде бірліктері 0 болатын жағдай.
- Concepts C03, C04, C06 · Method M04 · Includes: any representation in which the tens are already grouped; 0 ones.
- Excludes: ungrouped collection → P10; number → its tens and ones → P03; naming the number → P06.
- Common errors: writing 6 instead of 60; writing 308 for "3 tens 8 ones"; swapping the digits.

### P03 — Place value of digits in a two-digit number · conceptual · decompose · G2 · 1
- **ru:** Для заданного двузначного числа указать, сколько в нём десятков и единиц, и объяснить значение каждой цифры по её разряду (например, в 37 цифра 3 означает 3 десятка).
- **kk:** Берілген екі таңбалы санда неше ондық және неше бірлік бар екенін көрсету және әр цифрдың мәнін оның разряды бойынша түсіндіру (мысалы, 37 санындағы 3 цифры 3 ондықты білдіреді).
- Concepts C05, C06 · Method M05 · The inverse of P02.
- Excludes: composing a two-digit number from a given count of tens and ones (the inverse direction) → P02; comparing two two-digit numbers → P32.

### P04 — Distinguish a digit from a number · conceptual · classify · G1 · 1
- **ru:** Различать цифру (знак) и число (количество). Определять, какие и сколько различных цифр использовано в записи чисел.
- **kk:** Цифрды (таңба) және санды (шама) ажырату. Сандардың жазылуында қандай және неше түрлі цифр қолданылғанын анықтау.
- Concepts C04, C05.

### P05 — Write all two-digit numbers that meet digit conditions · procedural · construct · G2 · 2
- **ru:** Записать все двузначные числа, удовлетворяющие заданным условиям на цифры десятков и/или единиц (равные цифры, фиксированная цифра разряда и т. п.), не пропуская и не повторяя вариантов.
- **kk:** Ондықтар және/немесе бірліктер цифрларына қойылған шарттарды (цифрлары бірдей, разрядтың цифры белгіленген және т.б.) қанағаттандыратын барлық екі таңбалы сандарды нұсқаларды өткізіп алмай және қайталамай жазу.
- Method M06 · Common errors: including 0 as a tens digit (writing 05); missing a variant.

### P06 — Read a two-digit number (name it in words) · representational · read · G2 · 1
- **ru:** Назвать (прочитать) двузначное число, записанное цифрами: сначала десятки, затем единицы. Сопоставить запись числа с его названием.
- **kk:** Цифрмен жазылған екі таңбалы санды атау (оқу): алдымен ондықтары, содан соң бірліктері. Санның жазылуын оның атауымен сәйкестендіру.
- Concepts C07 · Method M05 · Language of the number names is surface (kk/ru).
- Excludes: writing a number from its spoken name (dictation). That will be a separate skill once an exercise needs it.

### P07 — Count forward by ones within 100 · procedural · count · G2 · 1
- **ru:** Считать (устно или письменно) по одному в прямом порядке от любого числа в пределах 100, в том числе с переходом через десяток (29 → 30).
- **kk:** 100 көлеміндегі кез келген саннан бастап бір-бірден тура ретпен санау (ауызша немесе жазбаша), оның ішінде ондықтан аттау (29 → 30).
- Concepts C08 · Method M01.

### P08 — Count backward by ones within 100 · procedural · count · G2 · 1
- **ru:** Считать по одному в обратном порядке в пределах 100, в том числе с переходом через десяток (30 → 29).
- **kk:** 100 көлемінде бір-бірден кері ретпен санау, оның ішінде ондықтан аттау (30 → 29).
- Common error: 30 → 29 → 20.

### P09 — Count by tens within 100 (forward and backward) · procedural · count · G2 · 1
- **ru:** Считать десятками в прямом и обратном порядке до 100. Соотносить «n дес.» с круглым числом n·10.
- **kk:** 100-ге дейін ондықтармен тура және кері санау. «n онд.» жазбасын n·10 толық ондық санымен сәйкестендіру.
- Method M02.

### P10 — Count a collection up to 100 by grouping into tens · procedural · count · G2 · 2
- **ru:** Определить количество предметов (до 100), не разложенных по группам, объединив их в десятки и посчитав оставшиеся единицы.
- **kk:** Топтарға бөлінбеген заттардың санын (100-ге дейін) оларды ондықтарға топтап, қалған бірліктерді санау арқылы анықтау.
- Concepts C09 · Method M03.

### P11 — Name the previous, next and in-between numbers within 20 · procedural · name · G1 · 1
- **ru:** Называть предыдущее и последующее число, а также все числа между двумя данными числами в пределах 20.
- **kk:** 20 көлемінде алдыңғы және келесі санды, сондай-ақ берілген екі санның арасындағы барлық сандарды атау.
- Common error: including the endpoints in "between". *Granularity to be confirmed when the grade-1 book is processed.*

### P12 — Count objects one by one within 20 · procedural · count · G1 · 1 · *supporting only in this sample*
- **ru:** Пересчитать предметы по одному в пределах 20 и назвать их количество.
- **kk:** 20 көлеміндегі заттарды бір-бірден санап, олардың санын атау.

### P13 — Order numbers within 20 · procedural · order · G1 · 1
- **ru:** Расположить набор чисел от 0 до 20 в порядке возрастания или убывания.
- **kk:** 0-ден 20-ға дейінгі сандар жиынын өсу немесе кему ретімен орналастыру.
- Excludes: ordering two-digit numbers up to 100 (that comparison works place by place). It becomes a new skill when the evidence appears.

### P14 — Compare two numbers within 20 · procedural · compare · G1 · 1 · *prerequisite-only (no exercise in the sample)*
- **ru:** Сравнить два числа в пределах 20 и записать результат знаками >, <, =.
- **kk:** 20 көлеміндегі екі санды салыстырып, нәтижесін >, <, = белгілерімен жазу.
- `status: draft, provenance: inferred_prerequisite`

### P15 — Add within 20 without crossing ten · procedural · compute · G1 · 1
- **ru:** Складывать числа в пределах 20 без перехода через десяток (вида 13 + 2, 16 + 3, 4 + 5).
- **kk:** 20 көлемінде ондықтан аттамай қосу (13 + 2, 16 + 3, 4 + 5 түріндегі).
- Method M08 · Excludes: crossing ten (8 + 5) — that is a different method (completing the ten).

### P16 — Subtract within 20 without crossing ten · procedural · compute · G1 · 1
- **ru:** Вычитать в пределах 20 без перехода через десяток (вида 19 − 4, 10 − 4, 17 − 3).
- **kk:** 20 көлемінде ондықтан аттамай азайту (19 − 4, 10 − 4, 17 − 3 түріндегі).
- Includes the wording "уменьшить на n / n-ге кеміту".

### P17 — Complete a number to a given total within 10 · procedural · find_missing · G1 · 1
- **ru:** Найти, сколько не хватает до заданного числа в пределах 10 (дополнить 7 до 9), используя состав числа.
- **kk:** Сан құрамын қолданып, 10 көлеміндегі берілген санға дейін неше жетпейтінін табу (7-ні 9-ға дейін толықтыру).

### P18 — Compare numbers by their difference · procedural · compare · G1 · 2
- **ru:** Определить, на сколько одно число больше или меньше другого, вычитая из большего меньшее (в пределах 20).
- **kk:** Үлкен саннан кішісін азайту арқылы бір санның екіншісінен неше бірлікке артық немесе кем екенін анықтау (20 көлемінде).
- Concepts C14 · Method M10 · Includes both "more" and "fewer" wording.
- Excludes: word problems of this type → a separate modelling skill when the evidence appears.

### P19 — Solve a one-step "remainder" word problem · modelling · model · G1 · 2
- **ru:** Решить простую текстовую задачу на нахождение остатка («было, израсходовали, сколько осталось?»): выбрать действие вычитания, записать решение и ответ.
- **kk:** Қалдықты табуға арналған жай мәтінді есепті шығару («болды, жұмсалды, неше қалды?»): азайту амалын таңдап, шешуі мен жауабын жазу.
- Concepts C15 · Method M11 · The computation itself is a prerequisite (P16).

### P20 — Recognise natural numbers · conceptual · classify · G1 · 1
- **ru:** Знать, что натуральные числа — это числа, используемые при счёте предметов (1, 2, 3, …), и отличать их от других чисел.
- **kk:** Натурал сандар заттарды санағанда қолданылатын сандар (1, 2, 3, …) екенін білу және оларды басқа сандардан ажырату.
- *Flag:* the only evidence is an oral recall prompt. This skill could be kept or retired when grade 1 is processed.

---

## 6. Prerequisite graph (direct edges only)

```
P12 ─► P01 ─► P02 ─► P05
        │      └──► P10
        ├─► P03 ─► P05
        │    └──► P06
        ├─► P09 ─► P07
        │     └──► P08
        ├─► P15
        └─► P16 ─► P18
              └──► P19
P04 ─► P03
P11 ─► P07, P08, P14
P14 ─► P13, P18
P17 ─► P15, P16
P12 ─► P20 (supporting)
```

Validation:
- The graph has no cycles.
- One edge (P12 → P10) was **rejected as redundant**, because it is already implied by P12 → P01 → P02 → P10.
- No prerequisite has a later `grade_typical` than the skill that depends on it.

---

## 7. Official curriculum crosswalk

**Not done in this pilot.** I don't have the text of the typical curriculum's learning objectives
(Бастауыш білім беру деңгейінің 1–4-сыныптарына арналған «Математика» пәнінің үлгілік оқу бағдарламасы,
grades 1–2, section "Сандар / Числа"), and I will not reconstruct objective codes from memory.
Once you provide that document, every skill above will receive `covers / partially_covers / supports` links.

---

## 8. Methodology amendments suggested by the pilot

| # | Amendment | Reason found in the pilot |
|---|---|---|
| A1 | **Number ranges.** In primary grades, the ranges 10 → 20 → 100 → 1000 → multi-digit create a new skill **only** when the larger range brings new knowledge (a new place, new number names, a new comparison or calculation method). Inside a range, the size of the numbers is surface. | P07 (≤100) vs. P11 (≤20); P13 excludes ordering up to 100 |
| A2 | **Input representation.** Different representations of the *same* information (blocks, dots, a picture, "3 онд. 8 бірл.", a tree diagram) are surface, recorded as `surface.representation`. A representation that needs an extra step (an ungrouped collection) creates a new skill. | P02 reused in 4 exercises; P10 split off |
| A3 | **Mixed-practice exercises.** An exercise made of independent items or parts may have several primary mappings, each tagged with `items: [...]`. | №7 (L1), №8 (L2) |
| A4 | **Evidence rule.** A skill is created only if an exercise maps to it, or as a direct prerequisite (`provenance: inferred_prerequisite`, `status: draft`). Anticipated inverse skills (e.g. writing a number from dictation) are noted in `excludes` but not created. | P06, P14 |
| A5 | **Language of number words and terms is surface.** One skill covers both kk and ru books. | P06 |
| A6 | **Textbook metadata.** Add `purpose` (new_topic, review, creative, homework), `work_mode` and `section_objective` to exercise records. Review exercises usually map to skills from an earlier grade, which is a useful check. | Legend p.2 |
| A7 | **Extraction.** No OCR engine is installed in this environment. The sample was transcribed from page images (`method: manual_vision`). To process whole books, I propose adding Tesseract with `kaz`+`rus`, keeping the visual check for formulas and pictures. | Scan without a text layer |

---

## 9. Questions for review

1. **Granularity of counting:** forward and backward counting by ones are separate skills (P07/P08), while counting by tens is one skill for both directions (P09). Do you agree?
2. **Grade-1 skills that appear as review in grade 2** (P11–P20): create them now, as here, or keep them as `draft` until grade-1 books are processed?
3. **P20 (natural numbers):** keep it, or treat recall prompts such as L1 №1 as `unmapped: activation_prompt`?
4. **Amendments A1–A7:** may I add them to METHODOLOGY.md as v1.1?
5. **Curriculum:** please send the typical curriculum objectives for grades 1–2 (kk or ru), so I can complete the crosswalk.
