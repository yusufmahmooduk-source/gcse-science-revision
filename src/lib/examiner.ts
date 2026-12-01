"use client";
import type { Question } from "./types";
import { markWithRubric } from "./rubricMarker.mjs";

export interface MarkPoint {
  markingPoint: string;
  awarded: boolean;
  evidence: string;
  hint: string;
}

export interface AutoMark {
  score: number;
  max: number;
  points: MarkPoint[];
  level: string;
  summary: string;
}

/** Marks a written answer instantly against the question's marking guide. Null if the question has no guide yet. */
export function autoMark(q: Question, answer: string): AutoMark | null {
  if (!q.rubric) return null;
  return markWithRubric(q.rubric, q.marks, answer) as AutoMark;
}
