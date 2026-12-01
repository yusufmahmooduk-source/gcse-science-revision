"use client";
import { useState } from "react";
import type { Question } from "@/lib/types";
import type { AiMark } from "@/lib/examiner";
import { Text } from "./ui";

/** Score banner shown straight after marking. */
export function ScoreBanner({ score, max, note }: { score: number; max: number; note?: string }) {
  const full = score === max;
  const tone = full ? "border-green-600 bg-green-50 dark:bg-green-500/10" : score > 0 ? "border-amber-500 bg-amber-50 dark:bg-amber-500/10" : "border-rose-500 bg-rose-50 dark:bg-rose-500/10";
  return (
    <div className={`mt-4 rounded-lg border-l-4 p-4 ${tone}`}>
      <p className="text-lg font-bold">
        {score} / {max} {max === 1 ? "mark" : "marks"}
        <span className="ml-2 text-sm font-semibold">{full ? "Full marks" : score > 0 ? "Some marks lost" : "No marks"}</span>
      </p>
      {note && <p className="mt-1 text-sm">{note}</p>}
    </div>
  );
}

/** AI examiner feedback: earned points with evidence, missed points as hints only (until revealed). */
export function AiFeedback({ mark, revealed }: { mark: AiMark; revealed: boolean }) {
  return (
    <div className="mt-3 space-y-3 text-sm">
      {mark.level && <p className="font-semibold">Examiner&apos;s level: {mark.level}</p>}
      <p>{mark.summary}</p>
      {mark.points.length > 0 && (
        <ul className="space-y-2">
          {mark.points.map((p, i) => (
            <li key={i} className={`rounded-md border p-3 ${p.awarded ? "border-green-600/40" : "border-rose-500/40"}`}>
              <p className="font-semibold">
                {p.awarded ? "✓ Mark awarded" : "✗ Mark not awarded"}
                {(p.awarded || revealed) && <span className="font-normal text-muted">: {p.markingPoint}</span>}
              </p>
              {p.awarded && p.evidence && <p className="mt-1 italic text-muted">You wrote: &ldquo;{p.evidence}&rdquo;</p>}
              {!p.awarded && p.hint && <p className="mt-1">Hint: {p.hint}</p>}
            </li>
          ))}
        </ul>
      )}
      {mark.examTip && <p className="rounded-md bg-bg p-3">💡 Exam tip: {mark.examTip}</p>}
    </div>
  );
}

/**
 * Strict self-marking, used only when AI marking isn't available.
 * The student must tick each mark-scheme point their answer clearly makes.
 */
export function StrictSelfMark({ q, onConfirm, message }: { q: Question; onConfirm: (score: number) => void; message: string }) {
  const [ticked, setTicked] = useState<boolean[]>(q.markScheme.map(() => false));
  const score = Math.min(q.marks, ticked.filter(Boolean).length);
  return (
    <div className="mt-4 rounded-lg border border-accent bg-accent-soft p-4 text-sm">
      <p className="font-semibold">{message}</p>
      <p className="mt-1">
        Tick a point only if your answer clearly says it, using the right scientific words. If it&apos;s vague, or you wrote something that contradicts it, don&apos;t tick it. Real examiners give no benefit of the doubt.
      </p>
      <ul className="mt-3 space-y-2">
        {q.markScheme.map((m, i) => (
          <li key={i}>
            <label className="flex cursor-pointer items-start gap-2">
              <input type="checkbox" className="mt-1" checked={ticked[i]} onChange={() => setTicked(ticked.map((t, j) => (j === i ? !t : t)))} />
              <span>
                <Text>{m}</Text>
              </span>
            </label>
          </li>
        ))}
      </ul>
      <button onClick={() => onConfirm(score)} className="mt-3 rounded-lg bg-accent px-4 py-2 font-semibold text-white">
        Confirm my mark: {score}/{q.marks}
      </button>
    </div>
  );
}
