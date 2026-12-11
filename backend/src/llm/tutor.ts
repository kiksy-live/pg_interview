// ============================================================
// Tutor language model — narration translation + grounded answers
//
// Two jobs, both server-side so no provider key reaches the browser:
//   1. translateNarration: natural Telugu teaching speech, medical terms kept
//      in English (this is teaching, not word-for-word translation);
//   2. answerQuestion: answer a student's question from the topic's own KB
//      record plus RAG context, and refuse when the context does not contain
//      the answer.
// ============================================================

import { GoogleGenerativeAI } from "@google/generative-ai";
import { getCached, setCached } from "../rag/cache";
import { retrieve, buildContext } from "../rag/retrieve";
import { getTopicById } from "../../shared/data/kb/subjects";
import { DIAGRAMS } from "../../shared/data/kb/diagrams";

function getApiKey(): string {
  const raw = process.env.GOOGLE_GENERATIVE_AI_API_KEY ?? "";
  return raw && !raw.startsWith("your_") ? raw : "";
}

// Provider model is configuration, not code: Gemini retires model names, and a
// stale constant would silently turn every narration request into a 503.
const TUTOR_MODEL = process.env.TUTOR_LLM_MODEL?.trim() || "gemini-3.5-flash-lite";

export function llmConfigured(): boolean {
  return getApiKey().length > 0;
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error("tutor llm timeout")), ms)),
  ]);
}

function parseJsonArray(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    const start = raw.indexOf("[");
    const end = raw.lastIndexOf("]");
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(raw.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

const NOT_IN_CONTEXT = "NOT_IN_CONTEXT";

export interface NarrationStep {
  id: string;
  speech: string;
}

export interface NarrationResult {
  translated: boolean;
  steps: NarrationStep[];
  provider: string;
  reason?: string;
}

/**
 * Telugu narration. Returns `translated: false` with a reason when no model is
 * configured or the model failed — the client then keeps the English lesson
 * instead of speaking English text through a Telugu voice.
 */
export async function translateNarration(
  topicId: string,
  steps: NarrationStep[]
): Promise<NarrationResult> {
  const hit = getTopicById(topicId);
  if (!hit) return { translated: false, steps: [], provider: "none", reason: "unknown topic" };
  if (steps.length === 0) return { translated: false, steps: [], provider: "none", reason: "no steps" };

  const apiKey = getApiKey();
  if (!apiKey) {
    return {
      translated: false,
      steps: [],
      provider: "none",
      reason: "GOOGLE_GENERATIVE_AI_API_KEY is not configured on the API",
    };
  }

  const cacheKey = `tutor:narrate:te:${topicId}:${steps.length}:${steps[0].id}`;
  const cached = getCached<NarrationStep[]>(cacheKey);
  if (cached) return { translated: true, steps: cached, provider: "google-gemini (cache)" };

  const prompt = `You are a Telugu-speaking medical faculty member teaching NEET-PG students.

Rewrite each teaching sentence below in natural, spoken Telugu, as a teacher would
explain it aloud in a classroom.

Rules:
- Teach in natural Telugu. Do not translate word for word.
- Keep standard medical terms in English inside the Telugu sentence, e.g.
  "Cardiac output అంటే ఒక నిమిషంలో heart pump చేసే blood మొత్తం volume."
- Write Telugu ONLY in Telugu script (తెలుగు లిపి). Never romanise it: no "ante", no
  "gurthu pettukondi" in Latin letters. English medical terms stay in Latin letters.
- Do not add facts, numbers, drug doses, exam years or sources that are not in the input.
- Do not shorten the medical content. Keep every number and structure name.
- One output per input id, same order, same ids.

TOPIC: ${hit.topic.title} (${hit.subject.name})

INPUT (JSON):
${JSON.stringify(steps)}

Respond with ONLY a JSON array: [{"id":"<same id>","speech":"<Telugu narration>"}]`;

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: TUTOR_MODEL,
      generationConfig: { maxOutputTokens: 4096, temperature: 0.4, responseMimeType: "application/json" },
    });
    const result = await withTimeout(model.generateContent(prompt), 20_000);
    const parsed = parseJsonArray(result.response.text());
    if (!Array.isArray(parsed)) throw new Error("invalid narration JSON");

    const byId = new Map<string, string>();
    for (const item of parsed) {
      if (typeof item !== "object" || item === null) continue;
      const row = item as { id?: unknown; speech?: unknown };
      if (typeof row.id === "string" && typeof row.speech === "string" && row.speech.trim().length > 0) {
        byId.set(row.id, row.speech.trim());
      }
    }
    const translated = steps
      .map((step) => ({ id: step.id, speech: byId.get(step.id) ?? "" }))
      .filter((step) => step.speech.length > 0);

    if (translated.length !== steps.length) {
      return {
        translated: false,
        steps: [],
        provider: "google-gemini",
        reason: `model returned ${translated.length} of ${steps.length} steps`,
      };
    }
    setCached(cacheKey, translated);
    return { translated: true, steps: translated, provider: "google-gemini" };
  } catch (err) {
    return {
      translated: false,
      steps: [],
      provider: "google-gemini",
      reason: err instanceof Error ? err.message : "narration failed",
    };
  }
}

export interface AnswerResult {
  answer: string | null;
  provider: string;
  reason?: string;
}

/**
 * Answer one student question from the topic's own material. The model is told
 * to reply NOT_IN_CONTEXT when the material does not cover the question, and
 * that reply becomes `answer: null` — never a confident guess.
 */
export async function answerQuestion(input: {
  topicId: string;
  question: string;
  language: "en" | "te";
}): Promise<AnswerResult> {
  const hit = getTopicById(input.topicId);
  if (!hit) return { answer: null, provider: "none", reason: "unknown topic" };

  const config = hit.topic.threeDConfig;
  const spec = config?.diagramId ? DIAGRAMS[config.diagramId] : undefined;
  const contextParts: string[] = [];
  if (config?.summary) contextParts.push(`SUMMARY: ${config.summary}`);
  for (const stage of spec?.stages ?? config?.stages ?? []) {
    contextParts.push(`STAGE ${stage.label}: ${stage.description}`);
  }
  for (const part of spec?.parts ?? []) {
    if (contextParts.length > 24) break;
    contextParts.push(
      `STRUCTURE ${part.name}: ${part.role}${part.clinical ? ` CLINICAL: ${part.clinical}` : ""}${
        part.highYield ? ` HIGH-YIELD: ${part.highYield}` : ""
      }`
    );
  }
  for (const part of config?.partNotes ?? []) {
    if (contextParts.length > 32) break;
    contextParts.push(
      `STRUCTURE ${part.name}: ${part.note}${part.clinical ? ` CLINICAL: ${part.clinical}` : ""}${
        part.highYieldTip ? ` HIGH-YIELD: ${part.highYieldTip}` : ""
      }`
    );
  }

  const chunks = await retrieve(`${hit.subject.name} ${hit.topic.title} ${input.question}`, {
    subjectId: hit.subject.id,
    topicId: input.topicId,
    topK: 4,
  });
  const rag = buildContext(chunks, 1200);
  const context = `${contextParts.join("\n")}\n\nRETRIEVED NOTES:\n${rag}`;

  const apiKey = getApiKey();
  if (!apiKey) return { answer: null, provider: "none", reason: "tutor model not configured" };

  const languageRule =
    input.language === "te"
      ? 'Answer in natural spoken Telugu, keeping medical terms in English (e.g. "Nephron అనేది kidney యొక్క structural and functional unit").'
      : "Answer in clear, concise English.";

  const prompt = `You are a medical faculty member teaching a NEET-PG student about "${hit.topic.title}" (${hit.subject.name}).

Use ONLY the material below. If it does not contain the answer, reply exactly ${NOT_IN_CONTEXT}.
Do not invent facts, numbers, drug doses, exam years, references or guideline names.
Do not give personal diagnosis or treatment advice.
${languageRule}
Keep the answer under 120 words and at the level of the material.

MATERIAL:
${context}

STUDENT QUESTION: ${input.question}

Answer:`;

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: TUTOR_MODEL,
      generationConfig: { maxOutputTokens: 400, temperature: 0.3 },
    });
    const result = await withTimeout(model.generateContent(prompt), 12_000);
    // The answer is spoken by a TTS engine, so markdown emphasis and bullets
    // would be read out loud as characters.
    const text = result.response
      .text()
      .replace(/\*\*/g, "")
      .replace(/[*`#]/g, "")
      .replace(/^\s*[-•]\s+/gm, "")
      .trim();
    if (!text || text.startsWith(NOT_IN_CONTEXT)) {
      return {
        answer: null,
        provider: "google-gemini",
        reason: "the topic material does not cover that question",
      };
    }
    return { answer: text, provider: "google-gemini" };
  } catch (err) {
    return {
      answer: null,
      provider: "google-gemini",
      reason: err instanceof Error ? err.message : "answer failed",
    };
  }
}
