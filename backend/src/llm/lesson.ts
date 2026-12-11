// ============================================================
// Lesson script + interruption intent
//
// Two small model jobs, both server-side so no key reaches the browser.
//
// The lesson script is checked by the client with Zod; this module only asks
// for JSON and refuses to invent content: every sentence must come from the
// topic's own knowledge-base record.
// ============================================================

import { GoogleGenerativeAI } from "@google/generative-ai";
import { getTopicById } from "../../shared/data/kb/subjects";
import { DIAGRAMS } from "../../shared/data/kb/diagrams";
import { getCached, setCached } from "../rag/cache";

function getApiKey(): string {
  const raw = process.env.GOOGLE_GENERATIVE_AI_API_KEY ?? "";
  return raw && !raw.startsWith("your_") ? raw : "";
}

const MODEL = process.env.TUTOR_LLM_MODEL?.trim() || "gemini-3.5-flash-lite";

export function lessonModelConfigured(): boolean {
  return getApiKey().length > 0;
}

function parseJson(raw: string): unknown {
  const trimmed = raw.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(trimmed.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

function topicMaterial(topicId: string): string | null {
  const hit = getTopicById(topicId);
  if (!hit) return null;
  const config = hit.topic.threeDConfig;
  const spec = config?.diagramId ? DIAGRAMS[config.diagramId] : undefined;
  const parts: string[] = [`TOPIC: ${hit.topic.title} (${hit.subject.name})`];
  if (config?.summary) parts.push(`SUMMARY: ${config.summary}`);
  for (const stage of (spec?.stages ?? config?.stages ?? []).slice(0, 6)) {
    parts.push(`STAGE ${stage.label}: ${stage.description}`);
  }
  for (const part of (spec?.parts ?? []).slice(0, 12)) {
    parts.push(`STRUCTURE ${part.name}: ${part.role}`);
  }
  for (const note of (config?.partNotes ?? []).slice(0, 12)) {
    parts.push(`STRUCTURE ${note.name}: ${note.note}`);
  }
  return parts.join("\n");
}

export interface LessonScriptResult {
  script: unknown | null;
  provider: string;
  reason?: string;
}

export async function generateLessonScript(input: {
  topicId: string;
  level: "standard" | "basic";
  title?: string;
  subject?: string;
  issues?: string[];
  /**
   * "first" asks for the opening scene only, so ink reaches the board in about
   * a second. "rest" asks for the scenes after it, in the planned order.
   */
  stage?: "first" | "rest";
  /** Scene titles from the opening scene, so the rest keeps the same order. */
  sceneTitles?: string[];
}): Promise<LessonScriptResult> {
  const material = topicMaterial(input.topicId);
  if (!material) return { script: null, provider: "none", reason: "unknown topic" };

  const apiKey = getApiKey();
  if (!apiKey) {
    return {
      script: null,
      provider: "none",
      reason: "GOOGLE_GENERATIVE_AI_API_KEY is not configured on the API",
    };
  }

  const stage = input.stage ?? "all";
  const titles = (input.sceneTitles ?? []).join("|").slice(0, 240);
  const cacheKey = `live:script:${input.topicId}:${input.level}:${stage}:${input.issues?.length ?? 0}:${titles.length}`;
  const cached = getCached<unknown>(cacheKey);
  if (cached) return { script: cached, provider: "google-gemini (cache)" };

  const retryNote =
    input.issues && input.issues.length > 0
      ? `\nYour previous answer failed validation:\n${input.issues.slice(0, 8).join("\n")}\nFix those problems exactly.\n`
      : "";

  const firstOnly = input.stage === "first";
  const restOnly = input.stage === "rest";
  const sceneRule = firstOnly
    ? `- Return exactly 1 scene: the opening scene, with 6 to 8 steps. The rest of the lesson is asked for separately.
- In this scene, say what it is and start on how it works. Do not greet or list what will come later.`
    : restOnly
      ? `- Return 3 to 5 scenes only. Do not repeat the opening scene.
- Keep this order: ${(input.sceneTitles ?? []).join(" -> ") || "what it is -> how it works -> example -> clinical link -> recap"}.
- Put 6 to 8 steps in each scene. The last scene is a recap with one question the student can answer.`
      : "- 4 to 6 scenes. 6 to 8 steps in each scene.\n- The last scene is a recap with one question the student can answer.";

  const prompt = `You are a warm medical teacher preparing a whiteboard lesson for one NEET-PG student.

Use ONLY the material below. Never add facts, numbers, drug doses, years or sources that are not in it.
Write short, natural spoken English that a text-to-speech voice reads well: one idea per step, no lists, no markdown.

Return ONE JSON object, nothing else, with this shape:
{
  "id": "string",
  "title": "string",
  "subject": "string",
  "level": "${input.level}",
  "scenes": [
    {
      "id": "string",
      "title": "string",
      "steps": [
        {
          "id": "string",
          "concept_id": "string",
          "concept_title": "string",
          "narration": "one sentence, 20 words maximum",
          "actions": [ { "type": "write_title", "id": "t1", "text": "Title", "x": 36, "y": 34, "size": 32, "underline": true } ]
        }
      ]
    }
  ]
}

Rules:
${sceneRule}
- Each step has 1 to 4 actions. Every drawn action needs a short unique "id".
- Board is 800x600. Keep x between 20 and 760, y between 20 and 560.
- The board is a page of handwritten study notes, not a slide of prose. Write the title once, draw a simple
  labelled sketch, and add at most two short lines. Never write a paragraph on the board.
- write_text must be 8 words or fewer (one idea), one line. Put detail in "narration", not on the board.
- Use label for the names of parts of a drawing (2-4 words, uppercase is fine). Use draw_shape with a short
  "label" to name a box or circle.
- Leave y 500-600 free for the spoken caption. Do not overlap text with a drawing.
- Action types allowed: write_title, write_text (size 20-26), label, annotate, draw_shape (circle, line, arrow),
  pop_word, point_to, erase_region, clear_board, parking_lot_note.
${firstOnly || restOnly ? "" : "- Teach in order: what it is, how it works, a real-life example, a clinical link, then a recap.\n"}${retryNote}
MATERIAL:
${material}

Respond with the JSON object only.`;

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: MODEL,
      generationConfig: {
        maxOutputTokens: firstOnly ? 3072 : 8192,
        temperature: 0.5,
        responseMimeType: "application/json",
      },
    });
    const result = await Promise.race([
      model.generateContent(prompt),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error("lesson model timeout")), 25_000)),
    ]);
    const parsed = parseJson(result.response.text());
    if (!parsed || typeof parsed !== "object") {
      return { script: null, provider: "google-gemini", reason: "model returned no JSON object" };
    }
    setCached(cacheKey, parsed);
    return { script: parsed, provider: "google-gemini" };
  } catch (err) {
    return {
      script: null,
      provider: "google-gemini",
      reason: err instanceof Error ? err.message : "lesson generation failed",
    };
  }
}

const INTENTS = [
  "doubt_current",
  "doubt_past",
  "doubt_future",
  "example_request",
  "repeat_request",
  "confusion",
  "off_topic",
  "quiz_answer",
] as const;

export interface IntentCallResult {
  intent: (typeof INTENTS)[number] | null;
  confidence: number;
  reason: string;
  clarifying_question?: string;
}

export async function classifyIntentRemote(input: {
  question: string;
  conceptTitle?: string;
}): Promise<IntentCallResult | null> {
  const apiKey = getApiKey();
  if (!apiKey) return null;

  const prompt = `Sort a student's message during a live whiteboard lesson into one intent.

Intents: doubt_current (about the part being taught now), doubt_past (about something already taught),
doubt_future (about something later), example_request, repeat_request, confusion, off_topic, quiz_answer.

Student message: ${JSON.stringify(input.question.slice(0, 400))}
Current part: ${JSON.stringify(input.conceptTitle ?? "unknown")}

Return only JSON: {"intent":"<one of the intents>","confidence":0.0-1.0,"reason":"short","clarifying_question":"only when the message is too vague"}`;

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: MODEL,
      generationConfig: { maxOutputTokens: 200, temperature: 0.2, responseMimeType: "application/json" },
    });
    const result = await Promise.race([
      model.generateContent(prompt),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error("intent model timeout")), 8_000)),
    ]);
    const parsed = parseJson(result.response.text());
    if (!parsed || typeof parsed !== "object") return null;
    const row = parsed as Record<string, unknown>;
    const intent = INTENTS.includes(row.intent as (typeof INTENTS)[number])
      ? (row.intent as (typeof INTENTS)[number])
      : null;
    if (!intent) return null;
    const confidence = typeof row.confidence === "number" ? Math.max(0, Math.min(1, row.confidence)) : 0.6;
    const reason = typeof row.reason === "string" ? row.reason.slice(0, 160) : "model classification";
    const clarifying =
      typeof row.clarifying_question === "string" ? row.clarifying_question.slice(0, 120) : undefined;
    return { intent, confidence, reason, ...(clarifying ? { clarifying_question: clarifying } : {}) };
  } catch {
    return null;
  }
}
