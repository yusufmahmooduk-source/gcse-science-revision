# Content authoring guide

Every subtopic is one JSON file at `content/<science>/<topicId>/<slug>.json`
(e.g. `content/biology/b1/microscopy.json`). The slug, specRef and title MUST
match `content/spec/<science>.json` exactly. Run `node scripts/validate.mjs <file>`
after writing each file and fix every error before moving on.

Audience: UK GCSE students (age 14 to 16) sitting AQA 8461/8462/8463 (separate)
or 8464 (Combined Science Trilogy). British English spelling (haemoglobin,
sulphur is "sulfur" per AQA, colour, analyse). Content must be accurate to the
AQA specification: no content beyond the spec, and nothing missing from it.
Write clearly and concretely, for a student revising alone.

## File shape

```json
{
  "id": "b1-microscopy",
  "science": "biology",
  "topicId": "b1",
  "slug": "microscopy",
  "specRef": "4.1.1.5",
  "title": "Microscopy",
  "separateOnly": false,
  "higherOnly": false,
  "notes": {
    "definition": "One or two sentence definition of the core idea.",
    "explanation": ["paragraph", "paragraph", "... (3 to 7 paragraphs, each 40 to 120 words)"],
    "keyFacts": ["short fact", "... (6 to 12)"],
    "keyTerms": [{ "term": "Resolution", "definition": "..." }],
    "equations": [
      { "name": "Magnification", "formula": "magnification = size of image ÷ size of real object", "symbols": "M = I ÷ A", "units": "no units (it is a ratio)", "recall": true }
    ],
    "workedExamples": [
      { "title": "...", "question": "...", "steps": ["step", "step"], "answer": "..." }
    ],
    "diagrams": [
      { "title": "...", "caption": "...", "svg": "<svg viewBox=\"0 0 400 250\" xmlns=\"http://www.w3.org/2000/svg\">...</svg>" }
    ],
    "misconceptions": [{ "wrong": "Students often think ...", "right": "In fact ..." }],
    "realWorld": ["concrete real-world application", "..."],
    "practicals": ["bio-rp1"],
    "higherTier": ["content only Higher tier students need (empty array if none)"],
    "separateOnlyContent": ["content only in separate Biology, not Combined (empty if none)"],
    "examTips": ["specific, actionable exam technique tip", "..."],
    "summary": ["one-line recap", "... (4 to 8)"]
  },
  "flashcards": [{ "front": "question or term", "back": "answer" }],
  "questions": [ ... ]
}
```

### Rules for notes
- `equations` may be empty if the subtopic has none. `recall: true` only if AQA
  requires students to recall it (not given on the equation sheet).
- `workedExamples`: at least 2. For maths-heavy subtopics at least 3, including a
  unit conversion or rearrangement where relevant.
- `diagrams`: 1 to 3 inline SVGs. Requirements: `viewBox` set, no width/height
  attributes, no `<script>`, no external images, no `foreignObject`. Use
  `currentColor` for lines and text so the diagram works in dark mode. Fills may use
  these soft colours: `#86efac` (green), `#c4b5fd` (purple), `#93c5fd` (blue),
  `#fde68a` (yellow), `#fca5a5` (red), `#e5e7eb` (grey) with `fill-opacity="0.5"`.
  Label every important part with `<text font-size="12" fill="currentColor">`.
  Keep each SVG under 6000 characters. Diagrams must be scientifically correct.
- `misconceptions`: at least 3. `realWorld`: at least 2. `examTips`: at least 3.
- `practicals`: list required practical ids from the spec file for this subtopic
  (empty array otherwise).
- `flashcards`: 10 to 16 cards.

### Rules for questions (at least 25 per subtopic, aim for 26 to 30)

Each question:
```json
{
  "id": "b1-microscopy-q01",
  "type": "mcq | numeric | short | extended",
  "tier": "foundation | higher | both",
  "difficulty": 1,
  "marks": 1,
  "question": "Question text. Use \n for line breaks.",
  "options": ["A", "B", "C", "D"],
  "answer": 2,
  "numericAnswer": 400,
  "tolerance": 0.01,
  "unit": "μm",
  "acceptedAnswers": ["for short answers only: accepted key words or phrases"],
  "markScheme": ["1 mark: ...", "1 mark: ..."],
  "explanation": "Why the answer is right, and why common wrong answers are wrong."
}
```
- `mcq`: exactly 4 `options`, `answer` is the 0-based index. Distractors must be
  plausible (common misconceptions), not silly. Vary the correct position.
- `numeric`: `numericAnswer` (number), `tolerance` (fractional, e.g. 0.02 = 2%),
  `unit` (string, may be empty). Check every calculation carefully; compute it twice.
- `short`: 1 to 3 marks, written answer; `acceptedAnswers` lists key words the
  marker looks for.
- `extended`: 4 or 6 marks, levels-of-response style. `markScheme` gives
  indicative content and the level descriptors.
- Every question needs `markScheme` (non-empty) and `explanation`.
- Mix required per subtopic: at least 8 mcq, at least 6 short, at least 2 extended
  (one worth 6 marks). Include numeric questions wherever the subtopic has maths
  (at least 4 then). At least 2 questions on the required practical if the
  subtopic has one.
- `difficulty`: 1 = grades 1 to 3, 2 = grades 4 to 6, 3 = grades 7 to 9. Spread:
  at least 6 of each difficulty.
- `tier`: "higher" for Higher-only content or grade 7 to 9 questions, otherwise
  "both" or "foundation".
- Questions must be original, AQA exam style (command words: state, describe,
  explain, calculate, evaluate, compare, suggest), and unambiguous. No duplicates.
- Never write placeholder text such as "TODO", "lorem", "...", "etc." as content.

## Style
- Do not use em dashes (—) anywhere. Use commas, colons, brackets or full stops.
- Use "μm", "cm³", "dm³", "°C", "×", "÷", "→" characters directly. Use <sub>/<sup>
  nowhere; write chemical formulae with Unicode subscripts (H₂O, CO₂, C₆H₁₂O₆) and
  powers with Unicode superscripts (10⁻⁶, m²) or "× 10^-6" in plain text.

## Required practicals

One file per practical at `content/practicals/<id>.json` (id from the spec file,
e.g. `bio-rp1`):

```json
{
  "id": "bio-rp1", "science": "biology", "number": 1,
  "title": "(exactly as in spec file)", "combined": true,
  "topicId": "b1", "subtopic": "microscopy",
  "aim": "...",
  "background": ["paragraph", "paragraph"],
  "hypothesis": "example hypothesis",
  "variables": { "independent": "...", "dependent": "...", "control": ["...", "..."] },
  "equipment": ["...", "..."],
  "method": ["numbered step text", "... (8 to 15 steps)"],
  "safety": [{ "hazard": "...", "risk": "...", "precaution": "..." }],
  "results": { "headers": ["col", "col"], "rows": [["...", "..."]], "notes": "how to process/graph the data" },
  "analysis": ["how to analyse and what the expected result is", "..."],
  "errors": [{ "error": "source of error", "improvement": "how to reduce it" }],
  "diagram": { "title": "...", "caption": "...", "svg": "<svg viewBox=...>...</svg>" },
  "examTips": ["...", "..."],
  "questions": [ at least 12 questions, same format as subtopic questions, ids "<id>-q01" ... ]
}
```
Sample data must be realistic and consistent with the expected result.
Run `node scripts/validate-practicals.mjs` after writing.

## Every question must stand alone
Quizzes shuffle questions, so never refer to another question ("the previous
question", "the first question", "the circuit above"). Repeat the data instead.
The validator rejects these references.

## Exam-paper style (applies to every question)

Questions are displayed like a real AQA paper: boxed question numbers, "[n marks]",
"Tick (✓) one box." for multiple choice, dotted answer lines, and a final answer
line for calculations. Write every question so it reads exactly like an AQA paper:

- Use AQA command words and phrasing: "Give one...", "Name...", "Describe how...",
  "Explain why...", "Calculate...", "Use the equation...", "Suggest...",
  "Evaluate...", "Complete the sentence." Don't write "Tick one box" yourself:
  the site adds it to multiple-choice questions automatically.
- Calculations: say what to use and how to give it, as AQA does, e.g.
  "Use the equation: magnification = size of image ÷ size of real object" when the
  equation is not one students must recall, "Give your answer to 2 significant
  figures" or "Give your answer in standard form" where it matters.
  Every numeric question MUST have `"answerLabel"`: the quantity name that goes
  before the answer line, e.g. "Resistance" renders as "Resistance = ........ Ω".
- `"figure"`: add one whenever a real paper would show a diagram: apparatus,
  circuits, graphs to read values from, cells/organisms/structures to label or
  identify, ray diagrams, energy/reaction profiles, wave diagrams, field lines,
  displayed formulae, life cycles, food webs, maps of distribution, etc.
  Shape: `"figure": { "svg": "<svg viewBox=...>...</svg>" }`. The stem then says
  "Figure 1 shows..." and the question must be answerable from the figure. Same SVG
  rules as notes diagrams (viewBox, no width/height, currentColor, soft fills only,
  font-size 12+, under 6000 characters, no scripts). Graphs must have labelled axes
  with units and readable gridlines/scale, and any value a student reads off must be
  exactly where the answer says it is. Label parts with letters (A, B, C) when the
  question asks students to identify them, and never print the answer on the figure.
- `"table"`: whenever a question gives data (results, measurements, comparisons),
  put it in a table instead of the stem:
  `"table": { "headers": ["Temperature in °C", "Time in s"], "rows": [["20", "84"], ["30", "41"]] }`
  and the stem says "Table 1 shows..." Headers include units as AQA does
  ("Mass in g", "Volume in cm³").
- A question may have both a figure and a table (then they are Figure 1 and Table 1).
- Aim for a figure or a table on at least 6 questions in every subtopic (more in
  maths, practical and graph-heavy subtopics). Every question that says "Figure 1"
  must have a `figure`; every question that says "Table 1" must have a `table`.

## Automatic marking guides (`rubric`) for every short and extended question

The site marks written answers instantly in the browser, with no AI, using a
marking guide on each `short` and `extended` question. Marking must be as harsh as
a real AQA examiner. The marker is `src/lib/rubricMarker.mjs`; read it.

```json
"rubric": {
  "points": [
    {
      "text": "Water moves by osmosis",
      "hint": "Name the process that moves water here.",
      "any": [["osmosis"]],
      "reject": [["diffusion of water"]]
    },
    {
      "text": "from a dilute solution to a more concentrated solution",
      "hint": "Say which way the water moves in terms of concentration.",
      "any": [["dilute|high* water concentrat*", "concentrated|low* water concentrat*"]],
      "reject": [["from a concentrated|from a high* concentrat*", "to a dilute|to a low* concentrat*"]]
    }
  ],
  "modelAnswer": "Water moves by osmosis from the dilute solution to the more concentrated solution.",
  "tests": [
    { "answer": "Water moves by osmosis from the dilute solution to the more concentrated solution.", "expect": 2 },
    { "answer": "Water moves by osmosis.", "expect": 1 },
    { "answer": "It moves in.", "expect": 0 }
  ]
}
```

How matching works (strict on purpose):
- `any` is a list of alternative patterns. A pattern is a list of terms that must
  ALL appear in the SAME sentence. Terms can list alternatives with `|`, and a term
  ending in `*` matches any word ending (`diffus*`). Multi-word terms must appear as
  a phrase. Simple plurals are automatic.
- A sentence containing a negation (not, no, never, cannot, n't, without, neither,
  nor) never matches unless the pattern itself contains a negation term. So when the
  correct point is negative ("cannot pass through", "without oxygen") put the
  negation in the pattern: `["cannot|can't|not able", "pass*|cross*|fit*"]`.
- `reject` patterns: if any is found anywhere in the answer, the point is lost
  (list principle / contradiction). Use them for the classic wrong versions
  (wrong direction, confused terms such as mitosis for meiosis, "energy is made").
- Each point is 1 mark (`"marks": 2` only if the mark scheme gives one idea 2 marks).
  For short questions the points must add up to at least the question's marks; extra
  points act as alternatives, the total is capped.

Writing good guides:
- One point per marking point in the mark scheme, `text` copied from it.
- Patterns must require the SPECIFIC science: the key term AND what it does, not
  just a keyword. "Mitochondria" alone is not "aerobic respiration happens in the
  mitochondria". Require both ideas in the pattern when the mark needs both.
- Add the sensible alternative wordings a strong student might use (synonyms,
  "partially permeable|semi permeable|selectively permeable"), so a correct answer
  is not lost. Accept British and US spellings where they differ (sulfur, fibre|fiber).
- `hint`: what kind of thing is missing, WITHOUT giving the answer away.
- Calculations or definitions inside written answers: include the key number or
  defined words in the pattern.

Extended (4 and 6 mark, levels of response): list 5 to 8 indicative points, then add
`bands` from highest to lowest, e.g. for 6 marks:
`[{"points":5,"mark":6,"link":true},{"points":4,"mark":5,"link":true},{"points":3,"mark":4,"link":true},{"points":3,"mark":3},{"points":2,"mark":2},{"points":1,"mark":1}]`
and for 4 marks: `[{"points":4,"mark":4,"link":true},{"points":3,"mark":3,"link":true},{"points":2,"mark":2},{"points":1,"mark":1}]`.
`link: true` means the answer must contain linked reasoning (because, so, therefore,
this means, as a result, leads to, due to...). Top marks always need `link: true`.

`modelAnswer`: a full-mark answer in good student English (shown to students after
they reveal the mark scheme). `tests`: at least 3, all must score exactly `expect`:
the model answer (full marks), at least one part-marks answer (if marks >= 2), and at
least one vague or wrong answer that scores 0 (e.g. "it gets bigger", or the common
misconception). Add a contradiction test where the question has an obvious one.
The checker (`node scripts/validate.mjs <file>`) runs every test and rejects the
file if any test fails or the model answer is not full marks.

### Marker features (use them; they make strict marking accurate)
- Negation is checked only just before each term (within 3 words): "does not need
  energy" blocks "energy" but not other terms in the sentence. To credit a negative
  point, include the negation in the pattern.
- `{ "terms": ["dilute", "concentrated"], "ordered": true }` requires the terms in that
  order. Use it for every directional point (from X to Y, high to low, A then B)
  instead of long reject lists.
- Bands can require specific points: `{"points":6,"mark":6,"link":true,"requires":[7]}`
  (point numbers start at 1). Use this when the mark scheme's top level needs a
  particular element (e.g. results processing in a method, both sides of a comparison).
- `"method": true` on a rubric lets the top band of a method/plan question skip
  `link: true` (AQA wants a logical sequence there, not "because").
- `"firstN": 2` on "Give two..." / "Name three..." questions: only the first N items
  the student lists are marked (AQA list principle). Add a test where a wrong first
  item costs the mark.
- Wildcards: `diffus*` matches diffuse, diffusion, diffusing. Prefer wildcards to
  listing every word form.
- Maths symbols: the marker reads `÷`, `/` (between words) and "divided by" all as
  "divided by", and `×` / "multiplied by" as "times". So a pattern
  `{ "terms": ["mass", "÷", "volume"], "ordered": true }` matches "mass ÷ volume",
  "mass / volume" and "mass divided by volume", but not "mass × volume".
- A `*` can end ANY word in a multi-word term: `"liv* longer"` matches "lives longer" and "living longer".
- Possessives are stripped before matching ("substrate's" reads as "substrate"), and
  abbreviations such as d.c., a.c., e.g. are read as "dc", "ac", "eg" and do not end a
  sentence. One- and two-letter words (I, V, A, pH) match exactly, with no plural.
- `firstN` splits a list item at "and"/"or" only when both sides are short (two words
  or fewer, ignoring a/an/the): "vomiting and diarrhoea" is two answers, "keep raw and
  cooked food separate" is one.
- Symbols are read as words: ½ "half", ρ "rho", λ "lambda", Δ "delta", θ "theta", Ω "ohm", μ "micro", √ "root". Write them in patterns as symbols or words, e.g. `["half|½", "m", "v²|v2|v squared"]`.
- Minus signs (− and -) and superscript digits are kept ("electron −1", "Cl⁻", "¹⁴C"); write charges as "cl⁻|cl-". "non-metal"/"non metal" are read as one word "nonmetal", so "metal" never matches inside it; to credit non-metals write "nonmetal*|non-metal*".
- Case-sensitive terms: start a term with `=` to match exactly what the student typed, capitals included: `["=Tt", "parent*|genotype"]` matches "Tt" but not "tt" or "TT". Alternatives work: `"=Bb|bB"`. Use this for allele letters, genotypes, and anywhere capitals carry meaning (genus capitalised, species lower case).
- Small raised/lowered characters are read as normal ones: H₂O = H2O, Cu²⁺ = Cu2+, CₙH₂ₙ₊₂ = CnH2n+2, 10⁻⁹ = 10-9, cm³ = cm3. Write formulae once in either form. Contracted negatives must be written out in patterns as wasnt|isnt|dont (a bare "nt" term matches nothing).
- Powers of ten: "10²³", "10^23" and "10 23" all read as "10 23" (and 10⁻⁹ as "10 -9"), so write `"10 23|10²³"` or just "10 23".
