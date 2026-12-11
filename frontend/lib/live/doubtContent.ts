// ============================================================
// Doubt content
//
// The split board needs words. They come from the grounded answer route, which
// answers only from the topic's own record. When the API or the model is not
// available, the current step's own sentence is used and the analogy and check
// are left out — the board then says less, not something false.
// ============================================================

import type { DoubtContent } from "./doubt";

export interface DoubtContentRequest {
  topicId?: string;
  question: string;
  /** The step's own sentence, used when the answer route is unavailable. */
  fallbackExplanation: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

const CHECK = "Can you say that in your own words?";

export async function doubtContentFor(request: DoubtContentRequest): Promise<DoubtContent> {
  const fallback: DoubtContent = {
    question: request.question,
    explanation: request.fallbackExplanation,
    analogy: "",
    check: "",
  };

  const doFetch = request.fetchImpl ?? (typeof fetch === "function" ? fetch : null);
  if (!doFetch || !request.topicId) return fallback;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), request.timeoutMs ?? 9000);
  try {
    const response = await doFetch("/api/tutor/answer", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        topicId: request.topicId,
        question: request.question,
        language: "en",
      }),
      signal: controller.signal,
    });
    if (!response.ok) return fallback;
    const payload = (await response.json()) as { answer?: unknown };
    const answer = typeof payload.answer === "string" ? payload.answer.trim() : "";
    if (!answer) return fallback;
    return { question: request.question, explanation: answer, analogy: "", check: CHECK };
  } catch {
    return fallback;
  } finally {
    clearTimeout(timer);
  }
}
