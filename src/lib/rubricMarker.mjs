// Automatic marker for written answers, using a per-question marking guide ("rubric").
// Plain JavaScript so both the website and the content checker can use it.
//
// Rubric shape (on each short/extended question):
// {
//   points: [{ text, hint, any: [["term", "term"], ...], reject?: [[...]], marks?: 1, ordered?: false }],
//   bands?: [{ points: 4, mark: 6, link: true, requires?: [1, 3] }, ...],   // levels-of-response
//   firstN?: 2,          // "Give two..." questions: only the first N answers given are marked
//   method?: true,       // method questions: top band may skip linked reasoning
//   modelAnswer: "a full-mark answer",
//   tests: [{ answer: "...", expect: 6 }, { answer: "...", expect: 0 }]
// }
// Patterns can be written as a plain list of terms, or as { "terms": [...], "ordered": true }
// to require the terms in that order ("from dilute ... to concentrated").
// A pattern (one inner array) matches when every term in it appears in the SAME sentence.
// A term may list alternatives with "|", and end with "*" to match any word ending
// ("diffus*" matches diffuse, diffusion, diffuses). Multi-word terms ("partially permeable")
// must appear as a phrase. Plurals of plain words are accepted automatically.
// Harsh rules: a term preceded closely (within 3 words) by a negation (not, no, never,
// cannot, n't ...) doesn't count, unless the pattern itself contains a negation term;
// any "reject" pattern found anywhere in the answer cancels that point (contradiction).

const NEGATIONS = ["not", "no", "never", "cannot", "cant", "dont", "doesnt", "isnt", "arent", "wont", "wasnt", "werent", "didnt", "couldnt", "wouldnt", "shouldnt", "hasnt", "havent", "hadnt", "neither", "nor", "without", "unable", "none", "hardly", "barely", "scarcely"];
const LINKS = /\b(because|so|therefore|thus|hence|this means|which means|meaning|as a result|due to|leads? to|causes?|so that|resulting in|this is why|whereas|however|in contrast|compared with|compared to)\b/;

export function normalise(text) {
  return String(text)
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/'s\b/g, "")
    .replace(/n't\b/g, "nt")
    .replace(/\b([a-z])\.([a-z])\.?(?![a-z])/g, "$1$2")
    .replace(/÷|\bdivided by\b|(?<=[a-z0-9)\]]\s*)\/(?=\s*[a-z0-9(])/g, " divided by ")
    .replace(/×|\bmultiplied by\b/g, " times ")
    .replace(/½/g, " half ").replace(/ρ/g, " rho ").replace(/λ/g, " lambda ").replace(/[Δδ]/g, " delta ")
    .replace(/θ/g, " theta ").replace(/Ω/g, " ohm ").replace(/[μµ]/g, " micro").replace(/√/g, " root ")
    .replace(/'/g, "")
    .replace(/[“”"]/g, " ")
    .replace(/[−–]/g, "-")
    // powers of ten: 10²³ and 10^23 both read as "10 23"
    .replace(/10\s*\^?\s*([⁰¹²³⁴-⁹⁻⁺]+)/g, (_, p) => "10 " + p.replace(/[⁰¹²³⁴-⁹]/g, (c) => ({ "⁰": "0", "¹": "1", "²": "2", "³": "3" })[c] ?? String(c.charCodeAt(0) - 0x2070)).replace(/⁻/g, "-").replace(/⁺/g, "+"))
    // read sub/superscripts as normal characters: H₂O = H2O, Cu²⁺ = Cu2+, CₙH₂ₙ₊₂ = CnH2n+2
    .replace(/[₀-₉]/g, (c) => String(c.charCodeAt(0) - 0x2080))
    .replace(/[⁰¹²³⁴-⁹]/g, (c) => ({ "⁰": "0", "¹": "1", "²": "2", "³": "3" })[c] ?? String(c.charCodeAt(0) - 0x2070))
    .replace(/[ₙⁿ]/g, "n").replace(/[₊⁺]/g, "+").replace(/[₋⁻]/g, "-").replace(/ₓ/g, "x")
    .replace(/\bnon[\s-]+(?=[a-z])/g, "non")
    .replace(/[^a-z0-9.,%°\s→⁺⁻₀-₉⁰¹²³⁴⁵⁶⁷⁸⁹+-]/g, " ")
    .replace(/,(?!\d)/g, " , ")
    .replace(/\s+/g, " ")
    .trim();
}

function sentences(text) {
  return String(text)
    .replace(/\b([a-zA-Z])\.([a-zA-Z])\.?(?![a-zA-Z])/g, "$1$2")
    .split(/(?<=[.!?;\n])\s+|\n+/)
    .map((raw) => {
      const n = normalise(raw).replace(/[.!?;]+$/g, "").trim();
      const out = new String(n); // normalised text, with the original kept for case-sensitive terms
      out.raw = raw.replace(/[.!?;]+\s*$/g, "");
      return out;
    })
    .filter((x) => x.length);
}

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function wordRegex(word) {
  if (word.endsWith("*")) return `${esc(word.slice(0, -1))}[a-z0-9]*`;
  if (word.length <= 2) return esc(word); // single letters/symbols: exact only
  return `${esc(word)}(?:s|es)?`; // plain word: allow simple plurals / verb -s
}

const cache = new Map();
function termRegex(term) {
  if (cache.has(term)) return cache.get(term);
  const alts = term
    .split("|")
    .map((a) =>
      a
        .trim()
        .split(/\s+/)
        .map((w) => {
          const star = w.endsWith("*");
          const n = normalise(w.replace(/\*+$/, ""));
          return n ? n.split(" ").map((x, i, arr) => wordRegex(i === arr.length - 1 && star ? x + "*" : x)).join("\\s+(?:,\\s+)?") : "";
        })
        .filter(Boolean)
        .join("\\s+(?:,\\s+)?"),
    )
    .filter(Boolean);
  const re = new RegExp(`(?:^|[^a-z0-9])(${alts.join("|")})(?![a-z0-9]|,\\d)`, "g");
  cache.set(term, re);
  return re;
}

const isNegationTerm = (t) => t.split("|").some((a) => NEGATIONS.includes(normalise(a)));
const NEG_BEFORE = new RegExp(`(?:^|\\s)(?:${NEGATIONS.join("|")})(?:\\s+\\S+){0,3}\\s*$`);

/** All positions where a term occurs in a sentence and is not negated just before it. */
function termHits(term, s, allowNegated) {
  const re = termRegex(term);
  re.lastIndex = 0;
  const hits = [];
  let m;
  while ((m = re.exec(s))) {
    const start = m.index + m[0].length - m[1].length;
    // only look back within the same clause (stop at a comma or a joining word)
    const before = s.slice(0, start).split(/ , | which | that | but | so | because | whereas | while | and /).pop();
    if (allowNegated || !NEG_BEFORE.test(" " + before)) hits.push(start);
    re.lastIndex = m.index + 1;
  }
  return hits;
}

/** "=Tt" style term: exact, case-sensitive match against what the student typed. */
function exactHit(term, raw) {
  return term
    .slice(1)
    .split("|")
    .some((a) => new RegExp(`(?:^|[^A-Za-z0-9])${esc(a.trim())}(?![A-Za-z0-9])`).test(raw ?? ""));
}

function patternInSentence(pattern, sentence) {
  const s = String(sentence);
  const all = Array.isArray(pattern) ? pattern : pattern.terms;
  if (!all.filter((t) => t.startsWith("=")).every((t) => exactHit(t, sentence.raw))) return false;
  const terms = all.filter((t) => !t.startsWith("="));
  const ordered = !Array.isArray(pattern) && pattern.ordered;
  const allowNegated = terms.some(isNegationTerm);
  let last = -1;
  for (const t of terms) {
    const hits = termHits(t, s, allowNegated || isNegationTerm(t));
    if (!hits.length) return false;
    if (ordered) {
      const next = hits.find((h) => h > last);
      if (next === undefined) return false;
      last = next;
    }
  }
  return true;
}

function findPattern(patterns, sents) {
  for (const p of patterns ?? []) for (const s of sents) if (patternInSentence(p, s)) return { pattern: p, sentence: String(s) };
  return null;
}

/** For "Give two..." questions: keep only the first N answers the student listed. */
function firstAnswers(answer, n) {
  const clean = (arr) => arr.map((x) => x.trim()).filter((x) => x.length > 0);
  const items = clean(String(answer).replace(/(^|\n|[.;,]\s+)\s*\d+[.)]\s+/g, "$1").split(/\n+|;|,|\.\s/)).flatMap((item) => {
    // "vomiting and diarrhoea" is two answers; "keep raw and cooked food separate" is one
    const parts = item.split(/\s+(?:and|also|or)\s+/);
    const words = (p) => p.trim().split(/\s+/).filter((w) => !/^(a|an|the|some)$/i.test(w)).length;
    return parts.length > 1 && parts.every((p) => words(p) <= 2) ? clean(parts) : [item];
  });
  return items.slice(0, n).join(". ");
}

/**
 * Marks an answer. Returns { score, max, level, points: [{ markingPoint, awarded, evidence, hint }], summary, linked }.
 */
export function markWithRubric(rubric, maxMarks, answer) {
  const marked = rubric.firstN ? firstAnswers(answer, rubric.firstN) : answer;
  const sents = sentences(marked);
  const linked = LINKS.test(normalise(answer));
  const points = rubric.points.map((p) => {
    const hit = findPattern(p.any, sents);
    const contradicted = !!findPattern(p.reject, sents);
    const awarded = !!hit && !contradicted;
    return {
      markingPoint: p.text,
      awarded,
      evidence: awarded ? hit.sentence : "",
      hint: awarded ? "" : contradicted ? `You've contradicted yourself on this point: ${p.hint}` : p.hint,
      marks: p.marks ?? 1,
    };
  });
  const got = points.filter((p) => p.awarded);
  let score;
  let level = "";
  if (rubric.bands?.length) {
    const n = got.length;
    const has = (i) => points[i - 1]?.awarded;
    const ok = [...rubric.bands].sort((a, b) => b.mark - a.mark).find((b) => n >= b.points && (!b.link || linked) && (b.requires ?? []).every(has));
    score = ok ? ok.mark : 0;
    level = score === 0 ? "Level 0" : `Level ${Math.ceil((score / maxMarks) * 3)}`;
  } else {
    score = got.reduce((t, p) => t + p.marks, 0);
  }
  score = Math.max(0, Math.min(maxMarks, score));
  const words = normalise(answer).split(" ").filter(Boolean).length;
  let summary;
  if (!words) summary = "You didn't write an answer, so no marks. In the exam, always write something: a sensible attempt can earn marks.";
  else if (score === maxMarks) summary = "Every marking point is clearly made. That's a full-mark answer.";
  else if (rubric.firstN && normalise(answer).split(/,|;| and |\n/).length > rubric.firstN && score < maxMarks)
    summary = `Only your first ${rubric.firstN} answers are marked, as in the real exam. Give exactly ${rubric.firstN}, and make each one count.`;
  else if (rubric.bands?.length && got.length >= (rubric.bands.find((b) => b.link)?.points ?? 99) && !linked)
    summary = "You've got the right ideas, but they're listed rather than linked. Top marks need a logical chain: use 'because', 'so' and 'therefore' to connect each step.";
  else if (score === 0) summary = "None of the marking points is clearly made. Use precise scientific words, and say exactly what happens and why.";
  else summary = `You made ${got.length} of the ${points.length} marking points clearly. Look at the hints below for what's missing.`;
  return { score, max: maxMarks, level, points, summary, linked };
}
