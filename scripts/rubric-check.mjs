// Checks one written question's marking guide (rubric) and runs its built-in tests.
import { markWithRubric } from "../src/lib/rubricMarker.mjs";

export function checkRubric(q) {
  const r = q.rubric;
  if (!r) return ["missing"];
  const e = [];
  if (!Array.isArray(r.points) || !r.points.length) return ["needs points"];
  r.points.forEach((p, i) => {
    if (!p.text || !p.hint) e.push(`point ${i + 1} needs text and hint`);
    const ok = (arr) => Array.isArray(arr) && arr.length && arr.every((pat) => Array.isArray(pat) && pat.length && pat.every((t) => typeof t === "string" && t.trim()));
    if (!ok(p.any)) e.push(`point ${i + 1}: "any" must be a non-empty list of non-empty term lists`);
    if (p.reject !== undefined && !ok(p.reject)) e.push(`point ${i + 1}: bad "reject"`);
  });
  if (q.type === "extended") {
    if (!Array.isArray(r.bands) || !r.bands.length) e.push("extended needs bands");
    else {
      const top = Math.max(...r.bands.map((b) => b.mark));
      if (top !== q.marks) e.push(`top band mark ${top} != ${q.marks}`);
      if (!r.bands.find((b) => b.mark === top)?.link) e.push("top band must need linked reasoning (link: true)");
      if (r.bands.some((b) => !(b.points >= 1) || !(b.mark >= 1))) e.push("bands need points >= 1 and mark >= 1");
    }
  } else {
    const total = r.points.reduce((t, p) => t + (p.marks ?? 1), 0);
    if (total < q.marks) e.push(`points only add up to ${total} of ${q.marks} marks`);
  }
  if (typeof r.modelAnswer !== "string" || r.modelAnswer.length < 10) e.push("needs modelAnswer");
  else {
    const m = markWithRubric(r, q.marks, r.modelAnswer);
    if (m.score !== q.marks) e.push(`modelAnswer scores ${m.score}/${q.marks}, must score full marks`);
  }
  const tests = r.tests ?? [];
  if (tests.length < 3) e.push("needs >= 3 tests");
  if (!tests.some((t) => t.expect === 0)) e.push("needs a test expecting 0 (vague or wrong answer)");
  if (q.marks >= 2 && !tests.some((t) => t.expect > 0 && t.expect < q.marks)) e.push("needs a part-marks test");
  for (const t of tests) {
    const got = markWithRubric(r, q.marks, t.answer).score;
    if (got !== t.expect) e.push(`test expects ${t.expect} but scores ${got}: "${String(t.answer).slice(0, 70)}"`);
  }
  return e;
}

