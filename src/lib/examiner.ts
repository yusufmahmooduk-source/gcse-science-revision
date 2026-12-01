"use client";

export interface MarkPoint {
  markingPoint: string;
  awarded: boolean;
  evidence: string;
  hint: string;
}

export interface AiMark {
  score: number;
  max: number;
  points: MarkPoint[];
  level: string;
  summary: string;
  examTip: string;
}

export type AiResult = { ok: true; mark: AiMark } | { ok: false; reason: "unavailable" | "visitor_limit" | "site_limit" | "failed" };

/** Sends a written answer to the site's AI examiner. Never throws. */
export async function aiMark(qid: string, answer: string): Promise<AiResult> {
  try {
    const r = await fetch("/api/mark", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ qid, answer }),
    });
    if (r.ok) return { ok: true, mark: (await r.json()) as AiMark };
    const body = await r.json().catch(() => ({}));
    if (r.status === 503) return { ok: false, reason: "unavailable" };
    if (r.status === 429) return { ok: false, reason: body.error === "site_limit" ? "site_limit" : "visitor_limit" };
    return { ok: false, reason: "failed" };
  } catch {
    return { ok: false, reason: "failed" };
  }
}

export const FALLBACK_MESSAGE: Record<Exclude<AiResult, { ok: true }>["reason"], string> = {
  unavailable: "The AI examiner isn't switched on yet, so mark this one yourself, strictly.",
  visitor_limit: "You've reached today's limit for AI marking, so mark this one yourself, strictly. AI marking is back tomorrow.",
  site_limit: "AI marking is busy today, so mark this one yourself, strictly.",
  failed: "The AI examiner couldn't mark this just now, so mark it yourself, strictly.",
};
