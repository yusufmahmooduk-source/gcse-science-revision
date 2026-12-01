// Automatic marker for written answers, using a per-question marking guide ("rubric").
// Plain JavaScript so both the website and the content checker can use it.
//
// Rubric shape (on each short/extended question):
// {
//   points: [{ text, hint, any: [["term", "term"], ...], reject?: [[...]], marks?: 1 }],
//   bands?: [{ points: 4, mark: 6, link: true }, ...],   // levels-of-response questions
//   modelAnswer: "a full-mark answer",
//   tests: [{ answer: "...", expect: 6 }, { answer: "...", expect: 0 }]
// }
// A pattern (one inner array) matches when every term in it appears in the SAME sentence.
// A term may list alternatives with "|", and end with "*" to match any word ending
// ("diffus*" matches diffuse, diffusion, diffuses). Multi-word terms ("partially permeable")
// must appear as a phrase. Plurals of plain words are accepted automatically.
// Harsh rules: a sentence containing a negation (not, no, never, cannot, n't ...) only
// matches a pattern that itself contains a negation term; any "reject" pattern found
// anywhere in the answer cancels that point (contradiction).

const NEGATIONS = ["not", "no", "never", "cannot", "cant", "dont", "doesnt", "isnt", "arent", "wont", "wasnt", "werent", "didnt", "neither", "nor", "without"];
const LINKS = /\b(because|so|therefore|thus|hence|this means|which means|meaning|as a result|due to|leads? to|causes?|so that|resulting in|this is why)\b/;

export function normalise(text) {
  return String(text)
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/n't\b/g, "nt")
    .replace(/'/g, "")
    .replace(/[“”"]/g, " ")
    .replace(/[^a-z0-9.%°\s→⁺⁻₀-₉²³+-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function sentences(text) {
  return String(text)
    .split(/(?<=[.!?;\n])\s+|\n+/)
    .map((s) => normalise(s).replace(/[.!?;]+$/g, "").trim())
    .filter(Boolean);
}

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function wordRegex(word) {
  if (word.endsWith("*")) return `${esc(word.slice(0, -1))}[a-z0-9]*`;
  // plain word: allow simple plurals / verb -s
  return `${esc(word)}(?:s|es)?`;
}

const cache = new Map();
function termRegex(term) {
  if (cache.has(term)) return cache.get(term);
  const alts = term
    .split("|")
    .map((a) => normalise(a.trim()).replace(/[.]/g, (m) => m))
    .filter(Boolean)
    .map((a) => a.split(" ").map(wordRegex).join("\\s+"));
  const re = new RegExp(`(?:^|[^a-z0-9])(?:${alts.join("|")})(?![a-z0-9])`);
  cache.set(term, re);
  return re;
}

const hasNegation = (s) => NEGATIONS.some((n) => new RegExp(`(?:^|\\s)${n}(?:\\s|$)`).test(s));
const patternNegates = (pattern) => pattern.some((t) => t.split("|").some((a) => NEGATIONS.includes(normalise(a))));

function patternInSentence(pattern, s) {
  if (hasNegation(s) && !patternNegates(pattern)) return false;
  return pattern.every((t) => termRegex(t).test(s));
}

function findPattern(patterns, sents) {
  for (const p of patterns ?? []) for (const s of sents) if (patternInSentence(p, s)) return { pattern: p, sentence: s };
  return null;
}

/**
 * Marks an answer. Returns { score, max, level, points: [{ markingPoint, awarded, evidence, hint }], summary, linked }.
 */
export function markWithRubric(rubric, maxMarks, answer) {
  const sents = sentences(answer);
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
    const ok = [...rubric.bands].sort((a, b) => b.mark - a.mark).find((b) => n >= b.points && (!b.link || linked));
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
  else if (rubric.bands?.length && got.length >= (rubric.bands.find((b) => b.link)?.points ?? 99) && !linked)
    summary = "You've got the right ideas, but they're listed rather than linked. Top marks need a logical chain: use 'because', 'so' and 'therefore' to connect each step.";
  else if (score === 0) summary = "None of the marking points is clearly made. Use precise scientific words, and say exactly what happens and why.";
  else summary = `You made ${got.length} of the ${points.length} marking points clearly. Look at the hints below for what's missing.`;
  return { score, max: maxMarks, level, points, summary, linked };
}
