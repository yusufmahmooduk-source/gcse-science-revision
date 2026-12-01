import type { Question } from "./types";

/** Parses a student's numeric answer. Accepts 4.5, 4,500, 4.5e-3, 4.5 x 10^-3, 4.5×10-3, 4.5 × 10⁻³ and trailing units. */
export function parseNumber(input: string): number | null {
  const sup: Record<string, string> = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁻": "-", "⁺": "+" };
  let s = input.trim().replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]/g, (c) => sup[c]).replace(/−/g, "-");
  // thousands separators: 4,600,000 or 4 600 000
  while (/\d[, ]\d{3}(?!\d)/.test(s)) s = s.replace(/(\d)[, ](\d{3})(?!\d)/, "$1$2");
  const sci = s.match(/^([-+]?\d*\.?\d+)\s*(?:x|×|\*)\s*10\s*\^?\s*\(?([-+]?\d+)\)?/i);
  if (sci) return parseFloat(sci[1]) * Math.pow(10, parseInt(sci[2], 10));
  const plain = s.match(/^([-+]?\d*\.?\d+(?:e[-+]?\d+)?)/i);
  if (plain) return parseFloat(plain[1]);
  return null;
}

const WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5 };

/** Precision the question demands, read from its wording the way an examiner would. */
export function requiredPrecision(question: string): { kind: "sf" | "dp" | "std" | null; n: number } {
  const t = question.toLowerCase();
  const sf = t.match(/\b(\d|one|two|three|four|five)\s*(?:significant figures?|sig\.? ?figs?|s\.?f\.?)/);
  if (sf) return { kind: "sf", n: WORDS[sf[1]] ?? Number(sf[1]) };
  const dp = t.match(/\b(\d|one|two|three|four|five)\s*(?:decimal places?|d\.p\.?)/);
  if (dp) return { kind: "dp", n: WORDS[dp[1]] ?? Number(dp[1]) };
  if (/standard form/.test(t)) return { kind: "std", n: 0 };
  return { kind: null, n: 0 };
}

/** The digits the student actually wrote (mantissa only for standard form). */
function writtenDigits(input: string): { mantissa: string; isStd: boolean } {
  const sup: Record<string, string> = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁻": "-", "⁺": "+" };
  let s = input.trim().replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]/g, (c) => sup[c]).replace(/−/g, "-");
  while (/\d[, ]\d{3}(?!\d)/.test(s)) s = s.replace(/(\d)[, ](\d{3})(?!\d)/, "$1$2");
  const std = s.match(/^[-+]?(\d*\.?\d+)\s*(?:x|×|\*)\s*10/i) || s.match(/^[-+]?(\d*\.?\d+)e[-+]?\d+/i);
  if (std) return { mantissa: std[1], isStd: true };
  const plain = s.match(/^[-+]?(\d*\.?\d+)/);
  return { mantissa: plain ? plain[1] : "", isStd: false };
}

function sigFigRange(m: string): [number, number] {
  const hasPoint = m.includes(".");
  const digits = m.replace(".", "").replace(/^0+/, "");
  if (!digits) return [1, 1];
  if (hasPoint) return [digits.length, digits.length];
  const trimmed = digits.replace(/0+$/, "");
  return [Math.max(1, trimmed.length), digits.length];
}

const same = (a: number, b: number) => (b === 0 ? Math.abs(a) < 1e-12 : Math.abs(a - b) <= Math.abs(b) * 1e-9);

/**
 * AQA-strict marking of a final numerical answer.
 * - If the question asks for significant figures, decimal places or standard form,
 *   the answer must be in exactly that form, or the mark is lost.
 * - Otherwise the value must match within tolerance, or be the answer correctly
 *   rounded to 2 or 3 significant figures (as AQA mark schemes allow).
 */
export function markNumeric(q: Question, input: string): { correct: boolean; value: number | null; reason: string } {
  const v = parseNumber(input);
  if (v === null || q.numericAnswer === undefined) return { correct: false, value: v, reason: "That isn't a number an examiner could read. Write just the number in the answer space." };
  const target = q.numericAnswer;
  const tol = Math.max(q.tolerance ?? 0.01, 1e-9);
  const close = (a: number, b: number) => (b === 0 ? Math.abs(a) < 1e-9 : Math.abs(a - b) / Math.abs(b) <= tol + 1e-12);
  const need = requiredPrecision(q.question);
  const { mantissa, isStd } = writtenDigits(input);

  if (need.kind === "sf") {
    const r = parseFloat(target.toPrecision(need.n));
    const [lo, hi] = sigFigRange(mantissa);
    if (same(v, r) && lo <= need.n && need.n <= hi) return { correct: true, value: v, reason: "" };
    if (close(v, target) || same(v, r)) return { correct: false, value: v, reason: `Your value is right, but the question asks for ${need.n} significant figure${need.n === 1 ? "" : "s"}. An examiner would not give this mark.` };
    return { correct: false, value: v, reason: "Your final answer is wrong. Check each step of your working." };
  }
  if (need.kind === "dp") {
    const r = parseFloat(target.toFixed(need.n));
    const places = mantissa.includes(".") ? mantissa.split(".")[1].length : 0;
    if (!isStd && same(v, r) && places === need.n) return { correct: true, value: v, reason: "" };
    if (close(v, target) || same(v, r)) return { correct: false, value: v, reason: `Your value is right, but the question asks for ${need.n} decimal place${need.n === 1 ? "" : "s"}. An examiner would not give this mark.` };
    return { correct: false, value: v, reason: "Your final answer is wrong. Check each step of your working." };
  }
  if (need.kind === "std") {
    const m = parseFloat(mantissa);
    const okForm = isStd && m >= 1 && m < 10;
    if (okForm && close(v, target)) return { correct: true, value: v, reason: "" };
    if (close(v, target)) return { correct: false, value: v, reason: "Your value is right, but it isn't in standard form (a number from 1 to 10 multiplied by a power of 10, e.g. 3.2 × 10^-4). An examiner would not give this mark." };
    return { correct: false, value: v, reason: "Your final answer is wrong. Check each step of your working, especially the power of 10." };
  }
  const rounded = [2, 3].map((sf) => (target === 0 ? 0 : parseFloat(target.toPrecision(sf))));
  if (close(v, target) || rounded.some((r) => same(v, r))) return { correct: true, value: v, reason: "" };
  if (Math.abs(target) > 0 && [10, 100, 1000, 1e6].some((k) => close(v * k, target) || close(v / k, target)))
    return { correct: false, value: v, reason: "Your answer is out by a power of 10. Check your unit conversions (for example g to kg, cm to m, minutes to seconds)." };
  if (close(-v, target)) return { correct: false, value: v, reason: "Your answer has the wrong sign." };
  return { correct: false, value: v, reason: "Your final answer is wrong. Check each step of your working." };
}

/** Suggests a mark for a short answer by spotting key words. The student confirms the final mark. */
export function suggestShort(q: Question, input: string): { hits: string[]; suggested: number } {
  const text = input.toLowerCase();
  const hits = (q.acceptedAnswers ?? []).filter((a) => {
    const words = a.toLowerCase().split(/[\s/]+/).filter((w) => w.length > 3);
    if (!words.length) return text.includes(a.toLowerCase());
    return words.every((w) => text.includes(w.replace(/s$/, "")));
  });
  return { hits, suggested: Math.min(q.marks, hits.length) };
}

export function formatNumber(n: number): string {
  if (n !== 0 && (Math.abs(n) < 0.001 || Math.abs(n) >= 1e6)) {
    const [m, e] = n.toExponential(3).split("e");
    return `${parseFloat(m)} × 10^${parseInt(e, 10)}`;
  }
  return String(parseFloat(n.toPrecision(6)));
}
