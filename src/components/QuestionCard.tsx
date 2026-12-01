"use client";
import { useState } from "react";
import type { Question } from "@/lib/types";
import { markNumeric, formatNumber } from "@/lib/marking";
import { autoMark, type AutoMark } from "@/lib/examiner";
import { recordAttempt, toggleBookmark, useStore, latest } from "@/lib/store";
import ExamQuestion, { isMoney } from "./ExamQuestion";
import { Feedback, ScoreBanner, StrictSelfMark } from "./MarkResult";
import { Badge, Button, Text } from "./ui";

const DIFF = { 1: "Grade 1 to 3", 2: "Grade 4 to 6", 3: "Grade 7 to 9" } as const;

export interface Result {
  score: number;
  max: number;
}

export function formatAnswer(q: Question) {
  if (q.numericAnswer === undefined) return "";
  const n = formatNumber(q.numericAnswer);
  return isMoney(q.unit) ? `${q.unit}${n}` : `${n}${q.unit ? " " + q.unit : ""}`;
}

export function MarkScheme({ q }: { q: Question }) {
  return (
    <div className="mt-4 space-y-3 rounded-lg border border-line bg-bg p-4 text-sm">
      {q.type === "numeric" && q.numericAnswer !== undefined && (
        <p>
          <span className="font-semibold">Answer: </span>
          {q.answerLabel ? `${q.answerLabel} = ` : ""}
          {formatAnswer(q)}
        </p>
      )}
      {q.type === "mcq" && q.options && q.answer !== undefined && (
        <p>
          <span className="font-semibold">Answer: </span>
          {"ABCD"[q.answer]}, {q.options[q.answer]}
        </p>
      )}
      <div>
        <p className="font-semibold">Mark scheme</p>
        <ul className="mt-1 list-disc space-y-1 pl-5">
          {q.markScheme.map((m, i) => (
            <li key={i}>
              <Text>{m}</Text>
            </li>
          ))}
        </ul>
      </div>
      {q.rubric?.modelAnswer && (
        <div>
          <p className="font-semibold">Example full-mark answer</p>
          <p className="mt-1 rounded-md bg-card p-3">
            <Text>{q.rubric.modelAnswer}</Text>
          </p>
        </div>
      )}
      <div>
        <p className="font-semibold">Explanation</p>
        <p className="mt-1 text-muted">
          <Text>{q.explanation}</Text>
        </p>
      </div>
    </div>
  );
}

type Phase = "answering" | "marked" | "selfmark";

export default function QuestionCard({
  q,
  index,
  onDone,
  showMeta = true,
}: {
  q: Question;
  index?: number;
  onDone?: (r: Result) => void;
  showMeta?: boolean;
}) {
  const s = useStore();
  const [value, setValue] = useState("");
  const [phase, setPhase] = useState<Phase>("answering");
  const [score, setScore] = useState(0);
  const [reason, setReason] = useState("");
  const [ai, setAi] = useState<AutoMark | null>(null);
  const [fallbackMsg, setFallbackMsg] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [recorded, setRecorded] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const bookmarked = s.bookmarks.includes(q.id);
  const prev = latest(s, q.id);
  const written = q.type === "short" || q.type === "extended";

  // Only the first marked attempt counts, like a real exam.
  function finish(sc: number) {
    setScore(sc);
    setPhase("marked");
    if (!recorded) {
      recordAttempt(q.id, sc, q.marks);
      onDone?.({ score: sc, max: q.marks });
      setRecorded(true);
    }
  }

  function submit() {
    setRetrying(false);
    if (q.type === "mcq") {
      setReason(value === String(q.answer) ? "" : "That isn't the right box.");
      return finish(value === String(q.answer) ? q.marks : 0);
    }
    if (q.type === "numeric") {
      const r = markNumeric(q, value);
      setReason(r.reason);
      return finish(r.correct ? q.marks : 0);
    }
    const m = autoMark(q, value);
    if (m) {
      setAi(m);
      finish(m.score);
    } else {
      setFallbackMsg("Automatic marking isn't ready for this question yet, so mark it yourself, strictly.");
      setPhase("selfmark");
    }
  }

  function tryAgain() {
    setPhase("answering");
    setRetrying(true);
    setAi(null);
    setReason("");
    if (q.type !== "short" && q.type !== "extended") setValue("");
  }

  function reset() {
    tryAgain();
    setRevealed(false);
  }

  const locked = phase !== "answering";
  const full = phase === "marked" && score === q.marks;

  return (
    <div className="paper p-5 sm:p-6">
      {showMeta && (
        <div className="mb-4 flex flex-wrap items-center gap-1.5 border-b border-line pb-3">
          <Badge>{DIFF[q.difficulty]}</Badge>
          {q.tier === "higher" && <Badge tone="rose">Higher</Badge>}
          {q.source && <span className="text-xs text-muted">{q.source.title}</span>}
          {prev && <Badge tone={prev.score === prev.max ? "accent" : "amber"}>Last time: {prev.score}/{prev.max}</Badge>}
          <button
            onClick={() => toggleBookmark(q.id)}
            title={bookmarked ? "Remove bookmark" : "Bookmark this question"}
            className={`ml-auto text-lg ${bookmarked ? "text-amber-500" : "text-muted"}`}
          >
            {bookmarked ? "★" : "☆"}
          </button>
        </div>
      )}

      <ExamQuestion
        q={q}
        number={(index ?? 0) + 1}
        value={value}
        onChange={setValue}
        locked={locked}
        reveal={phase === "marked" && q.type === "mcq"}
        revealCorrect={revealed || full}
        onEnter={() => phase === "answering" && submit()}
      />

      {phase === "answering" && (
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button onClick={submit} disabled={q.type === "mcq" ? value === "" : !value.trim()}>
            {written ? "Submit for marking" : "Mark my answer"}
          </Button>
          {retrying && <span className="text-xs text-muted">Second attempt: practice only. Your first mark is the one recorded.</span>}
          {!retrying && written && <span className="text-xs text-muted">Marked instantly and strictly, like the real exam.</span>}
        </div>
      )}

      {phase === "selfmark" && (
        <StrictSelfMark
          q={q}
          message={fallbackMsg}
          onConfirm={(sc) => {
            setRevealed(true);
            finish(sc);
          }}
        />
      )}

      {phase === "marked" && (
        <>
          <ScoreBanner
            score={score}
            max={q.marks}
            note={
              full
                ? undefined
                : ai
                  ? "Read the marking notes below. Can you see what went wrong? Try to fix it before you look at the mark scheme."
                  : `${reason} Can you spot your mistake? Have another go before you look at the answer.`
            }
          />
          {ai && <Feedback mark={ai} revealed={revealed} />}
          <div className="mt-4 flex flex-wrap gap-2">
            {!full && !revealed && (
              <Button onClick={tryAgain}>{written ? "Improve my answer" : "Have another go"}</Button>
            )}
            {!revealed && (
              <Button variant="ghost" onClick={() => setRevealed(true)}>
                {full ? "See the mark scheme" : "Show me the answer"}
              </Button>
            )}
            {revealed && (
              <Button variant="ghost" onClick={reset}>
                Start this question again
              </Button>
            )}
          </div>
          {revealed && <MarkScheme q={q} />}
        </>
      )}
    </div>
  );
}
