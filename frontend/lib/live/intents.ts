// ============================================================
// Interruption classifier
//
// Every message from the student is first sorted into one of eight intents.
// The model does this when it is configured; a local rule set does it when the
// network or the key is missing, so doubt handling never stops working.
//
// The result is Zod-validated before the stage acts on it.
// ============================================================

import { z } from "zod";

export const INTENTS = [
  "doubt_current",
  "doubt_past",
  "doubt_future",
  "example_request",
  "repeat_request",
  "confusion",
  "off_topic",
  "quiz_answer",
] as const;

export type Intent = (typeof INTENTS)[number];

export const intentSchema = z.object({
  intent: z.enum(INTENTS),
  confidence: z.number().min(0).max(1),
  reason: z.string().max(160),
  /** Set when the question is too vague to answer, so the teacher asks one. */
  clarifying_question: z.string().max(120).optional(),
});

export type IntentResult = z.infer<typeof intentSchema>;

export interface ClassifyContext {
  conceptTitle?: string;
  /** The lesson has taught this concept already. */
  conceptTaught?: boolean;
  /** The concept comes later in the script. */
  conceptUpcoming?: boolean;
}

const HAS_PAST = /\b(earlier|before|previous|last time|ago|remember when|we saw|already did)\b/i;
const HAS_FUTURE = /\b(later|next|will we|are we going to|after this|coming up)\b/i;
const EXAMPLE = /\b(example|analogy|real life|real-life|another way|like what|give me a)\b/i;
const REPEAT = /\b(repeat|again|say that|say it|didn'?t catch|come again)\b/i;
const CONFUSED = /\b(confus\w*|don'?t understand|do not get|not clear|lost|stuck|makes no sense)\b/i;
const QUIZ = /^\s*(a|b|c|d)[).:\s-]/i;
const OFF_TOPIC =
  /\b(football|cricket|match|tonight|movie|film|song|weather|stock|bitcoin|politics|recipe|game)\b/i;

/**
 * Local classifier: ordered rules, no model. Scores are deliberately modest;
 * the important part is that the intent is usable and honest about confidence.
 */
export function classifyLocally(question: string, context: ClassifyContext = {}): IntentResult {
  const text = question.trim();
  const lower = text.toLowerCase();
  const short = text.split(/\s+/).filter(Boolean).length <= 2;

  if (OFF_TOPIC.test(lower)) {
    return { intent: "off_topic", confidence: 0.7, reason: "no link to the lesson" };
  }
  if (QUIZ.test(lower) && /^\s*[a-d][).:\s-]/i.test(lower) && text.length <= 40) {
    return { intent: "quiz_answer", confidence: 0.55, reason: "looks like an answer choice" };
  }
  if (EXAMPLE.test(lower)) {
    return { intent: "example_request", confidence: 0.8, reason: "asked for an example" };
  }
  if (REPEAT.test(lower)) {
    return { intent: "repeat_request", confidence: 0.8, reason: "asked to hear it again" };
  }
  if (HAS_PAST.test(lower)) {
    return { intent: "doubt_past", confidence: 0.7, reason: "points back to earlier material" };
  }
  if (HAS_FUTURE.test(lower)) {
    return { intent: "doubt_future", confidence: 0.7, reason: "asks about later material" };
  }
  if (CONFUSED.test(lower)) {
    return { intent: "confusion", confidence: 0.75, reason: "says they are confused" };
  }
  if (context.conceptUpcoming && !context.conceptTaught) {
    return { intent: "doubt_future", confidence: 0.5, reason: "about something not taught yet" };
  }
  if (short) {
    return {
      intent: "doubt_current",
      confidence: 0.4,
      reason: "too short to classify",
      clarifying_question: "Do you want me to explain the part we are on right now?",
    };
  }
  return { intent: "doubt_current", confidence: 0.6, reason: "question about the current step" };
}

export interface ClassifyRequest {
  question: string;
  topicId?: string;
  conceptTitle?: string;
  conceptTaught?: boolean;
  conceptUpcoming?: boolean;
  /** Injected so tests and SSR never reach the network. */
  fetchImpl?: typeof fetch;
  endpoint?: string;
  timeoutMs?: number;
}

/**
 * Ask the API, and fall back to the local rules on any failure. The API answer
 * is validated here, so a bad model reply cannot steer the lesson.
 */
export async function classifyIntent(request: ClassifyRequest): Promise<IntentResult> {
  const local = classifyLocally(request.question, request);
  const doFetch = request.fetchImpl ?? (typeof fetch === "function" ? fetch : null);
  if (!doFetch) return local;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), request.timeoutMs ?? 6000);
  try {
    const response = await doFetch(request.endpoint ?? "/api/tutor/intent", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        question: request.question,
        topicId: request.topicId,
        conceptTitle: request.conceptTitle,
      }),
      signal: controller.signal,
    });
    if (!response.ok) return local;
    const payload: unknown = await response.json();
    const candidate =
      typeof payload === "object" && payload !== null
        ? "intent" in payload
          ? payload
          : (payload as { result?: unknown }).result
        : null;
    const parsed = intentSchema.safeParse(candidate);
    return parsed.success ? parsed.data : local;
  } catch {
    return local;
  } finally {
    clearTimeout(timer);
  }
}
